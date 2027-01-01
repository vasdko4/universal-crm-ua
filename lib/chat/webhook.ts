import { pool } from '@/lib/db'
import { addStaffMessage, closeThread, threadInfo } from '@/lib/chat/store'
import { announceStaff, callBot } from '@/lib/chat/telegram'
import { MAX_STAFF_TEXT } from '@/lib/chat/types'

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

type Operator = { id: number; name: string }

async function operatorOf(chatId: string): Promise<Operator | null> {
  const { rows } = await pool.query(`SELECT id, name FROM chat_operators WHERE telegram_chat_id = $1 AND is_active`, [chatId])
  return rows[0] ?? null
}

/** `/start <code>` from the link in the settings. The code works once. */
async function link(chatId: string, code: string, from: string): Promise<string> {
  const { rows } = await pool.query(`SELECT id, name FROM chat_operators WHERE link_code = $1`, [code])
  if (!rows[0]) return 'Посилання вже використане або недійсне. Візьміть нове в налаштуваннях магазину.'
  // The same person can be added again under another name: the new row wins.
  await pool.query(`UPDATE chat_operators SET telegram_chat_id = NULL WHERE telegram_chat_id = $1`, [chatId])
  const done = await pool.query(
    `UPDATE chat_operators SET telegram_chat_id = $2, telegram_name = $3, link_code = NULL WHERE id = $1 AND link_code = $4`,
    [rows[0].id, chatId, from.slice(0, 120), code],
  )
  if (!done.rowCount) return 'Посилання вже використане. Візьміть нове в налаштуваннях магазину.'
  return `Готово, ${rows[0].name}! Сюди надходитимуть повідомлення покупців. Щоб відповісти, скористайтеся функцією «Відповісти» на повідомленні.`
}

/** One update of the bot. Strangers get no answer about the shop. */
export async function handleUpdate(token: string, update: TelegramUpdate): Promise<void> {
  const callback = update.callback_query
  if (callback) {
    const id = Number(/^close:(\d{1,9})$/.exec(callback.data ?? '')?.[1])
    const operator = callback.message ? await operatorOf(String(callback.message.chat.id)) : null
    const closed = operator && id ? await closeThread(id) : false
    await callBot(token, 'answerCallbackQuery', {
      callback_query_id: callback.id,
      text: !operator ? 'Немає доступу' : closed ? 'Діалог завершено' : 'Діалог уже завершено',
    })
    return
  }

  const message = update.message
  // A group would let every member answer customers.
  if (!message || message.chat.type !== 'private') return
  const chatId = String(message.chat.id)
  const text = message.text?.trim() ?? ''
  const say = (reply: string) =>
    callBot(token, 'sendMessage', { chat_id: chatId, text: reply, reply_parameters: { message_id: message.message_id, allow_sending_without_reply: true } })

  const start = /^\/start(?:\s+(\S{1,64}))?$/.exec(text)
  if (start?.[1]) {
    const from = message.from?.username ? `@${message.from.username}` : (message.from?.first_name ?? '')
    await say(await link(chatId, start[1], from))
    return
  }
  const operator = await operatorOf(chatId)
  if (!operator) return

  const replyTo = message.reply_to_message?.message_id
  const { rows } = replyTo
    ? await pool.query(`SELECT thread_id FROM chat_telegram_messages WHERE telegram_chat_id = $1 AND message_id = $2`, [chatId, replyTo])
    : { rows: [] }
  if (!rows[0]) {
    await say('Оберіть повідомлення покупця й натисніть «Відповісти», щоб я знав, кому це надіслати.')
    return
  }
  if (!text) {
    await say('Поки що передаю лише текст.')
    return
  }
  const threadId: number = rows[0].thread_id
  const body = text.slice(0, MAX_STAFF_TEXT)
  const saved = await addStaffMessage(threadId, operator.name, body, update.update_id)
  if (!saved) return
  // The answer to an answer also leads to the same conversation.
  await pool.query(
    `INSERT INTO chat_telegram_messages (telegram_chat_id, message_id, thread_id) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING`,
    [chatId, message.message_id, threadId],
  )
  await announceStaff(threadId, operator.name, body, chatId)
  const visitor = await threadInfo(threadId)
  if (visitor && !visitor.online) {
    await say(`Покупець уже не на сайті й побачить відповідь, коли повернеться.${visitor.contact ? ` Контакт: ${visitor.contact}` : ''}`)
  } else {
    await callBot(token, 'setMessageReaction', { chat_id: chatId, message_id: message.message_id, reaction: [{ type: 'emoji', emoji: '👍' }] })
  }
}
