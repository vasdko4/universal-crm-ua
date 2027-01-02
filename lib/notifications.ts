import { orderLineDetails } from '@/lib/shop/preorder'
import { announceOrder, mainChatExtras } from '@/lib/bot/notify'
import { pool } from '@/lib/db'
import type { Order, OrderItem } from '@/lib/db/schema'
import { sendMail } from '@/lib/mailer'
import { getDeliveryMethodLabel } from '@/lib/order-status'
import { keepAlive } from '@/lib/keep-alive'
import { reportError } from '@/lib/server-errors'
import { currentLetterLook } from '@/lib/design/current-letter'
import { buildOrderMessage, type StoreEmailContext } from '@/lib/order-messages'
import { getStoreSettingsInternal } from '@/lib/store-settings'
import { getPublicSiteUrl } from '@/lib/seo'
import { getProductSlugMap } from '@/lib/shop/queries'
import { noteLooksLikeRequisites, splitOrderNote } from '@/lib/payments/public-requisites'
import { cutText, looksLikeEmail } from '@/lib/text'

function money(v: string | number, currency = 'UAH', locale: string = 'uk') {
  const n = typeof v === 'string' ? Number.parseFloat(v) : v
  const tag = locale === 'ru' || locale === 'ru-RU' ? 'ru-RU' : 'uk-UA'
  const symbol = currency === 'UAH' ? '₴' : currency
  return `${n.toLocaleString(tag).replace(/\u00a0/g, ' ')} ${symbol}`
}

/**
 * Sends a Telegram message via the Bot API. Returns false when Telegram is
 * unreachable or misconfigured — callers treat notifications as best-effort.
 * A saved token may carry a pasted space: the test message trims it, so orders must too.
 */
export async function sendTelegramMessage(
  botToken: string,
  chatId: string,
  text: string,
  fields: object = {},
): Promise<boolean> {
  try {
    const res = await fetch(`https://api.telegram.org/bot${botToken.trim()}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...fields, chat_id: chatId.trim(), text, parse_mode: 'HTML' }),
      signal: AbortSignal.timeout(10_000),
    })
    if (!res.ok) {
      void reportError('telegram.send', new Error('Telegram API request failed'), {
        context: { status: res.status },
      })
      return false
    }
    return true
  } catch (e) {
    void reportError('telegram.send', e)
    return false
  }
}

/**
 * Sends a photo with an HTML caption via the Telegram Bot API. Falls back to
 * a plain text message when the photo can't be delivered (bad URL, size, etc).
 */
export async function sendTelegramPhoto(
  botToken: string,
  chatId: string,
  photoUrl: string,
  caption: string,
  fields: object = {},
): Promise<boolean> {
  try {
    const res = await fetch(`https://api.telegram.org/bot${botToken.trim()}/sendPhoto`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...fields,
        chat_id: chatId.trim(),
        photo: photoUrl,
        caption,
        parse_mode: 'HTML',
      }),
      signal: AbortSignal.timeout(15_000),
    })
    if (!res.ok) {
      void reportError('telegram.photo', new Error('Telegram API request failed'), {
        context: { status: res.status },
      })
      return false
    }
    return true
  } catch (e) {
    void reportError('telegram.photo', e)
    return false
  }
}

const PAYMENT_LABELS: Record<string, string> = {
  cod: 'Накладений платіж',
  requisites: 'Оплата за реквізитами',
  online: 'Онлайн-оплата',
  cash: 'Готівка',
}

function escHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

/**
 * URL sanitizer for href/src attributes. Only http(s) and same-origin
 * relative URLs pass through — anything else (javascript:, data:, …)
 * becomes an empty string so a hostile value can't break out of the attribute.
 */
function safeUrl(raw: string): string {
  const v = raw.trim()
  if (/^https?:\/\//i.test(v)) return v
  if (v.startsWith('/')) return v
  return ''
}

/** The discount that explains why the lines add up to more than the total. */
function orderDiscount(order: Order): { label: string; value: string } | null {
  if (!(Number(order.discountTotal) > 0)) return null
  return {
    label: `Знижка${order.promoCode ? ` (${order.promoCode})` : ''}`,
    value: `−${money(order.discountTotal, order.currency, 'uk')}`,
  }
}

/** Variant and preorder mark after the name. */
function lineNote(i: OrderItem): string {
  const details = orderLineDetails(i)
  return details && ` (${details})`
}

/** What the buyer pays for the delivery on top of the goods; without it the lines do not add up to the total. */
function orderDelivery(order: Order): string | null {
  return Number(order.deliveryCost) > 0 ? money(order.deliveryCost, order.currency, 'uk') : null
}

/** Plain-text version for the admin alert email. */
function buildAdminOrderText(order: Order, items: OrderItem[], siteUrl: string): string {
  const lines = items
    .map((i) => `• ${i.name}${lineNote(i)} — ${i.quantity} шт. × ${money(i.price, order.currency, 'uk')}`)
    .join('\n')
  const delivery = [
    getDeliveryMethodLabel(order.deliveryMethod, 'uk'),
    order.deliveryCity,
    order.deliveryBranch,
    order.deliveryAddress,
  ]
    .filter(Boolean)
    .join(', ')
  const paid = order.paymentStatus === 'paid' ? 'Оплачено' : 'Не оплачено'
  const link = siteUrl ? `\n\n${siteUrl}/admin/orders/${order.id}` : ''
  const comment = splitOrderNote(order.note).comment
  const discount = orderDiscount(order)
  return `Нове замовлення №${order.orderNumber}

Покупець: ${order.customerName ?? '—'}
Телефон: ${order.customerPhone ?? '—'}${order.customerEmail ? `\nEmail: ${order.customerEmail}` : ''}

Товари:
${lines}
${discount ? `\n${discount.label}: ${discount.value}` : ''}${orderDelivery(order) ? `\nВартість доставки: ${orderDelivery(order)}` : ''}
Разом: ${money(order.total, order.currency, 'uk')}
Оплата: ${PAYMENT_LABELS[order.paymentMethod ?? ''] ?? order.paymentMethod ?? '—'} (${paid})${delivery ? `\nДоставка: ${delivery}` : ''}${comment ? `\nКоментар: ${comment}` : ''}${link}`
}

/**
 * Rich HTML template for Telegram: clickable product links, payment method +
 * paid/unpaid badge, delivery and a direct link to the order in the admin.
 */
export function buildAdminOrderHtml(
  order: Order,
  items: OrderItem[],
  siteUrl: string,
  productSlugs: Record<number, string> = {},
): string {
  const itemImg = (src: string | null | undefined): string => {
    if (!src) return ''
    const v = src.startsWith('http') ? src : siteUrl ? `${siteUrl}${src}` : ''
    return safeUrl(v)
  }
  const rowsHtml = items
    .map((i) => {
      const img = itemImg(i.image)
      const thumb = img
        ? `<img src="${escHtml(img)}" width="56" height="56" alt="" style="display:block;width:56px;height:56px;object-fit:contain;border-radius:8px;background:#f4f4f2" />`
        : `<div style="width:56px;height:56px;border-radius:8px;background:#f4f4f2"></div>`
      const name = `${i.name}${lineNote(i)}`
      const productUrl =
        siteUrl && i.productId && productSlugs[i.productId]
          ? safeUrl(`${siteUrl}/product/${productSlugs[i.productId]}`)
          : ''
      const nameHtml = productUrl
        ? `<a href="${escHtml(productUrl)}" style="color:#1a1a1a;text-decoration:none;font-weight:600">${escHtml(name)}</a>`
        : `<span style="font-weight:600">${escHtml(name)}</span>`
      return `<tr>
        <td style="padding:10px 0;border-bottom:1px solid #ececea;width:68px;vertical-align:top">${thumb}</td>
        <td style="padding:10px 12px;border-bottom:1px solid #ececea;vertical-align:top">
          ${nameHtml}
          <div style="font-size:13px;color:#6b6b68;margin-top:4px">${i.quantity} шт. × ${money(i.price, order.currency, 'uk')}</div>
        </td>
        <td style="padding:10px 0;border-bottom:1px solid #ececea;text-align:right;vertical-align:top;white-space:nowrap;font-weight:600">${money(i.total ?? Number(i.price) * i.quantity, order.currency, 'uk')}</td>
      </tr>`
    })
    .join('')
  const delivery = [
    getDeliveryMethodLabel(order.deliveryMethod, 'uk'),
    order.deliveryCity,
    order.deliveryBranch,
    order.deliveryAddress,
  ]
    .filter(Boolean)
    .join(', ')
  const payLabel = PAYMENT_LABELS[order.paymentMethod ?? ''] ?? order.paymentMethod ?? '—'
  const paid = order.paymentStatus === 'paid'
  const paidBadge = paid ? '✅ Оплачено' : '⏳ Не оплачено'
  const comment = splitOrderNote(order.note).comment
  const discount = orderDiscount(order)
  const adminUrl = siteUrl ? safeUrl(`${siteUrl}/admin/orders/${order.id}`) : ''
  // tel: digits (and a leading +) only; render a link only when it looks dialable.
  const telDigits = (order.customerPhone ?? '').replace(/[^+\d]/g, '')
  const telHref = /^\+?\d+$/.test(telDigits) ? `tel:${telDigits}` : ''
  // mailto: only for plausible emails, otherwise plain text.
  const mailHref =
    order.customerEmail && looksLikeEmail(order.customerEmail)
      ? `mailto:${order.customerEmail}`
      : ''

  return `<!DOCTYPE html>
<html lang="uk">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Нове замовлення №${escHtml(String(order.orderNumber))}</title></head>
<body style="margin:0;padding:0;background:#f4f4f2">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all">Нове замовлення №${escHtml(String(order.orderNumber))} — ${money(order.total, order.currency, 'uk')}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f2;padding:24px 12px">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:14px;overflow:hidden;font-family:Arial,Helvetica,sans-serif;color:#1a1a1a">
  <tr><td style="padding:24px 28px;border-bottom:1px solid #ececea">
    <div style="font-size:20px;font-weight:800;color:#1a1a1a">🛒 Нове замовлення №${escHtml(String(order.orderNumber))}</div>
    <div style="font-size:13px;color:#6b6b68;margin-top:4px">${escHtml(new Date(order.createdAt ?? Date.now()).toLocaleString('uk-UA', { timeZone: 'Europe/Kyiv' }))}</div>
  </td></tr>
  <tr><td style="padding:20px 28px 4px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:14px;color:#4a4a47">
      <tr><td style="padding:3px 0;color:#6b6b68">Покупець</td><td style="padding:3px 0;text-align:right;font-weight:600;color:#1a1a1a">${escHtml(order.customerName ?? '—')}</td></tr>
      <tr><td style="padding:3px 0;color:#6b6b68">Телефон</td><td style="padding:3px 0;text-align:right">${telHref ? `<a href="${escHtml(telHref)}" style="color:#1a1a1a;text-decoration:none;font-weight:600">${escHtml(order.customerPhone ?? '—')}</a>` : escHtml(order.customerPhone ?? '—')}</td></tr>
      ${order.customerEmail ? `<tr><td style="padding:3px 0;color:#6b6b68">Email</td><td style="padding:3px 0;text-align:right">${mailHref ? `<a href="${escHtml(mailHref)}" style="color:#1a1a1a">${escHtml(order.customerEmail)}</a>` : escHtml(order.customerEmail)}</td></tr>` : ''}
      <tr><td style="padding:3px 0;color:#6b6b68">Оплата</td><td style="padding:3px 0;text-align:right">${escHtml(payLabel)} — ${paidBadge}</td></tr>
      ${delivery ? `<tr><td style="padding:3px 0;color:#6b6b68">Доставка</td><td style="padding:3px 0;text-align:right">${escHtml(delivery)}</td></tr>` : ''}
      ${comment ? `<tr><td style="padding:3px 0;color:#6b6b68">Коментар</td><td style="padding:3px 0;text-align:right">${escHtml(comment)}</td></tr>` : ''}
    </table>
  </td></tr>
  <tr><td style="padding:12px 28px 4px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;font-size:14px">
      ${rowsHtml}
    </table>
  </td></tr>
  <tr><td style="padding:12px 28px 24px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:14px">
      ${discount ? `<tr><td style="padding:0 0 10px;color:#6b6b68">${escHtml(discount.label)}</td><td style="padding:0 0 10px;text-align:right">${discount.value}</td></tr>` : ''}
      ${orderDelivery(order) ? `<tr><td style="padding:0 0 10px;color:#6b6b68">Вартість доставки</td><td style="padding:0 0 10px;text-align:right">${orderDelivery(order)}</td></tr>` : ''}
      <tr><td style="padding:10px 0 0;font-size:17px;font-weight:700;color:#1a1a1a;border-top:1px solid #ececea">Разом</td><td style="padding:10px 0 0;text-align:right;font-size:17px;font-weight:700;color:#1a1a1a;border-top:1px solid #ececea">${money(order.total, order.currency, 'uk')}</td></tr>
    </table>
    ${adminUrl ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:20px"><tr><td style="border-radius:8px;background:#1a1a1a"><a href="${escHtml(adminUrl)}" style="display:inline-block;padding:12px 28px;font-size:15px;font-weight:700;color:#ffffff;text-decoration:none">Відкрити замовлення в адмінці</a></td></tr></table>` : ''}
  </td></tr>
</table>
</td></tr>
</table>
</body>
</html>`
}

export function buildAdminOrderTelegramHtml(
  order: Order,
  items: OrderItem[],
  siteUrl: string,
  productSlugs: Record<number, string> = {},
): string {
  // Telegram refuses messages over 4096 characters: a big order would never
  // be reported at all, so its tail is only counted.
  let room = 2800
  const shown = items.filter((i) => (room -= i.name.length + lineNote(i).length + 40) > 0)
  const hidden = items.length - shown.length
  const lines = shown
    .map((i) => {
      const name = escHtml(`${i.name}${lineNote(i)}`)
      const label =
        siteUrl && i.productId && productSlugs[i.productId]
          ? `<a href="${escHtml(`${siteUrl}/product/${productSlugs[i.productId]}`)}">${name}</a>`
          : `<b>${name}</b>`
      return `▪️ ${label}\n      ${i.quantity} шт. × ${money(i.price, order.currency, 'uk')}`
    })
    .join('\n')
  const delivery = [
    getDeliveryMethodLabel(order.deliveryMethod, 'uk'),
    order.deliveryCity,
    order.deliveryBranch,
    order.deliveryAddress,
  ]
    .filter(Boolean)
    .join(', ')
  const payLabel = PAYMENT_LABELS[order.paymentMethod ?? ''] ?? order.paymentMethod ?? '—'
  const paidBadge = order.paymentStatus === 'paid' ? '✅ Оплачено' : '⏳ Не оплачено'

  const parts = [
    `🛒 <b>Нове замовлення №${order.orderNumber}</b>`,
    '',
    `👤 <b>${escHtml(order.customerName ?? '—')}</b>`,
    `📞 ${escHtml(order.customerPhone ?? '—')}`,
  ]
  if (order.customerEmail) parts.push(`✉️ ${escHtml(order.customerEmail)}`)
  parts.push('', `📦 <b>Товари (${items.length}):</b>`, lines, ...(hidden ? [`… та ще ${hidden}`] : []), '')
  const discount = orderDiscount(order)
  if (discount) parts.push(`🏷 ${escHtml(discount.label)}: ${discount.value}`)
  if (orderDelivery(order)) parts.push(`📮 Вартість доставки: ${orderDelivery(order)}`)
  parts.push(`💰 <b>Разом: ${money(order.total, order.currency, 'uk')}</b>`)
  parts.push(`💳 ${escHtml(payLabel)} — ${paidBadge}`)
  if (delivery) parts.push(`🚚 ${escHtml(delivery)}`)
  const comment = splitOrderNote(order.note).comment
  if (comment) parts.push(`💬 ${escHtml(cutText(comment, 500))}`)
  if (siteUrl) parts.push('', `🔗 <a href="${escHtml(`${siteUrl}/admin/orders/${order.id}`)}">Відкрити замовлення в адмінці</a>`)
  return parts.join('\n')
}

export type NotificationKind = 'new-order' | 'shipped' | 'delivery-status'
export type NotificationChannel = 'customer-email' | 'admin-email' | 'telegram'

const MAX_OUTBOX_ATTEMPTS = 5
const MAX_BACKOFF_MINUTES = 360

/** A claim older than this can never be a live send (see reapStaleOutboxClaims). */
export const STALE_OUTBOX_CLAIM_MINUTES = 10

/** Retry delay for a failed send: 2^attempts minutes, capped at 6h. Pure. */
export function nextAttemptDelayMs(attempts: number): number {
  const minutes = Math.min(2 ** Math.max(1, attempts), MAX_BACKOFF_MINUTES)
  return minutes * 60_000
}

/**
 * Queue a failed send for the retry worker. Deduped by the partial unique
 * index on (kind, channel, order_id) WHERE status = 'pending'. Returns true
 * when the notification is queued (or an identical pending row already
 * exists) and false when the row could not be written. Never throws: the
 * outbox must not break the notifying call (e.g. the table is missing on an
 * install whose migration has not run yet) — callers that can surface the
 * failure (cron jobs) report a false return, checkout paths ignore it.
 */
export async function enqueueNotification(
  kind: NotificationKind,
  channel: NotificationChannel,
  orderId: number,
): Promise<boolean> {
  try {
    await pool.query(
      `INSERT INTO notification_outbox (kind, channel, order_id, status)
       VALUES ($1, $2, $3, 'pending')
       ON CONFLICT (kind, channel, order_id) WHERE status = 'pending' DO NOTHING`,
      [kind, channel, orderId],
    )
    return true
  } catch {
    return false
  }
}

type OrderNotificationContext = {
  o: Order
  items: OrderItem[]
  settings: Awaited<ReturnType<typeof getStoreSettingsInternal>>
  siteUrl: string
  storeCtx: StoreEmailContext
  productSlugs: Record<number, string>
}

/** Shared order/items/settings load for the notify functions and the retry worker. */
async function loadOrderNotificationContext(orderId: number): Promise<OrderNotificationContext | null> {
  const [orderRes, itemsRes, settings] = await Promise.all([
    pool.query(
      `SELECT id, order_number, customer_name, customer_phone, customer_email,
              delivery_method, delivery_city, delivery_branch, delivery_address,
              delivery_cost, delivery_free, delivery_status, tracking_number, payment_method,
              payment_status, items_total, discount_total, promo_code, total, currency, status, note, locale, created_at
         FROM orders WHERE id = $1`,
      [orderId],
    ),
    pool.query(
      `SELECT id, order_id, product_id, name, sku, image, price, quantity, total, variant_label, preorder_days
         FROM order_items WHERE order_id = $1`,
      [orderId],
    ),
    getStoreSettingsInternal(),
  ])
  if (!orderRes.rows[0]) return null
  // pg returns snake_case — normalize the fields the templates rely on.
  const o = normalizeOrder(orderRes.rows[0])
  const items = itemsRes.rows.map(normalizeItem)
  const productSlugs = await getProductSlugMap(items.map((i) => i.productId))
  // Not the raw setting: "mystore.com" typed without https gives dead links in the letter.
  const hasDomain = settings.seo?.siteUrl || process.env.NEXT_PUBLIC_SITE_URL || process.env.BETTER_AUTH_URL
  const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL
  const siteUrl = !hasDomain && vercelHost ? `https://${vercelHost}` : await getPublicSiteUrl()
  const storeCtx: StoreEmailContext = {
    storeName: settings.storeName,
    siteUrl,
    logoUrl: settings.logoUrl,
    look: await currentLetterLook(),
    phone: settings.contact?.phones?.find(Boolean) ?? null,
    supportEmail: (settings.emailSettings?.fromEmail as string) || null,
    locale: (o.locale ?? settings.defaultLocale) === 'ru' ? ('ru' as const) : ('uk' as const),
  }
  return { o, items, settings, siteUrl, storeCtx, productSlugs }
}

/**
 * One channel of the new-order notification. Returns true when sent OR when
 * there is nothing to send (channel disabled, no address) — false on a real
 * send failure, which the caller enqueues. That includes unconfigured SMTP:
 * sendMail reports it as fallback, not sent (audit A10), so the row is
 * queued for the retry worker instead of silently counted as delivered.
 *
 * Email-toggle semantics (Settings → Email / Сповіщення):
 *
 * - `emailSettings.enabled` ("Email-сповіщення / Надсилати листи клієнтам
 *   про замовлення") is the MASTER switch for customer order emails. While
 *   it is off, no confirmation, shipped or delivery-status email goes out —
 *   the senders below return true ("nothing to send") without touching SMTP.
 *   It does NOT gate anything else: admin alerts have their own toggle,
 *   account emails (password reset / verification codes) and the admin test
 *   email must keep working while order emails are off, so they bypass it
 *   (see the `configured` note in lib/mailer.ts).
 * - `notifications.customerEmailEnabled` ("Лист покупцю") gates only the
 *   plain order-confirmation email. Requisites orders bypass it: the
 *   confirmation doubles as the payment instructions, and the buyer must
 *   get them even when confirmations are off.
 * - Requisites + master toggle off is the one case that must NOT be silent:
 *   the buyer cannot pay without the instructions, so the admin is paged
 *   (reportError with alertAdmin) and the row is NOT enqueued — the channel
 *   is off on purpose, not transiently failing, so retrying would only burn
 *   attempts and re-page every 15 minutes.
 */
async function sendNewOrderCustomerEmail(
  ctx: OrderNotificationContext,
  opts?: { messageId?: string },
): Promise<boolean> {
  const { o, items, settings, storeCtx, productSlugs } = ctx
  const n = settings.notifications
  const isRequisites = o.paymentMethod === 'requisites' || noteLooksLikeRequisites(o.note)
  if (!o.customerEmail) return true
  if (!settings.emailSettings?.enabled) {
    if (isRequisites) {
      void reportError(
        'notify.customer-email-disabled',
        new Error('Email-сповіщення вимкнено — лист із реквізитами не відправлено'),
        { alertAdmin: true, context: { orderId: o.id } },
      )
    }
    return true
  }
  if (!(n.customerEmailEnabled || isRequisites)) return true
  const msg = buildOrderMessage('confirmation', o, items, storeCtx, productSlugs)
  try {
    const r = await sendMail({
      to: o.customerEmail,
      subject: msg.subject,
      text: msg.text,
      html: msg.html,
      messageId: opts?.messageId,
    })
    return r.sent
  } catch (e) {
    void reportError('notify.customer-email', e)
    return false
  }
}

async function sendNewOrderAdminEmail(
  ctx: OrderNotificationContext,
  opts?: { messageId?: string },
): Promise<boolean> {
  const { o, items, settings, siteUrl, productSlugs } = ctx
  const n = settings.notifications
  const adminTo = n.adminEmail || settings.emailSettings.smtpUser
  if (!n.adminEmailEnabled || !adminTo) return true
  const text = buildAdminOrderText(o, items, siteUrl)
  const html = buildAdminOrderHtml(o, items, siteUrl, productSlugs)
  try {
    const r = await sendMail({
      to: adminTo,
      subject: `Нове замовлення №${o.orderNumber} — ${money(o.total, o.currency, 'uk')}`,
      text,
      html,
      messageId: opts?.messageId,
    })
    return r.sent
  } catch (e) {
    void reportError('notify.admin-email', e, { context: { orderId: o.id } })
    return false
  }
}

async function sendNewOrderTelegram(ctx: OrderNotificationContext): Promise<boolean> {
  const { o, items, settings, siteUrl, productSlugs } = ctx
  const n = settings.notifications
  if (!n.telegramEnabled || !n.telegramBotToken || !n.telegramChatId) return true
  const html = buildAdminOrderTelegramHtml(o, items, siteUrl, productSlugs)
  const stored = items.find((i) => i.image)?.image
  // Telegram shows a clear background black: a photo of the shop goes on white.
  const photo = (await import('@/lib/shop/photo-source').then((m) => m.sharePhoto(stored)).catch(() => null)) ?? stored
  const photoUrl = photo
    ? photo.startsWith('http')
      ? photo
      : siteUrl
        ? `${siteUrl}${photo}`
        : null
    : null
  const { telegramBotToken: token, telegramChatId: chat } = n
  const { muted, fields } = await mainChatExtras(chat.trim(), o.id, o.status)
  if (muted) return true
  if (photoUrl && html.length <= 1024) {
    if (await sendTelegramPhoto(token, chat, photoUrl, html, fields)) return true
  }
  return sendTelegramMessage(token, chat, html, fields)
}

async function sendShippedOrderEmail(
  ctx: OrderNotificationContext,
  opts?: { messageId?: string },
): Promise<boolean> {
  const { o, items, settings, storeCtx, productSlugs } = ctx
  if (!o.customerEmail || !o.trackingNumber) return true
  // Master toggle (Settings → Email → "Email-сповіщення"): shipped emails
  // are customer order emails — none while it is off. The confirmation-only
  // customerEmailEnabled toggle does not apply here.
  if (!settings.emailSettings?.enabled) return true
  const msg = buildOrderMessage('shipped', o, items, storeCtx, productSlugs)
  try {
    const r = await sendMail({
      to: o.customerEmail,
      subject: msg.subject,
      text: msg.text,
      html: msg.html,
      messageId: opts?.messageId,
    })
    return r.sent
  } catch (e) {
    void reportError('notify.shipped-order', e)
    return false
  }
}

/**
 * Delivery-status email for a Nova Poshta status change (kind
 * 'delivery-status', sent by the outbox worker — see
 * lib/delivery/sync-tracking.ts for the enqueue site). The message is built
 * from the live order row, so a coalesced retry always carries the latest
 * status. Same gates as the enqueue site, re-applied at send time so a
 * toggle flipped between enqueue and retry is honored.
 */
async function sendDeliveryStatusEmail(
  ctx: OrderNotificationContext,
  opts?: { messageId?: string },
): Promise<boolean> {
  const { o, items, settings, storeCtx, productSlugs } = ctx
  if (!o.customerEmail) return true
  if (!settings.emailSettings?.enabled || !settings.notifications?.customerEmailEnabled) return true
  const msg = buildOrderMessage('status', o, items, storeCtx, productSlugs)
  try {
    const r = await sendMail({
      to: o.customerEmail,
      subject: msg.subject,
      text: msg.text,
      html: msg.html,
      messageId: opts?.messageId,
    })
    return r.sent
  } catch (e) {
    void reportError('notify.delivery-status', e)
    return false
  }
}

/**
 * Fire-and-forget notifications for a newly placed order: confirmation email
 * to the customer, alert email + Telegram message to the admin. Every channel
 * is best-effort — a notification failure must never break checkout. A failed
 * channel is queued in notification_outbox for the retry worker.
 *
 * Audit A9: the catch also enqueues — the context load is the only throw
 * source here (senders and enqueue never throw), so without this a transient
 * load failure would lose all three channels with nothing for the worker
 * to retry. enqueueNotification needs only the orderId, never throws, and
 * dedups on the pending-only unique index, so this is safe to do blindly.
 */
export function notifyNewOrder(orderId: number): Promise<void> {
  return keepAlive(sendNewOrderNotifications(orderId))
}

async function sendNewOrderNotifications(orderId: number): Promise<void> {
  try {
    const ctx = await loadOrderNotificationContext(orderId)
    if (!ctx) return
    const [customer, admin, telegram] = await Promise.all([
      sendNewOrderCustomerEmail(ctx),
      sendNewOrderAdminEmail(ctx),
      sendNewOrderTelegram(ctx),
      announceOrder(
        orderId,
        buildAdminOrderTelegramHtml(ctx.o, ctx.items, ctx.siteUrl, ctx.productSlugs),
        ctx.o.status,
        ctx.settings.notifications.telegramEnabled ? ctx.settings.notifications.telegramChatId.trim() : undefined,
      ),
    ])
    await Promise.allSettled([
      customer ? Promise.resolve() : enqueueNotification('new-order', 'customer-email', orderId),
      admin ? Promise.resolve() : enqueueNotification('new-order', 'admin-email', orderId),
      telegram ? Promise.resolve() : enqueueNotification('new-order', 'telegram', orderId),
    ])
  } catch (e) {
    await Promise.allSettled([
      enqueueNotification('new-order', 'customer-email', orderId),
      enqueueNotification('new-order', 'admin-email', orderId),
      enqueueNotification('new-order', 'telegram', orderId),
    ])
    void reportError('notify.new-order', e)
  }
}

/* pg snake_case rows -> camelCase shape expected by the message builders. */
function normalizeOrder(r: Record<string, unknown>): Order {
  return {
    ...r,
    orderNumber: r.order_number,
    customerName: r.customer_name,
    customerPhone: r.customer_phone,
    customerEmail: r.customer_email,
    deliveryMethod: r.delivery_method,
    deliveryCity: r.delivery_city,
    deliveryBranch: r.delivery_branch,
    deliveryAddress: r.delivery_address,
    deliveryCost: r.delivery_cost,
    deliveryFree: r.delivery_free,
    deliveryStatus: r.delivery_status,
    trackingNumber: r.tracking_number,
    paymentMethod: r.payment_method,
    paymentStatus: r.payment_status,
    itemsTotal: r.items_total,
    discountTotal: r.discount_total,
    promoCode: r.promo_code,
    createdAt: r.created_at,
  } as Order
}

function normalizeItem(r: Record<string, unknown>): OrderItem {
  return { ...r, variantLabel: r.variant_label, preorderDays: r.preorder_days, productId: r.product_id } as OrderItem
}

/** Email the customer when a TTN appears (admin entered it or NP sync). */
export function notifyShippedOrder(orderId: number): Promise<void> {
  return keepAlive(sendShippedNotification(orderId))
}

async function sendShippedNotification(orderId: number): Promise<void> {
  try {
    const ctx = await loadOrderNotificationContext(orderId)
    if (!ctx) return
    if (!(await sendShippedOrderEmail(ctx))) {
      await enqueueNotification('shipped', 'customer-email', orderId)
    }
  } catch (e) {
    // Audit A9: same as notifyNewOrder — the context load is the only throw
    // source, so enqueue the channel before reporting, or the retry worker
    // never sees it.
    await enqueueNotification('shipped', 'customer-email', orderId)
    void reportError('notify.shipped-order', e)
  }
}

async function sendOutboxRow(
  kind: NotificationKind,
  channel: NotificationChannel,
  orderId: number,
  outboxId?: number,
): Promise<boolean> {
  const ctx = await loadOrderNotificationContext(orderId)
  if (!ctx) return true // the order is gone — nothing left to send
  // Audit A14: a stable Message-ID per outbox row — a crash between SMTP
  // accept and the 'sent' mark re-sends with the same ID, so Gmail
  // collapses the retry into one message instead of showing a duplicate.
  // Direct (non-outbox) sends pass no id and keep the random Message-ID.
  const messageId = outboxId !== undefined ? `outbox-${outboxId}` : undefined
  if (kind === 'shipped') return sendShippedOrderEmail(ctx, { messageId })
  if (kind === 'delivery-status') return sendDeliveryStatusEmail(ctx, { messageId })
  if (channel === 'customer-email') return sendNewOrderCustomerEmail(ctx, { messageId })
  if (channel === 'admin-email') return sendNewOrderAdminEmail(ctx, { messageId })
  return sendNewOrderTelegram(ctx)
}

/**
 * Reaper for claims stuck in 'sending': a worker that dies between the
 * atomic claim and the final status UPDATE (deploy restart, OOM, the
 * notification-retry route's 60s maxDuration killing a slow run) leaves the
 * row 'sending' forever — nothing else ever reads it, so that channel's
 * notification would be lost permanently.
 *
 * Threshold (STALE_OUTBOX_CLAIM_MINUTES = 10): a legitimate claim lasts at
 * most the route's 60s maxDuration — a single send is seconds (Telegram
 * aborts at 10–15s, SMTP at a few seconds) — so 10 minutes is 10x any live
 * claim, while still sitting inside the 15-minute retry cadence, so a stuck
 * row is recovered on the next run with at most ~10 minutes of delay.
 * Attempts are preserved: the send may never have happened, so penalizing
 * the row would be wrong.
 *
 * A second enqueue for the same (kind, channel, order_id) can land while a row
 * is 'sending' (the unique index only sees 'pending' rows). The newer twin then
 * carries the retry and the older row is closed: two pending rows would break
 * the index, and reclaiming it later would send the message twice.
 */
async function reapStaleOutboxClaims(): Promise<void> {
  try {
    const reaped = await pool.query<{ id: number }>(
      `UPDATE notification_outbox o
          SET status = CASE WHEN twin THEN 'dead' ELSE 'pending' END,
              last_error = CASE WHEN twin THEN 'superseded' ELSE last_error END, updated_at = NOW()
         FROM (
           SELECT s.id, EXISTS (
             SELECT 1 FROM notification_outbox d
              WHERE d.kind = s.kind AND d.channel = s.channel AND d.order_id = s.order_id
                AND (d.status = 'pending' OR (d.status = 'sending' AND d.id > s.id))
           ) AS twin
             FROM notification_outbox s
            WHERE s.status = 'sending' AND s.updated_at < NOW() - ($1 || ' minutes')::interval
         ) stale
        WHERE o.id = stale.id AND o.status = 'sending'
        RETURNING o.id`,
      [String(STALE_OUTBOX_CLAIM_MINUTES)],
    )
    if ((reaped.rowCount ?? 0) > 0) {
      void reportError('notify.outbox-reaped', new Error('Stale notification_outbox claims reclaimed'), {
        context: { reason: `${reaped.rowCount} stale sending claim(s) reset to pending` },
      })
    }
  } catch (e) {
    // The reaper must never break the retry run: a stuck row is recovered
    // on the next run, but a failed worker retries nothing at all.
    void reportError('notify.outbox-reaper', e)
  }
}

/**
 * Retry worker for notification_outbox (cron job 'notification-retry').
 * Reclaims stale 'sending' claims first, then claims due rows atomically
 * so two workers never send the same row twice, re-sends the single failed
 * channel, and backs off exponentially (2/4/8/16 min, then dead after
 * 5 attempts).
 */
export async function processNotificationOutbox(
  limit = 25,
): Promise<{ processed: number; sent: number; failed: number }> {
  await reapStaleOutboxClaims()
  const { rows } = await pool.query<{
    id: number
    kind: string
    channel: string
    order_id: number
    attempts: number
  }>(
    `SELECT id, kind, channel, order_id, attempts FROM notification_outbox
      WHERE status = 'pending' AND next_attempt_at <= NOW()
      ORDER BY next_attempt_at ASC LIMIT $1`,
    [limit],
  )
  let sent = 0
  let failed = 0
  for (const row of rows) {
    const claimed = await pool.query(
      `UPDATE notification_outbox SET status = 'sending', updated_at = NOW()
        WHERE id = $1 AND status = 'pending' RETURNING id`,
      [row.id],
    )
    if (!claimed.rowCount) continue
    let ok = false
    try {
      ok = await sendOutboxRow(
        row.kind as NotificationKind,
        row.channel as NotificationChannel,
        row.order_id,
        row.id,
      )
    } catch (e) {
      void reportError('notify.outbox-send', e, { context: { orderId: row.order_id } })
    }
    if (ok) {
      await pool.query(`UPDATE notification_outbox SET status = 'sent', updated_at = NOW() WHERE id = $1`, [row.id])
      sent++
    } else {
      failed++
      const attempts = row.attempts + 1
      if (attempts >= MAX_OUTBOX_ATTEMPTS) {
        await pool.query(
          `UPDATE notification_outbox SET status = 'dead', attempts = $2, last_error = 'max attempts reached', updated_at = NOW() WHERE id = $1`,
          [row.id, attempts],
        )
        // Nobody retries it from here on: the admin has to know.
        void reportError(
          'notify.outbox-dead',
          new Error(`${row.kind} via ${row.channel} was not delivered after ${attempts} attempts`),
          { context: { orderId: row.order_id }, alertAdmin: true },
        )
      } else {
        const delayMin = nextAttemptDelayMs(attempts) / 60_000
        await pool.query(
          // A twin queued while this one was being sent carries the retry.
          `UPDATE notification_outbox o SET attempts = $2, next_attempt_at = NOW() + ($3 || ' minutes')::interval, updated_at = NOW(),
                  status = CASE WHEN EXISTS (
                    SELECT 1 FROM notification_outbox d
                     WHERE d.kind = o.kind AND d.channel = o.channel AND d.order_id = o.order_id AND d.status = 'pending'
                  ) THEN 'dead' ELSE 'pending' END
            WHERE id = $1`,
          [row.id, attempts, String(delayMin)],
        )
      }
    }
  }
  return { processed: rows.length, sent, failed }
}
