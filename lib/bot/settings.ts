import { updateStoreSettings } from '@/app/actions/settings-store'
import { can, QUICK_MAX, savePrefs, TOPICS, type BotUser, type Topic } from '@/lib/bot/access'
import { refusal, type Handler, type Section } from '@/lib/bot/sections'
import { botToken, callBot } from '@/lib/bot/api'
import { btn, chunk, cut, esc, home, kyivClock, kyivDay, lines, type Answer, type Button, type Screen } from '@/lib/bot/ui'
import { pool } from '@/lib/db'
import type { PermissionKey } from '@/lib/permissions'
import { getStoreSettingsInternal } from '@/lib/store-settings'

const TOPIC: Record<Topic, { title: string; need: PermissionKey }> = {
  orders: { title: 'Нові замовлення', need: 'orders' },
  chat: { title: 'Повідомлення в чаті', need: 'chat' },
  reviews: { title: 'Відгуки й питання', need: 'reviews' },
}
const QUIET: [number, number][] = [[21, 8], [22, 8], [22, 9], [23, 7], [23, 9], [0, 8]]
const REPORT = [8, 9, 10, 18, 20, 21, 22]
const at = (h: number) => `${String(h).padStart(2, '0')}:00`

/** The chat that gets new orders and warnings. Runs with the rights of whoever asked. */
export async function setMainChat(chatId: string) {
  const { notifications } = await getStoreSettingsInternal()
  // An empty token means "keep the saved one" (app/actions/settings-store.ts).
  return updateStoreSettings({ notifications: { ...notifications, telegramBotToken: '', telegramEnabled: true, telegramChatId: chatId } })
}

export async function settingsScreen(user: BotUser): Promise<Screen> {
  const { notifications: n } = await getStoreSettingsInternal()
  const main = n.telegramEnabled && n.telegramChatId.trim() === user.chatId
  const topics = TOPICS.filter((t) => can(user, TOPIC[t].need))
  const { prefs } = user
  return {
    text: lines(
      '⚙️ <b>Налаштування бота</b>',
      `${esc(user.name)}, вони лише ваші: колеги налаштовують собі окремо.`,
      '',
      `🗓 Щоденний підсумок: ${prefs.report === null ? 'вимкнено' : `о ${at(prefs.report)}`}`,
      `🌙 Без звуку: ${prefs.quiet ? `${at(prefs.quiet[0])}–${at(prefs.quiet[1])}` : 'ні'}`,
      `⚡ Швидких відповідей: ${prefs.quick.length}`,
      main && '📍 Це головний чат: сюди також надходять попередження про помилки, безпеку й залишки.',
      '\nНатисніть, щоб увімкнути або вимкнути сповіщення:',
    ),
    rows: [
      ...topics.map((t) => [btn(`${prefs.mute.includes(t) ? '🔕' : '🔔'} ${TOPIC[t].title}`, 'gm', t)]),
      [btn('🗓 Підсумок', 'gr'), btn('🌙 Без звуку', 'gq')],
      ...(can(user, 'chat', true) ? [[btn('⚡ Швидкі відповіді', 'gf')]] : []),
      ...(can(user, 'settings', true) && !main ? [[btn('📍 Зробити цей чат головним', 'gc')]] : []),
      [btn('🚪 Відключити мій Telegram', 'gx')],
      [home],
    ],
  }
}

const mine = (run: Handler['run']): Handler => ({ need: null, run })

async function quickList(user: BotUser): Promise<Screen> {
  return {
    text: lines('⚡ <b>Швидкі відповіді в чаті</b>', '', ...user.prefs.quick.map((q, i) => `${i + 1}. ${esc(q)}`), user.prefs.quick.length === 0 && 'Список порожній.'),
    rows: [
      ...chunk(user.prefs.quick.map((_, i) => btn(`🗑 ${i + 1}`, 'gfd', i)), 5),
      [...(user.prefs.quick.length < QUICK_MAX ? [btn('➕ Додати', 'gfa')] : []), btn('‹ Назад', 'gs')],
    ],
  }
}

async function setReport(user: BotUser, raw: string): Promise<Answer> {
  const hour = raw === 'off' ? null : REPORT.find((h) => String(h) === raw)
  if (hour === undefined) return { toast: '⚠️ Невідома дія' }
  const next = await savePrefs(user, { report: hour })
  // The hour has passed already: the first summary comes tomorrow, not at once.
  if (hour !== null) {
    await pool.query(`UPDATE chat_operators SET report_on = CASE WHEN $2 THEN $3::date END WHERE id = $1`, [user.id, kyivClock() >= hour, kyivDay()])
  }
  return { toast: hour === null ? 'Підсумок вимкнено' : `Підсумок о ${at(hour)}`, next: await settingsScreen(next) }
}

async function setQuiet(user: BotUser, raw: string): Promise<Answer> {
  const quiet = raw === 'off' ? null : QUIET[Number(raw)]
  if (quiet === undefined) return { toast: '⚠️ Невідома дія' }
  return { toast: quiet ? 'У ці години сповіщення приходять без звуку' : 'Сповіщення завжди зі звуком', next: await settingsScreen(await savePrefs(user, { quiet })) }
}

const back: Button[] = [btn('‹ Назад', 'gs')]

export const SETTINGS: Section = {
  buttons: {
    gs: mine(settingsScreen),
    gm: mine(async (user, raw) => {
      const topic = TOPICS.find((t) => t === raw)
      if (!topic) return { toast: '⚠️ Невідома дія' }
      const on = user.prefs.mute.includes(topic)
      return settingsScreen(await savePrefs(user, { mute: on ? user.prefs.mute.filter((t) => t !== topic) : [...user.prefs.mute, topic] }))
    }),
    gr: mine(async () => ({
      text: '🗓 <b>Щоденний підсумок</b>\n\nО котрій надсилати? Зранку він розповідає про вчора, після полудня — про сьогодні.',
      rows: [...chunk(REPORT.map((h) => btn(at(h), 'grs', h)), 4), [btn('Не надсилати', 'grs', 'off'), ...back]],
    })),
    grs: mine(setReport),
    gq: mine(async () => ({
      text: '🌙 <b>Години без звуку</b>\n\nПовідомлення приходитимуть, але тихо.',
      rows: [...chunk(QUIET.map(([a, b], i) => btn(`${at(a)}–${at(b)}`, 'gqs', i)), 2), [btn('Завжди зі звуком', 'gqs', 'off'), ...back]],
    })),
    gqs: mine(setQuiet),
    gf: mine(quickList),
    gfa: mine(async () => ({ ask: 'Напишіть текст швидкої відповіді (до 300 символів):', action: 'gfa' })),
    gfd: mine(async (user, index) => quickList(await savePrefs(user, { quick: user.prefs.quick.filter((_, i) => String(i) !== index) }))),
    gc: {
      need: 'settings',
      write: true,
      run: async () => ({
        text: '📍 Сюди надходитимуть нові замовлення та попередження магазину: помилки, безпека, залишки, падіння продажів. Попередній чат їх більше не отримуватиме.',
        rows: [[btn('📍 Так, сюди', 'gcy')], back],
      }),
    },
    gcy: {
      need: 'settings',
      write: true,
      run: async (user) => {
        const res = await setMainChat(user.chatId)
        return refusal(res) ?? { toast: 'Тепер це головний чат', next: await settingsScreen(user) }
      },
    },
    gx: mine(async () => ({ text: '🚪 Відключити цей Telegram від магазину? Підключити знову можна в адмін-центрі.', rows: [[btn('🚪 Так, відключити', 'gxy')], back] })),
    gxy: mine(async (user) => {
      await pool.query(`DELETE FROM chat_operators WHERE id = $1`, [user.id])
      // Takes the keyboard under the text field away too.
      await callBot(await botToken(), 'sendMessage', { chat_id: user.chatId, text: 'Telegram відключено. Гарного дня!', reply_markup: { remove_keyboard: true } })
      return { toast: 'Відключено' }
    }),
  },
  inputs: {
    gfa: mine(async (user, text) => {
      if (user.prefs.quick.length >= QUICK_MAX) return { toast: `⚠️ Не більше ${QUICK_MAX} відповідей` }
      return quickList(await savePrefs(user, { quick: [...user.prefs.quick, cut(text, 300)] }))
    }),
  },
}
