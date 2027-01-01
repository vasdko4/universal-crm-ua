'use server'

import { randomBytes } from 'node:crypto'
import { revalidatePath } from 'next/cache'
import { pool } from '@/lib/db'
import { addStaffMessage, closeThread } from '@/lib/chat/store'
import { announceStaff, botStatus, type BotStatus } from '@/lib/chat/telegram'
import { LINK_KINDS, type LinkKind } from '@/lib/chat/webhook'
import { MAX_STAFF_TEXT, type ChatMessage } from '@/lib/chat/types'
import { keepAlive } from '@/lib/keep-alive'
import { reportError } from '@/lib/server-errors'
import { assertPermission, assertWritePermission, getAdminUser, mustEnrollTwoFactor, staffTwoFactorSatisfied } from '@/lib/session'

const isId = (id: unknown): id is number => Number.isInteger(id) && (id as number) > 0 && (id as number) <= 2147483647

export async function replyInChat(threadId: number, text: string): Promise<ChatMessage | null> {
  const user = await assertWritePermission('chat')
  const body = typeof text === 'string' ? text.trim().slice(0, MAX_STAFF_TEXT) : ''
  if (!isId(threadId) || !body) return null
  const message = await addStaffMessage(threadId, user.name, body)
  if (message) void keepAlive(announceStaff(threadId, user.name, body).catch((e) => void reportError('telegram.chat', e)))
  return message
}

export async function closeChat(threadId: number): Promise<void> {
  await assertWritePermission('chat')
  if (isId(threadId)) await closeThread(threadId)
}

export async function deleteChat(threadId: number): Promise<void> {
  await assertWritePermission('chat')
  if (isId(threadId)) await pool.query(`DELETE FROM chat_threads WHERE id = $1`, [threadId])
}

/* Settings → Live chat */

export type ChatOperator = { id: number; name: string; active: boolean; linked: boolean; telegramName: string | null; code: string | null; /** A staff member who linked their own Telegram. */ staff: boolean }

export async function getChatSetup(): Promise<{ bot: BotStatus; operators: ChatOperator[] }> {
  const user = await assertPermission('settings')
  // The link makes its holder an operator, so read-only staff do not get it.
  const mayLink = await assertWritePermission('settings').then(() => true, () => false)
  void user
  const [bot, { rows }] = await Promise.all([botStatus(), pool.query(
    `SELECT o.*, COALESCE(u.name, o.name) AS name FROM chat_operators o LEFT JOIN "user" u ON u.id = o.user_id
      WHERE o.user_id IS NULL OR o.telegram_chat_id IS NOT NULL ORDER BY o.id`,
  )])
  return {
    bot,
    operators: rows.map((r) => ({
      id: r.id,
      name: r.name,
      active: r.is_active,
      linked: r.telegram_chat_id != null,
      telegramName: r.telegram_name,
      // A staff member's own link gives their rights: nobody else sees it.
      code: mayLink && !r.user_id ? r.link_code : null,
      staff: r.user_id != null,
    })),
  }
}

export async function connectChatBot(): Promise<BotStatus> {
  await assertWritePermission('settings')
  return botStatus(true)
}

export async function addChatOperator(name: string): Promise<void> {
  await assertWritePermission('settings')
  const clean = typeof name === 'string' ? name.replace(/\s+/g, ' ').trim().slice(0, 80) : ''
  if (!clean) return
  await pool.query(
    `INSERT INTO chat_operators (name, link_code) SELECT $1::text, $2::text WHERE (SELECT COUNT(*) FROM chat_operators WHERE user_id IS NULL) < 30`,
    [clean, randomBytes(16).toString('base64url')],
  )
  revalidatePath('/admin/settings')
}

export async function setChatOperatorActive(id: number, active: boolean): Promise<void> {
  await assertWritePermission('settings')
  if (isId(id)) await pool.query(`UPDATE chat_operators SET is_active = $2 WHERE id = $1`, [id, active === true])
}

export async function removeChatOperator(id: number): Promise<void> {
  await assertWritePermission('settings')
  if (isId(id)) await pool.query(`DELETE FROM chat_operators WHERE id = $1`, [id])
}

/* My own Telegram: every staff member links only theirs, so nobody gets rights they do not have. */

export type MyBot = { username: string | null; ready: boolean; telegramName: string | null; linked: boolean }

async function me() {
  const user = await getAdminUser()
  if (!user || user.permissions.length === 0) throw new Error('Не авторизовано')
  if (!(await staffTwoFactorSatisfied(user.id)) || (await mustEnrollTwoFactor(user.id))) throw new Error('Потрібен код 2FA')
  return user
}

export async function getMyBot(): Promise<MyBot> {
  const user = await me()
  const [bot, { rows }] = await Promise.all([
    botStatus(),
    pool.query(`SELECT telegram_name FROM chat_operators WHERE user_id = $1 AND telegram_chat_id IS NOT NULL`, [user.id]),
  ])
  return { username: bot.username, ready: bot.state === 'on', linked: rows.length > 0, telegramName: rows[0]?.telegram_name ?? null }
}

/**
 * A code for the link to the bot, good for half an hour and one use. The old Telegram keeps
 * working until the new one is linked. `main` and `group` also make that chat the one that
 * gets new orders, so they need the right to change the settings.
 */
export async function linkMyBot(kind: LinkKind = 'mine'): Promise<string> {
  const user = await me()
  if (!Object.hasOwn(LINK_KINDS, kind)) throw new Error('Некоректний запит')
  if (kind !== 'mine') await assertWritePermission('settings')
  const code = LINK_KINDS[kind] + randomBytes(24).toString('base64url')
  await pool.query(
    `INSERT INTO chat_operators (name, user_id, link_code, link_until) VALUES ($1, $2, $3, NOW() + INTERVAL '30 minutes')
     ON CONFLICT (user_id) DO UPDATE SET link_code = EXCLUDED.link_code, link_until = EXCLUDED.link_until`,
    [user.name.slice(0, 80), user.id, code],
  )
  return code
}

/** The admin center waits for "Start" to be pressed. */
export async function isMyLinkUsed(): Promise<boolean> {
  const user = await me()
  return (await pool.query(`SELECT 1 FROM chat_operators WHERE user_id = $1 AND link_code IS NULL`, [user.id])).rowCount === 1
}

export async function unlinkMyBot(): Promise<void> {
  const user = await me()
  await pool.query(`DELETE FROM chat_operators WHERE user_id = $1`, [user.id])
}
