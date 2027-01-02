import { orderLineDetails } from '@/lib/shop/preorder'
import { createTtnForOrder } from '@/app/actions/ttn'
import { getOrder, listOrders, updateOrderDelivery, updateOrderPayment, updateOrderStatus, type OrderListRow } from '@/app/actions/orders'
import { can, type BotUser } from '@/lib/bot/access'
import { refusal, type Handler, type Section } from '@/lib/bot/sections'
import { btn, chunk, cut, esc, home, idOf, lines, link, pager, uah, when, type Answer, type Button, type Screen } from '@/lib/bot/ui'
import { pool } from '@/lib/db'
import { carrierTrackingUrl, digitsPhone } from '@/lib/delivery/ttn'
import { getAdminDictionary } from '@/lib/i18n/admin/dictionaries'
import { serverMessage } from '@/lib/i18n/server-messages'
import { getDeliveryMethodLabel, getOrderStatusLabel, getPaymentMethodLabel, getPaymentStatusLabel, ORDER_STATUS_TRANSITIONS, type OrderStatus } from '@/lib/order-status'
import { ATTENTION_KINDS, getAttentionGroups, type AttentionKind } from '@/lib/orders/attention'
import { splitOrderNote } from '@/lib/payments/public-requisites'
import { getPublicSiteUrl } from '@/lib/seo'

const PER_PAGE = 8
const ICON: Record<string, string> = { pending_payment: '⏳', new: '🆕', accepted: '👌', processing: '🛠', shipped: '🚚', done: '✅', cancelled: '❌' }
const TABS = ['new', 'accepted', 'processing', 'shipped', 'all']

const label = (status: string) => getOrderStatusLabel(status, 'uk')
const row = (o: Pick<OrderListRow, 'id' | 'orderNumber' | 'customerName' | 'total' | 'status'>) =>
  btn(`${ICON[o.status] ?? ''} №${o.orderNumber} · ${cut(o.customerName ?? 'Без імені', 18)} · ${uah(o.total)}`, 'o', o.id)

export const orderRows = async (search: string, limit: number): Promise<Button[][]> =>
  (await listOrders({ search, perPage: limit })).items.map((o) => [row(o)])

async function list(_: BotUser, status = 'new', rawPage = '1'): Promise<Screen> {
  const { items, total, page } = await listOrders({ status, page: idOf(rawPage) || 1, perPage: PER_PAGE })
  const tabs = TABS.map((s) => btn(`${s === status ? '• ' : ''}${s === 'all' ? 'Усі' : label(s)}`, 'ol', s, 1))
  return {
    text: lines(`📦 <b>Замовлення</b> · ${status === 'all' ? 'усі' : esc(label(status).toLowerCase())}: ${total}`, items.length === 0 && '\nТут порожньо.'),
    rows: [...items.map((o) => [row(o)]), ...pager(page, Math.ceil(total / PER_PAGE), 'ol', status), ...chunk(tabs, 3), [btn('⚠️ Потребує уваги', 'oa'), home]],
  }
}

async function customerHistory(phone: string | null, id: number): Promise<string | null> {
  if (!phone) return null
  const { rows } = await pool.query<{ n: number; sum: string; cancelled: number }>(
    `SELECT COUNT(*)::int AS n, COALESCE(SUM(total) FILTER (WHERE status <> 'cancelled'), 0) AS sum,
            COUNT(*) FILTER (WHERE status = 'cancelled')::int AS cancelled
       FROM orders WHERE customer_phone = $1 AND id <> $2`,
    [phone, id],
  )
  const { n, sum, cancelled } = rows[0]
  return n === 0 ? '🌱 Перше замовлення покупця' : `🔁 Раніше: ${n} на ${uah(sum)}${cancelled ? `, скасовано ${cancelled}` : ''}`
}

export async function orderScreen(user: BotUser, rawId: string): Promise<Screen> {
  const data = await getOrder(idOf(rawId))
  if (!data) return { text: 'Замовлення не знайдено.', rows: [[home]] }
  const { order: o, items, history } = data
  const [site, before] = await Promise.all([getPublicSiteUrl(), customerHistory(o.customerPhone, o.id)])
  const place = [getDeliveryMethodLabel(o.deliveryMethod, 'uk'), o.deliveryCity, o.deliveryBranch, o.deliveryAddress].filter(Boolean).join(', ')
  const comment = splitOrderNote(o.note).comment
  const tracking = o.trackingNumber && carrierTrackingUrl(o.deliveryMethod, o.trackingNumber)
  const text = lines(
    `📦 <b>Замовлення №${esc(o.orderNumber)}</b> · ${when(o.createdAt)}`,
    `${ICON[o.status] ?? ''} ${esc(label(o.status))} · 💳 ${esc(getPaymentStatusLabel(o.paymentStatus, 'uk'))}`,
    '',
    `👤 <b>${esc(o.customerName ?? '—')}</b>`,
    o.customerPhone && `📞 ${esc(o.customerPhone)}`,
    o.customerEmail && `✉️ ${esc(o.customerEmail)}`,
    before,
    '',
    ...items.slice(0, 25).map((i) => `▪️ ${esc(cut(i.name, 90))}${orderLineDetails(i) ? ` (${esc(cut(orderLineDetails(i), 90))})` : ''} — ${i.quantity} × ${uah(i.price)}`),
    items.length > 25 && `… та ще ${items.length - 25}`,
    '',
    Number(o.discountTotal) > 0 && `🏷 Знижка${o.promoCode ? ` (${esc(o.promoCode)})` : ''}: −${uah(o.discountTotal)}`,
    Number(o.deliveryCost) > 0 && `📮 Вартість доставки: ${uah(o.deliveryCost)}`,
    `💰 <b>Разом: ${uah(o.total)}</b> · ${esc(getPaymentMethodLabel(o.paymentMethod, 'uk') ?? '—')}`,
    place && `🚚 ${esc(cut(place, 300))}`,
    o.trackingNumber && `📮 ТТН: ${tracking ? `<a href="${esc(tracking)}">${esc(o.trackingNumber)}</a>` : esc(o.trackingNumber)}${o.deliveryStatus ? ` · ${esc(o.deliveryStatus)}` : ''}`,
    comment && `💬 ${esc(cut(comment, 400))}`,
    history.length > 0 && `\n<b>Останні зміни</b>`,
    ...history.slice(0, 3).map((h) => `${when(h.createdAt)} · ${esc(cut(serverMessage(h.message ?? '', 'uk'), 120))}`),
  )

  const rows: Button[][] = []
  if (can(user, 'orders', true)) {
    const next = ORDER_STATUS_TRANSITIONS[o.status as OrderStatus] ?? []
    const steps = next.filter((s) => s !== 'cancelled').map((s) => btn(o.status === 'cancelled' ? '↩️ Відновити' : `${ICON[s]} ${label(s)}`, 'os', o.id, s))
    rows.push(...chunk(steps, 2))
    const open = o.status !== 'cancelled' && o.status !== 'done'
    if (open && !o.trackingNumber) {
      rows.push([...(o.deliveryMethod === 'nova_poshta' ? [btn('📮 Створити ТТН', 'ot', o.id)] : []), btn('⌨️ Ввести ТТН', 'on', o.id)])
    }
    rows.push([
      ...(o.paymentStatus === 'unpaid' && o.status !== 'cancelled' && can(user, 'payments', true) ? [btn('💰 Оплачено', 'op', o.id)] : []),
      btn('📝 Нотатка', 'om', o.id),
      ...(next.includes('cancelled') ? [btn('❌ Скасувати', 'oc', o.id)] : []),
    ])
  }
  const phone = digitsPhone(o.customerPhone ?? '')
  if (phone) rows.push([link('Telegram покупця', `https://t.me/+${phone}`), link('WhatsApp', `https://wa.me/${phone}`)])
  if (site.startsWith('https://')) rows.push([link('🔗 В адмін-центрі', `${site}/admin/orders/${o.id}`)])
  rows.push([btn('🔄 Оновити', 'o', o.id), btn('‹ Замовлення', 'ol'), home])
  return { text, rows }
}

async function ofCustomer(_: BotUser, phone: string): Promise<Screen> {
  return { text: `👤 Замовлення покупця ${esc(phone)}`, rows: [...(await orderRows(phone, 15)), [btn('‹ Покупці', 'cu'), home]] }
}

const confirm = async (id: string, text: string, yes: Button): Promise<Screen> => ({ text, rows: [[yes, btn('‹ Назад', 'o', id)]] })

async function setStatus(user: BotUser, id: string, status: string): Promise<Answer> {
  const res = await updateOrderStatus(idOf(id), status)
  const due = 'refundDue' in res && res.refundDue
  return refusal(res) ?? { toast: due ? '⚠️ Замовлення було оплачене: поверніть гроші покупцю' : `Готово: ${label(status)}`, alert: Boolean(due), next: await orderScreen(user, id) }
}

async function makeTtn(user: BotUser, id: string, force?: string): Promise<Answer> {
  const res = await createTtnForOrder(idOf(id), force ? { forceCreate: true } : {})
  if (res.ok) return { toast: `ТТН ${res.ttn}${res.warning ? `\n⚠️ ${res.warning}` : ''}`, alert: Boolean(res.warning), next: await orderScreen(user, id) }
  if (res.needsConfirm) return confirm(id, `⚠️ ${esc(res.error ?? 'Можливо, накладна вже є.')}`, btn('Усе одно створити', 'oty', id, 1))
  return { toast: `⚠️ ${res.error ?? 'Не вдалося створити ТТН'}`, alert: true }
}

const KINDS = getAdminDictionary('uk').attention.kinds
const isKind = (k: string): k is AttentionKind => (ATTENTION_KINDS as readonly string[]).includes(k)

async function attention(_: BotUser, kind = ''): Promise<Screen> {
  const groups = await getAttentionGroups()
  const group = isKind(kind) && groups.find((g) => g.kind === kind)
  if (group) {
    return {
      text: lines(`⚠️ <b>${esc(KINDS[group.kind].title)}</b>: ${group.total}`, esc(KINDS[group.kind].hint)),
      rows: [...group.orders.slice(0, 12).map((o) => [row({ ...o, total: String(o.total) })]), [btn('‹ Назад', 'oa'), home]],
    }
  }
  return {
    text: lines('⚠️ <b>Потребує уваги</b>', groups.length === 0 ? '\nУсе гаразд, проблемних замовлень немає. 🎉' : '\nОберіть причину:'),
    rows: [...groups.map((g) => [btn(`${KINDS[g.kind].title} · ${g.total}`, 'oa', g.kind)]), [btn('‹ Замовлення', 'ol'), home]],
  }
}

const view = (run: Handler['run']): Handler => ({ need: 'orders', run })
const change = (run: Handler['run']): Handler => ({ need: 'orders', write: true, run })

export const ORDERS: Section = {
  buttons: {
    ol: view(list),
    cf: view(ofCustomer),
    oa: view(attention),
    o: view(orderScreen),
    os: change(setStatus),
    oc: change((_, id) => confirm(id, 'Скасувати замовлення? Товар повернеться на склад.', btn('❌ Так, скасувати', 'os', id, 'cancelled'))),
    op: change((_, id) => confirm(id, 'Позначити, що гроші отримано?', btn('💰 Так, оплачено', 'opy', id))),
    opy: change(async (user, id) => refusal(await updateOrderPayment(idOf(id), 'paid')) ?? { toast: 'Оплату позначено', next: await orderScreen(user, id) }),
    ot: change((_, id) => confirm(id, 'Створити накладну Нової Пошти за даними замовлення?', btn('📮 Так, створити', 'oty', id))),
    oty: change(makeTtn),
    on: change(async (_, id) => ({ ask: 'Надішліть номер накладної (ТТН):', action: `on:${id}`, hint: '2045…' })),
    om: change(async (_, id) => ({ ask: 'Напишіть нотатку. Її побачать лише співробітники.', action: `om:${id}` })),
  },
  inputs: {
    on: change(async (user, id, text) => refusal(await updateOrderDelivery(idOf(id), { trackingNumber: text })) ?? { toast: 'ТТН збережено', next: await orderScreen(user, id) }),
    om: change(async (user, id, text) => {
      await pool.query(
        `INSERT INTO order_history (order_id, type, message, actor) SELECT id, 'note', $2, $3 FROM orders WHERE id = $1`,
        [idOf(id), cut(text, 2000), user.name],
      )
      return { toast: 'Нотатку додано', next: await orderScreen(user, id) }
    }),
  },
}
