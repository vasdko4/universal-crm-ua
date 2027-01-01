import { createHash, randomBytes } from 'node:crypto'
import { pool } from '@/lib/db'
import type { ChatAuthor, ChatMessage, ChatThread } from '@/lib/chat/types'

const hash = (token: string) => createHash('sha256').update(token).digest('hex')

type Row = { id: number; author: ChatAuthor; staff_name: string | null; body: string; created_at: Date }
const toMessage = (r: Row): ChatMessage => ({
  id: r.id,
  author: r.author,
  staffName: r.staff_name,
  body: r.body,
  createdAt: new Date(r.created_at).toISOString(),
})

export async function findThread(token: string): Promise<{ id: number; contact: string | null } | null> {
  const { rows } = await pool.query(`SELECT id, contact FROM chat_threads WHERE token_hash = $1`, [hash(token)])
  return rows[0] ?? null
}

export async function createThread(input: {
  name: string | null
  contact: string | null
  locale: string
  page: string | null
}): Promise<{ id: number; token: string }> {
  const token = randomBytes(24).toString('base64url')
  const { rows } = await pool.query(
    `INSERT INTO chat_threads (token_hash, name, contact, locale, page) VALUES ($1, $2, $3, $4, $5) RETURNING id`,
    [hash(token), input.name, input.contact, input.locale, input.page],
  )
  return { id: rows[0].id, token }
}

/** A new message of the visitor reopens a closed conversation. */
export async function addVisitorMessage(threadId: number, body: string, page: string | null): Promise<ChatMessage> {
  const { rows } = await pool.query<Row>(
    `WITH t AS (
       UPDATE chat_threads SET closed_at = NULL, updated_at = NOW(), seen_at = NOW(), page = COALESCE($3::text, page)
        WHERE id = $1 RETURNING id)
     INSERT INTO chat_messages (thread_id, author, body) SELECT id, 'visitor', $2::text FROM t RETURNING *`,
    [threadId, body, page],
  )
  return toMessage(rows[0])
}

/** Null when the conversation is gone or Telegram delivers the same reply again. */
export async function addStaffMessage(
  threadId: number,
  staffName: string,
  body: string,
  updateId: number | null = null,
): Promise<ChatMessage | null> {
  const { rows } = await pool.query<Row>(
    `INSERT INTO chat_messages (thread_id, author, staff_name, body, telegram_update_id)
     SELECT id, 'staff', $2::text, $3::text, $4::bigint FROM chat_threads WHERE id = $1
     ON CONFLICT (telegram_update_id) DO NOTHING RETURNING *`,
    [threadId, staffName.slice(0, 80), body, updateId],
  )
  if (!rows[0]) return null
  await pool.query(
    `UPDATE chat_threads SET updated_at = NOW(), staff_read_id = GREATEST(staff_read_id, $2) WHERE id = $1`,
    [threadId, rows[0].id],
  )
  return toMessage(rows[0])
}

/** The newest 200 messages after `afterId`. */
export async function messagesOf(threadId: number, afterId = 0): Promise<ChatMessage[]> {
  const { rows } = await pool.query<Row>(
    `SELECT * FROM (SELECT * FROM chat_messages WHERE thread_id = $1 AND id > $2 ORDER BY id DESC LIMIT 200) m ORDER BY id`,
    [threadId, afterId],
  )
  return rows.map(toMessage)
}

export async function markVisitorSeen(threadId: number): Promise<void> {
  await pool.query(`UPDATE chat_threads SET seen_at = NOW() WHERE id = $1 AND seen_at < NOW() - INTERVAL '15 seconds'`, [threadId])
}

const UNREAD = `(SELECT COUNT(*)::int FROM chat_messages m WHERE m.thread_id = t.id AND m.author = 'visitor' AND m.id > t.staff_read_id)`
const ONLINE = `t.seen_at > NOW() - INTERVAL '60 seconds'`

export async function listThreads(limit = 100): Promise<ChatThread[]> {
  const { rows } = await pool.query(
    `SELECT t.id, t.name, t.contact, t.page, t.closed_at, t.updated_at, ${ONLINE} AS online, ${UNREAD} AS unread,
            (SELECT left(m.body, 120) FROM chat_messages m WHERE m.thread_id = t.id ORDER BY m.id DESC LIMIT 1) AS last
       FROM chat_threads t ORDER BY t.updated_at DESC LIMIT $1`,
    [limit],
  )
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    contact: r.contact,
    page: r.page,
    closed: r.closed_at != null,
    online: r.online,
    unread: r.unread,
    last: r.last ?? '',
    updatedAt: new Date(r.updated_at).toISOString(),
  }))
}

/** Conversations where the last word is the visitor's and nobody has read it. */
export async function countUnread(): Promise<number> {
  const { rows } = await pool.query(
    `SELECT COUNT(*)::int AS n FROM chat_threads t WHERE EXISTS (
       SELECT 1 FROM chat_messages m WHERE m.thread_id = t.id AND m.author = 'visitor' AND m.id > t.staff_read_id)`,
  )
  return rows[0].n
}

export async function markStaffRead(threadId: number): Promise<void> {
  await pool.query(
    `UPDATE chat_threads t SET staff_read_id = m.last
       FROM (SELECT MAX(id) AS last FROM chat_messages WHERE thread_id = $1) m
      WHERE t.id = $1 AND m.last > t.staff_read_id`,
    [threadId],
  )
}

export async function closeThread(threadId: number): Promise<boolean> {
  const { rowCount } = await pool.query(`UPDATE chat_threads SET closed_at = NOW() WHERE id = $1 AND closed_at IS NULL`, [threadId])
  return Boolean(rowCount)
}

export async function threadInfo(threadId: number): Promise<{ name: string | null; contact: string | null; page: string | null; online: boolean } | null> {
  const { rows } = await pool.query(`SELECT name, contact, page, ${ONLINE} AS online FROM chat_threads t WHERE id = $1`, [threadId])
  return rows[0] ?? null
}
