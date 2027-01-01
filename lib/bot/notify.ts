import { botUser, botUsers, can, isQuiet, type BotUser, type Topic } from '@/lib/bot/access'
import { botToken, sendTo } from '@/lib/bot/api'
import { dailyReport } from '@/lib/bot/stats'
import { btn, cut, esc, keyboard, kyivClock, kyivDay, lines, type Button, type Screen } from '@/lib/bot/ui'
import { pool } from '@/lib/db'
import type { PermissionKey } from '@/lib/permissions'
import { reportError } from '@/lib/server-errors'
import { actAs } from '@/lib/staff-context'

/**
 * Tells everybody who works through the bot, may see this section and did not
 * switch the topic off. `except` has already got the same news. Never throws.
 */
export async function notifyStaff(topic: Topic, need: PermissionKey, screen: Screen, except?: string): Promise<void> {
  try {
    const token = await botToken()
    if (!token) return
    const users = (await botUsers()).filter((u) => u.staff && u.chatId !== except && can(u, need) && !u.prefs.mute.includes(topic))
    await Promise.all(users.map((u) => sendTo(token, u, screen)))
  } catch (e) {
    void reportError('telegram.bot', e)
  }
}

const orderButtons = (orderId: number, accept: boolean): Button[][] => [
  [...(accept ? [btn('👌 Прийняти', 'n', 'os', orderId, 'accepted')] : []), btn('📋 Відкрити', 'n', 'o', orderId)],
]

/** The same news about a new order as in the main chat, for everybody else, with buttons. */
export const announceOrder = (orderId: number, html: string, status: string, mainChat?: string): Promise<void> =>
  notifyStaff('orders', 'orders', { text: html, rows: orderButtons(orderId, status === 'new') }, mainChat)

/** How the main chat gets a new order: buttons and quiet hours only when it belongs to a linked person. */
export async function mainChatExtras(chatId: string, orderId: number, status: string): Promise<{ muted: boolean; fields: object }> {
  let user: BotUser | null = null
  try {
    user = await botUser(chatId)
  } catch (e) {
    void reportError('telegram.bot', e)
  }
  if (!user?.staff || !can(user, 'orders')) return { muted: false, fields: {} }
  return {
    muted: user.prefs.mute.includes('orders'),
    fields: { disable_notification: isQuiet(user.prefs), reply_markup: keyboard(orderButtons(orderId, status === 'new')) },
  }
}

/** A new review or question, waiting for somebody to look at it. */
export async function announceFeedback(kind: 'review' | 'question', id: number, author: string, text: string, rating?: number): Promise<void> {
  const review = kind === 'review'
  await notifyStaff('reviews', 'reviews', {
    text: lines(`${review ? `⭐ <b>Новий відгук</b> · ${rating} з 5` : '❓ <b>Нове питання про товар</b>'}`, `👤 ${esc(author)}`, '', esc(cut(text, 800))),
    rows: [[btn(review ? '📋 Перевірити' : '✍️ Відкрити', 'n', review ? 'rv' : 'qv', id)]],
  })
}

/** Daily summaries whose hour has come (cron job `bot-report`). The day is claimed first, so nobody gets it twice. */
export async function sendReports(now = new Date()): Promise<number> {
  const token = await botToken()
  if (!token) return 0
  const today = kyivDay(now)
  let sent = 0
  for (const user of await botUsers()) {
    const hour = user.prefs.report
    if (!user.staff || hour === null || kyivClock(now) < hour) continue
    const claimed = await pool.query(
      `UPDATE chat_operators SET report_on = $2 WHERE id = $1 AND (report_on IS NULL OR report_on < $2::date)`,
      [user.id, today],
    )
    if (!claimed.rowCount) continue
    const screen = await actAs(user.staff, () => dailyReport(user, hour))
    if (screen && (await sendTo(token, user, screen)) !== null) sent += 1
  }
  return sent
}
