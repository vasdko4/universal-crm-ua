import { getStatsSummary, getTopProductsPeriod } from '@/app/actions/analytics'
import { can, type BotUser } from '@/lib/bot/access'
import { pendingFeedback } from '@/lib/bot/reviews'
import type { Section } from '@/lib/bot/sections'
import { btn, cut, esc, home, kyivDay, lines, uah, type Screen } from '@/lib/bot/ui'
import { financialOrdersWhere, financialPaymentsJoin, moneyReceivedWhere, netOrderTotal } from '@/lib/analytics/financial'
import { countUnread } from '@/lib/chat/store'
import { pool } from '@/lib/db'
import { countAttention } from '@/lib/orders/attention'

type Day = { orders: number; revenue: number; received: number; visitors: number }

/** One Kyiv day, `back` days ago. */
export async function dayNumbers(back: number): Promise<Day> {
  const from = `((date_trunc('day', NOW() AT TIME ZONE 'Europe/Kyiv') - $1::int * INTERVAL '1 day') AT TIME ZONE 'Europe/Kyiv')`
  const to = `((date_trunc('day', NOW() AT TIME ZONE 'Europe/Kyiv') - ($1::int - 1) * INTERVAL '1 day') AT TIME ZONE 'Europe/Kyiv')`
  const [orders, traffic] = await Promise.all([
    pool.query<Omit<Day, 'visitors'>>(
      `SELECT COUNT(*)::int AS orders, COALESCE(SUM(${netOrderTotal('o', 'p')}), 0)::float AS revenue,
              COALESCE(SUM(${netOrderTotal('o', 'p')}) FILTER (WHERE ${moneyReceivedWhere('o')}), 0)::float AS received
         FROM orders o ${financialPaymentsJoin('o', 'p')}
        WHERE ${financialOrdersWhere('o')} AND o.created_at >= ${from} AND o.created_at < ${to}`,
      [back],
    ),
    pool.query<{ n: number }>(
      `SELECT COUNT(DISTINCT session_id)::int AS n FROM analytics_events
        WHERE type = 'pageview' AND NOT is_bot AND created_at >= ${from} AND created_at < ${to}`,
      [back],
    ),
  ])
  return { ...orders.rows[0], visitors: traffic.rows[0].n }
}

export const change = (now: number, before: number): string => {
  if (before === 0 || now === before) return ''
  const percent = Math.round(((now - before) / before) * 100)
  return percent === 0 ? '' : ` (${percent > 0 ? '▲' : '▼'} ${Math.abs(percent)}%)`
}

const PERIODS: [number, string][] = [[1, 'Сьогодні'], [7, '7 днів'], [30, '30 днів'], [90, '90 днів']]
const trend = (t: number | null) => (t == null || Math.round(t) === 0 ? '' : ` (${t > 0 ? '▲' : '▼'} ${Math.abs(Math.round(t))}%)`)

async function report(_: BotUser, raw = '1'): Promise<Screen> {
  const days = PERIODS.find(([d]) => String(d) === raw)?.[0] ?? 1
  const [s, top] = await Promise.all([getStatsSummary(days, { humansOnly: true }), getTopProductsPeriod(days, 5)])
  return {
    text: lines(
      `📊 <b>Звіт: ${PERIODS.find(([d]) => d === days)![1].toLowerCase()}</b>`,
      '',
      `📦 Замовлень: <b>${s.orders}</b>${trend(s.trends.orders)}`,
      `💰 На суму: <b>${uah(Math.round(s.revenue))}</b>${trend(s.trends.revenue)}`,
      `✅ Отримано: ${uah(Math.round(s.receivedRevenue))}`,
      s.orders > 0 && `🧾 Середній чек: ${uah(Math.round(s.revenue / s.orders))}`,
      s.costTotal > 0 && `📈 Прибуток: ${uah(Math.round(s.profit))} · ${Math.round(s.profitMargin)}%${trend(s.trends.profit)}`,
      `👥 Відвідувачів: ${s.visitors}${trend(s.trends.visitors)}`,
      `🛒 Додали в кошик: ${s.addToCarts}`,
      `🎯 Конверсія: ${s.conversionRate.toFixed(1)}%`,
      top.length > 0 && '\n<b>Найкраще продається</b>',
      ...top.map((p, i) => `${i + 1}. ${esc(cut(p.name, 70))} — ${p.unitsSold} шт, ${uah(Math.round(p.revenue))}`),
    ),
    rows: [PERIODS.map(([d, text]) => btn(d === days ? `• ${text}` : text, 'st', d)), [home]],
  }
}

/** The daily summary: in the morning about yesterday, later about today. */
export async function dailyReport(user: BotUser, hour: number): Promise<Screen | null> {
  const back = hour < 12 ? 1 : 0
  const money = can(user, 'statistics')
  const orders = can(user, 'orders')
  if (!money && !orders) return null
  const [day, before, counts] = await Promise.all([dayNumbers(back), dayNumbers(back + 1), counters(user)])
  const date = kyivDay(new Date(Date.now() - back * 86_400_000)).split('-').reverse().slice(0, 2).join('.')
  return {
    text: lines(
      `🗓 <b>Підсумок за ${back ? 'вчора' : 'сьогодні'}, ${date}</b>`,
      '',
      `📦 Замовлень: <b>${day.orders}</b>${change(day.orders, before.orders)}`,
      money && `💰 На суму: <b>${uah(Math.round(day.revenue))}</b>${change(day.revenue, before.revenue)}`,
      money && `✅ Отримано: ${uah(Math.round(day.received))}`,
      money && `👥 Відвідувачів: ${day.visitors}${change(day.visitors, before.visitors)}`,
      waiting(counts) && '\n<b>Чекає на вас</b>',
      waiting(counts),
    ),
    rows: [[...(money ? [btn('📊 Звіт', 'n', 'st', back ? 7 : 1)] : []), btn('☰ Меню', 'n', 'home')]],
  }
}

export type Counters = { newOrders: number; attention: number; chats: number; reviews: number; questions: number }

/** What is waiting, by the rights of this person; a section they may not see counts as zero. */
export async function counters(user: BotUser): Promise<Counters> {
  const orders = can(user, 'orders')
  const [newOrders, attention, chats, feedback] = await Promise.all([
    orders ? pool.query<{ n: number }>(`SELECT COUNT(*)::int AS n FROM orders WHERE status = 'new'`).then((r) => r.rows[0].n) : 0,
    orders ? countAttention() : 0,
    can(user, 'chat') ? countUnread() : 0,
    can(user, 'reviews') ? pendingFeedback() : { reviews: 0, questions: 0 },
  ])
  return { newOrders, attention, chats, ...feedback }
}

export const waiting = (c: Counters): string =>
  [
    c.newOrders > 0 && `🆕 Нових замовлень: ${c.newOrders}`,
    c.attention > 0 && `⚠️ Потребує уваги: ${c.attention}`,
    c.chats > 0 && `💬 Чати без відповіді: ${c.chats}`,
    c.reviews > 0 && `⭐ Відгуки на перевірку: ${c.reviews}`,
    c.questions > 0 && `❓ Питання без відповіді: ${c.questions}`,
  ].filter(Boolean).join('\n')

export const STATS: Section = { buttons: { st: { need: 'statistics', run: report } } }
