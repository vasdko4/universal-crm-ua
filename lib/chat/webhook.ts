import { revalidateTag } from 'next/cache'
import { auditBy } from '@/lib/audit-log'
import { botUser, staffOf } from '@/lib/bot/access'
import { callBot } from '@/lib/bot/api'
import { makeMainChat, press, typed, welcome } from '@/lib/bot/router'
import { kyivDay } from '@/lib/bot/ui'
import { pool } from '@/lib/db'
import { STORE_SETTINGS_TAG } from '@/lib/store-settings'

/**
 * What a link from the admin center does besides linking the person. The word is
 * a part of the secret code, so nobody can turn one link into another.
 */
export const LINK_KINDS = { mine: 'my-', main: 'main-', group: 'group-' } as const
export type LinkKind = keyof typeof LINK_KINDS

type Chat = { id: number; type: string }
export type TelegramUpdate = {
  update_id: number
  message?: {
    message_id: number
    chat: Chat
    from?: { first_name?: string; username?: string }
    text?: string
    reply_to_message?: { message_id: number }
    /** The group became a supergroup and has a new id. */
    migrate_to_chat_id?: number
  }
  callback_query?: { id: string; data?: string; message?: { message_id: number; chat: Chat } }
}

/** `/start <code>` from the admin center. The code works once; a staff member's own one for half an hour. */
async function link(token: string, chatId: string, code: string, from: string): Promise<void> {
  const say = (text: string) => callBot(token, 'sendMessage', { chat_id: chatId, text })
  if (code.startsWith(LINK_KINDS.group)) return void (await say('Це посилання для групи: відкрийте його знову й оберіть групу.'))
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
  const main = code.startsWith(LINK_KINDS.main) && user.staff !== null && (await makeMainChat(user.staff, chatId))
  await welcome(
    token,
    user,
    main
      ? `Готово, ${user.name}! Сюди надходитимуть нові замовлення й попередження магазину. Керувати магазином теж можна звідси: натисніть «☰ Меню».`
      : user.staff
      ? `Готово, ${user.name}! Тепер магазином можна керувати звідси. Натисніть «☰ Меню».`
      : `Готово, ${user.name}! Сюди надходитимуть повідомлення покупців. Щоб відповісти, скористайтеся функцією «Відповісти» на повідомленні.`,
  )
}

/** `/start group-…` in a group: it only receives messages, its members get no rights. */
async function linkGroup(token: string, chatId: string, code: string): Promise<void> {
  const { rows } = await pool.query<{ user_id: string }>(
    `UPDATE chat_operators SET link_code = NULL, link_until = NULL
      WHERE link_code = $1 AND link_until > NOW() AND user_id IS NOT NULL RETURNING user_id`,
    [code],
  )
  const staff = rows[0] ? await staffOf(rows[0].user_id) : null
  const done = staff !== null && (await makeMainChat(staff, chatId))
  await callBot(token, 'sendMessage', {
    chat_id: chatId,
    text: done
      ? 'Готово! Сюди надходитимуть нові замовлення й попередження магазину.'
      : 'Посилання вже використане або недійсне. Візьміть нове в адмін-центрі магазину.',
  })
}

/** Without this, orders stop coming as soon as Telegram turns the group into a supergroup. */
async function moveMainChat(from: string, to: string): Promise<void> {
  const moved = await pool.query(
    `UPDATE store_settings SET notifications = jsonb_set(notifications, '{telegramChatId}', to_jsonb($2::text)), updated_at = NOW()
      WHERE id = 1 AND notifications->>'telegramChatId' = $1`,
    [from, to],
  )
  if (moved.rowCount) revalidateTag(STORE_SETTINGS_TAG, { expire: 0 })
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
  if (message?.migrate_to_chat_id) return moveMainChat(String(message.chat.id), String(message.migrate_to_chat_id))
  if (message && /^(super)?group$/.test(message.chat.type)) {
    const groupCode = /^\/start(?:@\w+)?\s+(group-[\w-]{1,58})$/.exec(message.text?.trim() ?? '')?.[1]
    if (groupCode) await linkGroup(token, String(message.chat.id), groupCode)
    return
  }
  if (message?.chat.type !== 'private') return
  const chatId = String(message.chat.id)
  const text = message.text?.trim() ?? ''
  const code = /^\/start\s+(\S{1,64})$/.exec(text)?.[1]
  if (code) return link(token, chatId, code, message.from?.username ? `@${message.from.username}` : (message.from?.first_name ?? ''))
  const user = await botUser(chatId)
  if (user) await typed(token, user, { id: message.message_id, text, replyTo: message.reply_to_message?.message_id, updateId: update.update_id })
}
