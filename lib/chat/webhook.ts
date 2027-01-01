import { auditBy } from '@/lib/audit-log'
import { botUser } from '@/lib/bot/access'
import { callBot } from '@/lib/bot/api'
import { press, typed, welcome } from '@/lib/bot/router'
import { kyivDay } from '@/lib/bot/ui'
import { pool } from '@/lib/db'

type Chat = { id: number; type: string }
export type TelegramUpdate = {
  update_id: number
  message?: {
    message_id: number
    chat: Chat
    from?: { first_name?: string; username?: string }
    text?: string
    reply_to_message?: { message_id: number }
  }
  callback_query?: { id: string; data?: string; message?: { message_id: number; chat: Chat } }
}

/** `/start <code>` from the admin center. The code works once; a staff member's own one for half an hour. */
async function link(token: string, chatId: string, code: string, from: string): Promise<void> {
  const say = (text: string) => callBot(token, 'sendMessage', { chat_id: chatId, text })
  const { rows } = await pool.query<{ id: number }>(
    `SELECT id FROM chat_operators WHERE link_code = $1 AND (link_until IS NULL OR link_until > NOW())`,
    [code],
  )
  if (!rows[0]) return void (await say('Посилання вже використане або недійсне. Візьміть нове в адмін-центрі магазину.'))
  // The same person can be added again under another name: the new row wins.
  await pool.query(`UPDATE chat_operators SET telegram_chat_id = NULL WHERE telegram_chat_id = $1`, [chatId])
  const done = await pool.query(
    `UPDATE chat_operators SET telegram_chat_id = $2, telegram_name = $3, link_code = NULL, link_until = NULL, pending = NULL, report_on = $5
      WHERE id = $1 AND link_code = $4`,
    [rows[0].id, chatId, from.slice(0, 120), code, kyivDay()],
  )
  const user = done.rowCount ? await botUser(chatId) : null
  if (!user) return void (await say('Підключити не вдалося. Візьміть нове посилання в адмін-центрі магазину.'))
  if (user.staff) void auditBy(user.staff, { action: 'security', entity: 'user', entityId: user.staff.id }, 'botLinked', { name: from || chatId })
  await welcome(
    token,
    user,
    user.staff
      ? `Готово, ${user.name}! Тепер магазином можна керувати звідси. Натисніть «☰ Меню».`
      : `Готово, ${user.name}! Сюди надходитимуть повідомлення покупців. Щоб відповісти, скористайтеся функцією «Відповісти» на повідомленні.`,
  )
}

/** One update of the bot. Only private chats: a group would let every member act. Strangers get no answer about the shop. */
export async function handleUpdate(token: string, update: TelegramUpdate): Promise<void> {
  const { callback_query: callback, message } = update
  if (callback) {
    const chat = callback.message?.chat
    const user = chat?.type === 'private' ? await botUser(String(chat.id)) : null
    if (!user) return void (await callBot(token, 'answerCallbackQuery', { callback_query_id: callback.id, text: 'Немає доступу' }))
    return press(token, user, callback.id, callback.data ?? '', callback.message!.message_id)
  }
  if (message?.chat.type !== 'private') return
  const chatId = String(message.chat.id)
  const text = message.text?.trim() ?? ''
  const code = /^\/start\s+(\S{1,64})$/.exec(text)?.[1]
  if (code) return link(token, chatId, code, message.from?.username ? `@${message.from.username}` : (message.from?.first_name ?? ''))
  const user = await botUser(chatId)
  if (user) await typed(token, user, { id: message.message_id, text, replyTo: message.reply_to_message?.message_id, updateId: update.update_id })
}
