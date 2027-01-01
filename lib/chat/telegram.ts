import { botToken, callBot, sendTo } from '@/lib/bot/api'
import { botUsers, can } from '@/lib/bot/access'
import { btn } from '@/lib/bot/ui'
import { threadInfo } from '@/lib/chat/store'
import { pool } from '@/lib/db'
import { signLink } from '@/lib/reminders/optout'
import { getPublicSiteUrl } from '@/lib/seo'
import { escapeHtml } from '@/lib/text'

/*
 * The bot of Settings → Notifications also carries the chat: a visitor's message
 * goes to every operator in a private chat, and a reply to it goes back to the site.
 */

const WEBHOOK_PATH = '/api/telegram/chat'

/** Telegram sends it back with every update, so nobody else can post "replies". */
export const webhookSecret = (botToken: string) => signLink('telegram-chat', botToken)

/** Sends to everybody who answers the chat and remembers each copy, so that any of them can be answered. */
async function toOperators(threadId: number, text: string, except?: string): Promise<void> {
  const token = await botToken()
  if (!token) return
  const users = (await botUsers()).filter((u) => u.chatId !== except && can(u, 'chat') && !u.prefs.mute.includes('chat'))
  const rows = [[btn('📖 Діалог', 'n', 't', threadId), btn('⚡ Швидка відповідь', 'n', 'tq', threadId)], [btn('Завершити діалог', 'close', threadId)]]
  await Promise.all(
    users.map(async (u) => {
      const messageId = await sendTo(token, u, { text, rows })
      if (messageId === null) return
      await pool.query(
        `INSERT INTO chat_telegram_messages (telegram_chat_id, message_id, thread_id) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING`,
        [u.chatId, messageId, threadId],
      )
    }),
  )
}

export async function announceVisitor(threadId: number, text: string, first: boolean): Promise<void> {
  const info = await threadInfo(threadId)
  if (!info) return
  const site = await getPublicSiteUrl()
  const lines = [`💬 <b>${escapeHtml(info.name ?? 'Відвідувач')}</b> · діалог ${threadId}`]
  if (first && info.contact) lines.push(`☎️ ${escapeHtml(info.contact)}`)
  if (info.page) lines.push(`📄 ${escapeHtml(site + info.page)}`)
  lines.push('', escapeHtml(text))
  if (first) lines.push('', '<i>Щоб відповісти, скористайтеся функцією «Відповісти» на це повідомлення.</i>')
  await toOperators(threadId, lines.join('\n'))
}

/** The others see that the visitor is already being helped. */
export async function announceStaff(threadId: number, staffName: string, text: string, except?: string): Promise<void> {
  await toOperators(threadId, `↩️ <b>${escapeHtml(staffName)}</b> · діалог ${threadId}\n\n${escapeHtml(text)}`, except)
}

export type BotStatus = {
  state: 'no_token' | 'bad_token' | 'no_https' | 'foreign' | 'off' | 'on' | 'network'
  username: string | null
  /** The host another program receives this bot's messages on. */
  foreignHost?: string
  lastError?: string
}

/** With `connect` also points the bot at this shop, unless another program uses it. */
export async function botStatus(connect = false, newToken?: string): Promise<BotStatus> {
  const token = newToken ?? (await botToken())
  if (!token) return { state: 'no_token', username: null }
  const me = await callBot<{ username: string }>(token, 'getMe')
  if (!me.ok) return { state: me.error === 'network' ? 'network' : 'bad_token', username: null }
  const username = me.result.username
  const site = await getPublicSiteUrl()
  if (!site.startsWith('https://')) return { state: 'no_https', username }
  const url = site + WEBHOOK_PATH
  const hook = await callBot<{ url: string; last_error_message?: string; pending_update_count: number }>(token, 'getWebhookInfo')
  if (!hook.ok) return { state: 'network', username }
  const current = hook.result.url
  // Our own path on an old domain may be replaced, anything else may not.
  if (current && !current.endsWith(WEBHOOK_PATH)) {
    return { state: 'foreign', username, foreignHost: URL.canParse(current) ? new URL(current).host : current }
  }
  if (!connect) {
    const lastError = hook.result.pending_update_count > 0 ? hook.result.last_error_message : undefined
    return { state: current === url ? 'on' : 'off', username, lastError }
  }
  const set = await callBot(token, 'setWebhook', {
    url,
    secret_token: webhookSecret(token),
    allowed_updates: ['message', 'callback_query'],
  })
  return set.ok ? { state: 'on', username } : { state: 'off', username, lastError: set.error }
}
