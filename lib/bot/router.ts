import { can, type BotUser } from '@/lib/bot/access'
import { callBot } from '@/lib/bot/api'
import { answerThread, CHATS } from '@/lib/bot/chats'
import { MARKETING } from '@/lib/bot/marketing'
import { orderRows, ORDERS } from '@/lib/bot/orders'
import { productRows, PRODUCTS } from '@/lib/bot/products'
import { REVIEWS } from '@/lib/bot/reviews'
import type { Handler, Section } from '@/lib/bot/sections'
import { setMainChat, SETTINGS } from '@/lib/bot/settings'
import { counters, dayNumbers, STATS, waiting } from '@/lib/bot/stats'
import { SYSTEM } from '@/lib/bot/system'
import { btn, chunk, cut, esc, home, idOf, keyboard, lines, uah, type Answer, type Ask, type Screen, type Toast } from '@/lib/bot/ui'
import { pool } from '@/lib/db'
import { canWrite } from '@/lib/permissions'
import { reportError } from '@/lib/server-errors'
import type { AdminUser } from '@/lib/session'
import { actAs } from '@/lib/staff-context'

async function homeScreen(user: BotUser): Promise<Screen> {
  const [count, day] = await Promise.all([counters(user), can(user, 'statistics') ? dayNumbers(0) : null])
  const n = (value: number) => (value > 0 ? ` · ${value}` : '')
  const items = [
    { need: 'orders', b: btn(`📦 Замовлення${n(count.newOrders)}`, 'ol') },
    { need: 'orders', b: btn(`⚠️ Увага${n(count.attention)}`, 'oa') },
    { need: 'chat', b: btn(`💬 Чати${n(count.chats)}`, 'tl') },
    { need: 'reviews', b: btn(`⭐ Відгуки${n(count.reviews)}`, 'rv') },
    { need: 'reviews', b: btn(`❓ Питання${n(count.questions)}`, 'qv') },
    { need: 'products', b: btn('📉 Залишки', 'pl') },
    { need: 'statistics', b: btn('📊 Звіти', 'st') },
    { need: 'abandoned_carts', b: btn('🛒 Кошики', 'cl') },
    { need: 'promotions', b: btn('🏷 Промокоди', 'ml') },
    { need: 'customers', b: btn('👤 Покупці', 'cu') },
    { need: 'owner', b: btn('🛠 Стан магазину', 'sy') },
    { need: null, b: btn('⚙️ Налаштування', 'gs') },
  ] as const
  const wait = waiting(count)
  return {
    text: lines(
      `👋 <b>${esc(user.name)}</b>`,
      day && `\n📊 Сьогодні: ${day.orders} зам. на ${uah(Math.round(day.revenue))} · відвідувачів ${day.visitors}`,
      wait ? `\n${wait}` : '\nУсе зроблено, нічого не чекає. 🎉',
      (can(user, 'orders') || can(user, 'products')) && '\n🔍 Щоб знайти замовлення або товар, просто напишіть номер, телефон, ім’я чи назву.',
    ),
    rows: chunk(items.filter((i) => can(user, i.need)).map((i) => i.b), 2),
  }
}

const MENU: Section = {
  buttons: {
    home: { need: null, run: homeScreen },
    find: { need: null, run: async () => ({ ask: 'Що знайти? Номер замовлення, телефон, ім’я, назва або артикул товару:', action: 'find' }) },
  },
  inputs: { find: { need: null, run: search } },
}

const SECTIONS: Section[] = [MENU, ORDERS, CHATS, PRODUCTS, REVIEWS, STATS, MARKETING, SYSTEM, SETTINGS]
const merge = (pick: (s: Section) => Record<string, Handler> | undefined) => new Map(SECTIONS.flatMap((s) => Object.entries(pick(s) ?? {})))
export const BUTTONS = merge((s) => s.buttons)
export const INPUTS = merge((s) => s.inputs)

/** Commands, and the words of the keyboard under the text field. */
const COMMANDS: { command: string; about: string; action: string; word?: string }[] = [
  { command: 'menu', about: 'Головне меню', action: 'home', word: '☰ Меню' },
  { command: 'orders', about: 'Замовлення', action: 'ol', word: '📦 Замовлення' },
  { command: 'chats', about: 'Онлайн-чат', action: 'tl', word: '💬 Чати' },
  { command: 'report', about: 'Звіт за сьогодні', action: 'st', word: '📊 Звіт' },
  { command: 'stock', about: 'Товари, що закінчуються', action: 'pl', word: '📉 Залишки' },
  { command: 'reviews', about: 'Відгуки на перевірку', action: 'rv' },
  { command: 'promo', about: 'Промокоди', action: 'ml' },
  { command: 'status', about: 'Стан магазину', action: 'sy' },
  { command: 'settings', about: 'Налаштування бота', action: 'gs' },
]
const allowed = (user: BotUser) => COMMANDS.filter((c) => can(user, BUTTONS.get(c.action)!.need))

/** The action behind a command or a word of the keyboard. */
export function actionOf(text: string): string | null {
  const command = /^\/([a-z]+)(?:@\w+)?$/.exec(text)?.[1]
  return COMMANDS.find((c) => (command ? c.command === command || (c.command === 'menu' && (command === 'start' || command === 'help')) : c.word === text))?.action ?? null
}

/** Greets a linked person: their commands, the keyboard and the menu. */
export async function welcome(token: string, user: BotUser, text: string): Promise<void> {
  const mine = allowed(user)
  const words = mine.flatMap((c) => (c.word ? [{ text: c.word }] : []))
  await callBot(token, 'setMyCommands', {
    scope: { type: 'chat', chat_id: user.chatId },
    commands: mine.map((c) => ({ command: c.command, description: c.about })),
  })
  await callBot(token, 'sendMessage', { chat_id: user.chatId, text, reply_markup: { keyboard: chunk(words, 2), resize_keyboard: true, is_persistent: true } })
}

async function search(user: BotUser, text: string): Promise<Screen> {
  const query = cut(text, 100)
  const [orders, products] = await Promise.all([
    can(user, 'orders') ? orderRows(query.replace(/^№\s*/, ''), 6) : [],
    can(user, 'products') ? productRows(query, 6) : [],
  ])
  const found = orders.length + products.length > 0
  return {
    text: lines(`🔍 <b>${esc(query)}</b>`, '', found ? [orders.length > 0 && 'замовлення', products.length > 0 && 'товари'].filter(Boolean).join(' та ').replace(/^./, (c) => c.toUpperCase()) + ':' : 'Нічого не знайдено. Спробуйте коротше або інакше.', !found && can(user, 'chat', true) && 'Щоб відповісти покупцеві, скористайтеся функцією «Відповісти» на його повідомленні.'),
    rows: [...orders, ...products, [home]],
  }
}

/** From a link of the admin center: this chat gets new orders and warnings. */
export async function makeMainChat(staff: AdminUser, chatId: string): Promise<boolean> {
  if (!canWrite(staff.permissions, 'settings')) return false
  try {
    return (await actAs(staff, () => setMainChat(chatId))).success
  } catch (e) {
    void reportError('telegram.bot', e, { context: { reason: 'main-chat' } })
    return false
  }
}

const DENIED: Toast = { toast: '⛔️ Немає прав на цю дію', alert: true }

/** Runs a button or the reply to a question with the rights of this person. Never throws. */
async function act(user: BotUser, table: Map<string, Handler>, action: string, extra: string[] = []): Promise<Answer> {
  const [name, ...args] = action.split(':')
  const handler = table.get(name)
  if (!handler) return { toast: 'Ця кнопка застаріла. Відкрийте меню: /menu' }
  if (!can(user, handler.need, handler.write)) return DENIED
  const work = () => handler.run(user, ...args, ...extra)
  try {
    return await (user.staff ? actAs(user.staff, work) : work())
  } catch (e) {
    void reportError('telegram.bot', e, { context: { reason: name } })
    return { toast: '⚠️ Не вдалося. Спробуйте ще раз або зробіть це в адмін-центрі.', alert: true }
  }
}

/** A reply to a screen with a conversation goes to its visitor; the message may have shown another one before. */
async function remember(chatId: string, messageId: number, thread?: number): Promise<void> {
  if (thread) {
    await pool.query(
      `INSERT INTO chat_telegram_messages (telegram_chat_id, message_id, thread_id) SELECT $1, $2, id FROM chat_threads WHERE id = $3
       ON CONFLICT (telegram_chat_id, message_id) DO UPDATE SET thread_id = EXCLUDED.thread_id`,
      [chatId, messageId, thread],
    )
  } else {
    await pool.query(`DELETE FROM chat_telegram_messages WHERE telegram_chat_id = $1 AND message_id = $2`, [chatId, messageId])
  }
}

async function show(token: string, user: BotUser, screen: Screen, editId?: number): Promise<void> {
  const body = { chat_id: user.chatId, text: screen.text, parse_mode: 'HTML', link_preview_options: { is_disabled: true }, reply_markup: keyboard(screen.rows) }
  if (editId) {
    const edited = await callBot(token, 'editMessageText', { ...body, message_id: editId })
    if (edited.ok || edited.error.includes('not modified')) return remember(user.chatId, editId, screen.thread)
    // A photo, or a message too old to change: answer with a new one.
  }
  const sent = await callBot<{ message_id: number }>(token, 'sendMessage', body)
  if (!sent.ok) throw new Error(sent.error)
  if (screen.thread) await remember(user.chatId, sent.result.message_id, screen.thread)
}

async function askFor(token: string, user: BotUser, { ask, action, hint }: Ask): Promise<void> {
  const sent = await callBot<{ message_id: number }>(token, 'sendMessage', {
    chat_id: user.chatId,
    text: ask,
    reply_markup: { force_reply: true, input_field_placeholder: hint },
  })
  if (!sent.ok) throw new Error(sent.error)
  const thread = idOf(/^chat:(\d+)$/.exec(action)?.[1])
  if (thread) return remember(user.chatId, sent.result.message_id, thread)
  await pool.query(`UPDATE chat_operators SET pending = $2 WHERE id = $1`, [user.id, JSON.stringify({ message: sent.result.message_id, action })])
}

/** A pressed button. `n:` in front opens the answer as a new message and keeps the old one. */
export async function press(token: string, user: BotUser, callbackId: string, data: string, messageId: number): Promise<void> {
  const fresh = data.startsWith('n:')
  const answer = await act(user, BUTTONS, fresh ? data.slice(2) : data)
  const toast = 'toast' in answer ? answer : null
  await callBot(token, 'answerCallbackQuery', { callback_query_id: callbackId, text: toast ? cut(toast.toast, 200) : undefined, show_alert: toast?.alert })
  await deliver(token, user, answer, fresh ? undefined : messageId)
}

async function deliver(token: string, user: BotUser, answer: Answer, editId?: number): Promise<void> {
  if ('ask' in answer) await askFor(token, user, answer)
  else if ('text' in answer) await show(token, user, answer, editId)
  else if (answer.next) await show(token, user, answer.next, editId)
}

/** A typed message: a command, the reply to a question or to a visitor, or something to find. */
export async function typed(token: string, user: BotUser, message: { id: number; text: string; replyTo?: number; updateId: number }): Promise<void> {
  const say = (text: string) =>
    callBot(token, 'sendMessage', { chat_id: user.chatId, text, reply_parameters: { message_id: message.id, allow_sending_without_reply: true } })
  const action = actionOf(message.text)
  if (action) {
    if (/^\/(start|menu|help)/.test(message.text)) await welcome(token, user, 'Кнопки внизу завжди під рукою.')
    return deliver(token, user, await act(user, BUTTONS, action))
  }
  if (message.replyTo) {
    const { rows } = await pool.query<{ thread_id: number }>(
      `SELECT thread_id FROM chat_telegram_messages WHERE telegram_chat_id = $1 AND message_id = $2`,
      [user.chatId, message.replyTo],
    )
    if (rows[0]) return reply(token, user, rows[0].thread_id, message, say)
    // Taken in one step: the same update delivered twice does the work once.
    const { rows: [asked] } = await pool.query<{ action: string }>(
      `WITH old AS (SELECT id, pending->>'action' AS action FROM chat_operators WHERE id = $1 AND (pending->>'message')::bigint = $2 FOR UPDATE)
       UPDATE chat_operators o SET pending = NULL FROM old WHERE o.id = old.id RETURNING old.action`,
      [user.id, message.replyTo],
    )
    if (asked) {
      if (!message.text) return void (await say('Потрібен текст. Натисніть кнопку ще раз.'))
      const answer = await act(user, INPUTS, asked.action, [message.text])
      if ('toast' in answer) await say(answer.toast)
      return deliver(token, user, answer)
    }
  }
  if (!message.text) return
  if (can(user, 'orders') || can(user, 'products')) return deliver(token, user, await act(user, INPUTS, 'find', [message.text]))
  await say('Оберіть повідомлення покупця й натисніть «Відповісти», щоб я знав, кому це надіслати.')
}

async function reply(token: string, user: BotUser, threadId: number, message: { id: number; text: string; updateId: number }, say: (text: string) => Promise<unknown>): Promise<void> {
  if (!can(user, 'chat', true)) return void (await say(DENIED.toast))
  if (!message.text) return void (await say('Поки що передаю лише текст.'))
  const sent = await answerThread(user, threadId, message.text, message.updateId)
  if (!sent) return
  // The answer to an answer also leads to the same conversation.
  await remember(user.chatId, message.id, threadId)
  if (sent.note) await say(sent.note)
  else await callBot(token, 'setMessageReaction', { chat_id: user.chatId, message_id: message.id, reaction: [{ type: 'emoji', emoji: '👍' }] })
}
