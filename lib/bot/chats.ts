import { can, type BotUser } from '@/lib/bot/access'
import type { Handler, Section } from '@/lib/bot/sections'
import { btn, cut, esc, home, idOf, lines, when, type Answer, type Button, type Screen } from '@/lib/bot/ui'
import { addStaffMessage, closeThread, listThreads, markStaffRead, messagesOf, threadInfo } from '@/lib/chat/store'
import { announceStaff } from '@/lib/chat/telegram'
import { MAX_STAFF_TEXT } from '@/lib/chat/types'
import { getPublicSiteUrl } from '@/lib/seo'

const SHOWN = 10
const LAST = 10

async function list(): Promise<Screen> {
  const threads = await listThreads(50)
  // Unanswered first, then whoever is on the site right now.
  const rank = (t: (typeof threads)[number]) => (t.unread > 0 ? 0 : t.online && !t.closed ? 1 : t.closed ? 3 : 2)
  const shown = threads.toSorted((a, b) => rank(a) - rank(b)).slice(0, SHOWN)
  const waiting = threads.filter((t) => t.unread > 0).length
  return {
    text: lines('💬 <b>Онлайн-чат</b>', shown.length === 0 ? '\nДіалогів ще не було.' : `Чекають відповіді: ${waiting}`, shown.length > 0 && '🔴 нове · 🟢 на сайті · ✔️ завершено'),
    rows: [
      ...shown.map((t) => [btn(`${t.unread > 0 ? `🔴${t.unread}` : t.online ? '🟢' : t.closed ? '✔️' : '▫️'} ${cut(t.name ?? `Відвідувач ${t.id}`, 16)}: ${cut(t.last.replace(/\s+/g, ' '), 34)}`, 't', t.id)]),
      [btn('🔄 Оновити', 'tl'), home],
    ],
  }
}

export async function threadScreen(user: BotUser, rawId: string): Promise<Screen> {
  const id = idOf(rawId)
  const info = await threadInfo(id)
  if (!info) return { text: 'Діалог не знайдено.', rows: [[btn('‹ Діалоги', 'tl'), home]] }
  const [messages, site] = await Promise.all([messagesOf(id), getPublicSiteUrl()])
  const write = can(user, 'chat', true)
  if (write) await markStaffRead(id)
  const actions: Button[][] = write
    ? [[btn('✍️ Відповісти', 'ta', id), btn('⚡ Швидка відповідь', 'tq', id)], [btn('✔️ Завершити', 'tc', id), btn('🔄 Оновити', 't', id)]]
    : []
  return {
    text: lines(
      `💬 <b>${esc(info.name ?? 'Відвідувач')}</b> · ${info.online ? '🟢 на сайті' : '⚪️ не на сайті'}`,
      info.contact && `☎️ ${esc(info.contact)}`,
      info.page && `📄 ${esc(site + info.page)}`,
      '',
      messages.length > LAST && `<i>Раніше ще ${messages.length - LAST}</i>`,
      ...messages.slice(-LAST).map((m) => `${m.author === 'staff' ? `↩️ <b>${esc(m.staffName ?? 'Магазин')}</b>` : '👤'} <i>${when(m.createdAt)}</i>\n${esc(cut(m.body, 320))}`),
    ),
    rows: [...actions, [btn('‹ Діалоги', 'tl'), home]],
    thread: write ? id : undefined,
  }
}

/** Sends the answer to the site. Null when Telegram brought the same message again. */
export async function answerThread(user: BotUser, id: number, text: string, updateId: number | null): Promise<{ note: string | null } | null> {
  const body = text.slice(0, MAX_STAFF_TEXT)
  const saved = await addStaffMessage(id, user.name, body, updateId)
  if (!saved) return null
  await announceStaff(id, user.name, body, user.chatId)
  const visitor = await threadInfo(id)
  if (!visitor || visitor.online) return { note: null }
  return { note: `Покупець уже не на сайті й побачить відповідь, коли повернеться.${visitor.contact ? ` Контакт: ${visitor.contact}` : ''}` }
}

const change = (run: Handler['run']): Handler => ({ need: 'chat', write: true, run })

async function quick(user: BotUser, id: string): Promise<Screen> {
  return {
    text: lines('⚡ <b>Швидка відповідь</b>', 'Натисніть, і вона одразу піде покупцеві. Список змінюється в налаштуваннях бота.'),
    rows: [...user.prefs.quick.map((q, i) => [btn(q, 'ts', id, i)]), [btn('‹ Назад', 't', id)]],
  }
}

async function sendQuick(user: BotUser, id: string, index: string): Promise<Answer> {
  const text = user.prefs.quick[Number(index)]
  if (!text) return { toast: '⚠️ Такої відповіді вже немає', next: await quick(user, id) }
  const sent = await answerThread(user, idOf(id), text, null)
  return { toast: sent?.note ?? (sent ? 'Надіслано' : '⚠️ Діалог видалено'), alert: Boolean(sent?.note), next: await threadScreen(user, id) }
}

export const CHATS: Section = {
  buttons: {
    tl: { need: 'chat', run: list },
    t: { need: 'chat', run: threadScreen },
    ta: change(async (_, id) => ({ ask: 'Напишіть відповідь покупцеві:', action: `chat:${id}` })),
    tq: change(quick),
    ts: change(sendQuick),
    tc: change(async (user, id) => ({ toast: (await closeThread(idOf(id))) ? 'Діалог завершено' : 'Діалог уже завершено', next: await threadScreen(user, id) })),
    // Under every message of a visitor.
    close: change(async (_, id) => ({ toast: (await closeThread(idOf(id))) ? 'Діалог завершено' : 'Діалог уже завершено' })),
  },
}
