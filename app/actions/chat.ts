'use server'

import { randomBytes } from 'node:crypto'
import { revalidatePath } from 'next/cache'
import { pool } from '@/lib/db'
import { addStaffMessage, closeThread } from '@/lib/chat/store'
import { announceStaff, botStatus, type BotStatus } from '@/lib/chat/telegram'
import { MAX_STAFF_TEXT, type ChatMessage } from '@/lib/chat/types'
import { keepAlive } from '@/lib/keep-alive'
import { reportError } from '@/lib/server-errors'
import { assertPermission, assertWritePermission } from '@/lib/session'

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

export type ChatOperator = { id: number; name: string; active: boolean; linked: boolean; telegramName: string | null; code: string | null }

export async function getChatSetup(): Promise<{ bot: BotStatus; operators: ChatOperator[] }> {
  const user = await assertPermission('settings')
  // The link makes its holder an operator, so read-only staff do not get it.
  const mayLink = await assertWritePermission('settings').then(() => true, () => false)
  void user
  const [bot, { rows }] = await Promise.all([botStatus(), pool.query(`SELECT * FROM chat_operators ORDER BY id`)])
  return {
    bot,
    operators: rows.map((r) => ({
      id: r.id,
      name: r.name,
      active: r.is_active,
      linked: r.telegram_chat_id != null,
      telegramName: r.telegram_name,
      code: mayLink ? r.link_code : null,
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
    `INSERT INTO chat_operators (name, link_code) SELECT $1::text, $2::text WHERE (SELECT COUNT(*) FROM chat_operators) < 30`,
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
