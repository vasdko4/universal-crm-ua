import { orderLineDetails } from '@/lib/shop/preorder'
import { letterFooter, PLAIN_LETTER, type LetterLook } from '@/lib/design/letter-look'
import type { Order, OrderItem } from '@/lib/db/schema'
import { buildAllowedImageUrl } from '@/lib/api/safe-image-url'
import { carrierTrackingUrl } from '@/lib/delivery/ttn'
import { getDeliveryMethodLabel, getOrderStatusLabel } from '@/lib/order-status'
import { noteLooksLikeRequisites, requisitesBody } from '@/lib/payments/public-requisites'

function money(v: string | number, currency = 'UAH', locale: string = 'uk') {
  const n = typeof v === 'string' ? Number.parseFloat(v) : v
  const tag = locale === 'ru' || locale === 'ru-RU' ? 'ru-RU' : 'uk-UA'
  const symbol = currency === 'UAH' ? '₴' : currency
  return `${n.toLocaleString(tag).replace(/\u00a0/g, ' ')} ${symbol}`
}

function esc(s: string) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

/**
 * URL sanitizer for href/src attributes in email HTML. Only http(s) and
 * same-origin relative URLs pass through — anything else (javascript:,
 * data:, …) becomes an empty string so a hostile value can't break out
 * of the attribute.
 */
function safeUrl(raw: string, siteUrl?: string): string {
  const v = raw.trim()
  if (/^https?:\/\//i.test(v)) return v
  if (v.startsWith('/') && siteUrl) return `${siteUrl.replace(/\/$/, '')}${v}`
  if (v.startsWith('/')) return v
  return ''
}

export type OrderMessageKind = 'confirmation' | 'shipped' | 'status' | 'instruction'

export const ORDER_MESSAGE_KINDS = ['confirmation', 'shipped', 'status', 'instruction'] as const

/** Runtime allowlist: kind arrives unchecked from the admin message route — reject anything else with 400 there, never render a mystery kind. */
export function isValidOrderMessageKind(value: unknown): value is OrderMessageKind {
  return (
    typeof value === 'string' && (ORDER_MESSAGE_KINDS as readonly string[]).includes(value)
  )
}

export const ORDER_MESSAGE_CHANNELS = ['email', 'viber', 'telegram', 'whatsapp', 'sms'] as const

export type OrderMessageChannel = (typeof ORDER_MESSAGE_CHANNELS)[number]

/** Runtime allowlist for the channel: an unknown channel used to fall through to `links[channel] ?? null` and still log the send as prepared. */
export function isValidOrderMessageChannel(value: unknown): value is OrderMessageChannel {
  return (
    typeof value === 'string' && (ORDER_MESSAGE_CHANNELS as readonly string[]).includes(value)
  )
}

// Store branding/context injected into every email so the template looks like
// a real storefront newsletter instead of a bare-bones transactional stub.
export type StoreEmailContext = {
  storeName?: string
  siteUrl?: string
  logoUrl?: string | null
  phone?: string | null
  supportEmail?: string | null
  locale?: 'uk' | 'ru'
  /** Colours from the constructor of the shop. */
  look?: LetterLook
}

export function buildOrderMessage(
  kind: OrderMessageKind,
  order: Order,
  items: OrderItem[],
  store: StoreEmailContext = {},
  // productId → human-readable slug, so email links use the same pretty
  // `/product/<slug>` URL as everywhere else instead of a bare id. Callers
  // build this with getProductSlugMap() before invoking buildOrderMessage; a
  // deleted product is not in the map and gets no link.
  productSlugs: Record<number, string> = {},
): { subject: string; text: string; html: string } {
  if (!isValidOrderMessageKind(kind)) {
    throw new Error(`Unknown order message kind: ${String(kind)}`)
  }
  const storeName = store.storeName || 'Наш магазин'
  const look = store.look ?? PLAIN_LETTER
  const logoUrl = look.logo ?? store.logoUrl
  const siteUrl = (store.siteUrl || '').replace(/\/$/, '')
  const loc: 'uk' | 'ru' = store.locale === 'ru' ? 'ru' : 'uk'
  const L = loc === 'ru'
    ? {
        headingConfirm: `Заказ №${order.orderNumber} оформлен`,
        headingShipped: `Заказ №${order.orderNumber} отправлен`,
        headingInstruction: `Инструкция по заказу №${order.orderNumber}`,
        headingStatus: `Обновление по заказу №${order.orderNumber}`,
        introConfirm: 'Спасибо за ваш заказ! Мы уже приступили к его обработке.',
        introShipped: 'Хорошие новости — ваш заказ передан в службу доставки.',
        introStatus: 'У вашего заказа изменился статус.',
        hello: 'Здравствуйте',
        client: 'уважаемый клиент',
        nova: 'Нова Пошта',
        ukr: 'Укрпошта',
        carrier: 'служба доставки',
        ttnLabel: 'Номер накладной (ТТН)',
        track: 'Отследить посылку',
        delivery: 'Доставка',
        items: 'Состав заказа',
        itemsSum: 'Сумма товаров',
        discount: 'Скидка',
        deliveryCost: 'Доставка',
        carrierTariff: 'по тарифам перевозчика',
        freeDelivery: 'бесплатно',
        total: 'Итого',
        status: 'Статус',
        statusOrder: 'Статус заказа',
        qty: 'шт.',
        follow: 'Отследить заказ и историю покупок',
        regards: 'С уважением',
        team: 'команда',
        phone: 'Телефон',
        footer: `Вы получили это письмо, потому что оформили заказ в магазине ${store.storeName || 'Наш магазин'}.`,
        footerHtml: `Вы получили это письмо, потому что оформили заказ №${order.orderNumber} в магазине`,
        service: 'Это сервисное уведомление о вашем заказе.',
        myOrders: 'Мои заказы',
        requisitesTitle: 'Реквизиты для оплаты',
        requisitesHint: 'Переведите точную сумму. В назначении платежа укажите номер заказа.',
        ttnBox: 'номер накладной',
      }
    : {
        headingConfirm: `Замовлення №${order.orderNumber} оформлено`,
        headingShipped: `Замовлення №${order.orderNumber} відправлено`,
        headingInstruction: `Інструкція щодо замовлення №${order.orderNumber}`,
        headingStatus: `Оновлення щодо замовлення №${order.orderNumber}`,
        introConfirm: 'Дякуємо за замовлення! Ми вже взяли його в роботу.',
        introShipped: 'Гарні новини — замовлення передано службі доставки.',
        introStatus: 'У вашого замовлення змінився статус.',
        hello: 'Вітаємо',
        client: 'шановний клієнте',
        nova: 'Нова Пошта',
        ukr: 'Укрпошта',
        carrier: 'служба доставки',
        ttnLabel: 'Номер накладної (ТТН)',
        track: 'Відстежити посилку',
        delivery: 'Доставка',
        items: 'Склад замовлення',
        itemsSum: 'Сума товарів',
        discount: 'Знижка',
        deliveryCost: 'Доставка',
        carrierTariff: 'за тарифами перевізника',
        freeDelivery: 'безкоштовно',
        total: 'Разом',
        status: 'Статус',
        statusOrder: 'Статус замовлення',
        qty: 'шт.',
        follow: 'Відстежити замовлення та історію покупок',
        regards: 'З повагою',
        team: 'команда',
        phone: 'Телефон',
        footer: `Ви отримали цього листа, бо оформили замовлення в магазині ${store.storeName || 'Наш магазин'}.`,
        footerHtml: `Ви отримали цього листа, бо оформили замовлення №${order.orderNumber} у магазині`,
        service: 'Це службове повідомлення про ваше замовлення.',
        myOrders: 'Мої замовлення',
        requisitesTitle: 'Реквізити для оплати',
        requisitesHint: 'Перекажіть точну суму. У призначенні платежу вкажіть номер замовлення.',
        ttnBox: 'номер накладної',
      }

  const heading =
    kind === 'confirmation'
      ? L.headingConfirm
      : kind === 'shipped'
        ? L.headingShipped
        : kind === 'instruction'
          ? L.headingInstruction
          : L.headingStatus

  const intro =
    kind === 'confirmation' ? L.introConfirm : kind === 'shipped' ? L.introShipped : L.introStatus

  const CARRIERS: Record<string, { label: string }> = {
    nova_poshta: { label: L.nova },
    np_courier: { label: getDeliveryMethodLabel('np_courier', loc) ?? '' },
    ukrposhta: { label: L.ukr },
    courier: { label: getDeliveryMethodLabel('courier', loc) ?? '' },
    pickup: { label: getDeliveryMethodLabel('pickup', loc) ?? '' },
  }
  const carrier = order.deliveryMethod ? CARRIERS[order.deliveryMethod] : undefined
  const trackingUrl =
    (order.trackingNumber && carrierTrackingUrl(order.deliveryMethod ?? null, order.trackingNumber)) || ''

  const trackingLine = order.trackingNumber
    ? `${L.carrier.charAt(0).toUpperCase()}${L.carrier.slice(1)}: ${carrier?.label ?? L.carrier}\n${L.ttnLabel}: ${order.trackingNumber}${order.deliveryStatus ? ` — ${order.deliveryStatus}` : ''}${trackingUrl ? `\n${L.track}: ${trackingUrl}` : ''}`
    : ''

  const deliveryLine =
    order.deliveryCity || order.deliveryBranch || order.deliveryAddress || carrier
      ? `${L.delivery}: ${[carrier?.label, order.deliveryCity, order.deliveryBranch, order.deliveryAddress].filter(Boolean).join(', ')}`
      : ''

  // Bank-requisite orders keep the payment details at the start of the note
  // (prefixed with "Реквізити/Реквизиты для оплаты:") — surface only that
  // block in the email, never the shopper comment or oversold warnings.
  const requisitesText =
    kind === 'confirmation' && noteLooksLikeRequisites(order.note) ? requisitesBody(order.note) : ''

  /* ---------------------------------- text ---------------------------------- */

  const itemLines = items
    .map(
      (i) =>
        `• ${i.name}${orderLineDetails(i, loc) ? ` (${orderLineDetails(i, loc)})` : ''} — ${i.quantity} ${L.qty} × ${money(i.price, order.currency, loc)}`,
    )
    .join('\n')

  const discount = Number(order.discountTotal) > 0 ? `−${money(order.discountTotal, order.currency, loc)}` : ''

  const unpricedDelivery = order.deliveryFree ? L.freeDelivery : L.carrierTariff
  const deliveryPrice =
    Number(order.deliveryCost) > 0 ? money(order.deliveryCost, order.currency, loc) : unpricedDelivery

  const statusLabel = getOrderStatusLabel(order.status, loc)

  const text = `${L.hello}, ${order.customerName ?? L.client}!

${heading}. ${intro}

${L.items}:
${itemLines}

${L.itemsSum}: ${money(order.itemsTotal, order.currency, loc)}${discount ? `\n${L.discount}: ${discount}` : ''}
${L.deliveryCost}: ${deliveryPrice}
${L.total}: ${money(order.total, order.currency, loc)}
${L.status}: ${statusLabel}${deliveryLine ? `\n${deliveryLine}` : ''}${trackingLine ? `\n${trackingLine}` : ''}${requisitesText ? `\n\n${requisitesText}` : ''}

${siteUrl ? `${L.follow}: ${siteUrl}/account/orders\n` : ''}
${L.regards},
${L.team} ${storeName}${store.phone ? `\n${L.phone}: ${store.phone}` : ''}${store.supportEmail ? `\nEmail: ${store.supportEmail}` : ''}

${L.footer}`

  /* ---------------------------------- html ---------------------------------- */

  // Blob-hosted and same-site images are served directly (email clients load
  // them fine). Only third-party hosts (e.g. images.prom.ua) that reject
  // email-client image proxies go through our /api/email-image proxy.
  const emailImg = (src: string): string => {
    if (!src) return src
    const abs = src.startsWith('http') ? src : siteUrl ? `${siteUrl}${src}` : ''
    if (!abs || !siteUrl) return abs
    if (/\.blob\.vercel-storage\.com\//.test(abs) || abs.startsWith(siteUrl)) return abs
    // The proxy refuses other hosts; a photo in the shop's own bucket needs none.
    if (!buildAllowedImageUrl(abs)) return abs
    return `${siteUrl}/api/email-image?src=${encodeURIComponent(abs)}`
  }

  const rowsHtml = items
    .map((i) => {
      const img = i.image
        ? `<img src="${esc(emailImg(i.image))}" width="64" height="64" alt="" style="display:block;width:64px;height:64px;object-fit:contain;border-radius:8px;background:#f4f4f2" />`
        : `<div style="width:64px;height:64px;border-radius:8px;background:#f4f4f2"></div>`
      const productUrl =
        siteUrl && i.productId && productSlugs[i.productId] ? `${siteUrl}/product/${productSlugs[i.productId]}` : ''
      // Shorten long product names for email readability (max ~60 chars)
      const shortName = i.name.length > 60 ? i.name.slice(0, 57) + '…' : i.name
      const nameHtml = productUrl
        ? `<a href="${safeUrl(productUrl, siteUrl)}" style="color:#1a1a1a;text-decoration:none;font-weight:600">${esc(shortName)}</a>`
        : `<span style="font-weight:600">${esc(shortName)}</span>`
      return `<tr>
        <td style="padding:12px 0;border-bottom:1px solid #ececea;width:76px;vertical-align:top">${img}</td>
        <td style="padding:12px 12px;border-bottom:1px solid #ececea;vertical-align:top">
          ${nameHtml}
          ${orderLineDetails(i, loc) ? `<div style="font-size:13px;color:#6b6b68;margin-top:2px">${esc(orderLineDetails(i, loc))}</div>` : ''}
          <div style="font-size:13px;color:#6b6b68;margin-top:4px">${i.quantity} ${L.qty} × ${money(i.price, order.currency, loc)}</div>
        </td>
        <td style="padding:12px 0;border-bottom:1px solid #ececea;text-align:right;vertical-align:top;white-space:nowrap;font-weight:600">${money(i.total ?? Number(i.price) * i.quantity, order.currency, loc)}</td>
      </tr>`
    })
    .join('')

  const footer = letterFooter(look, loc)
  const logoHtml = logoUrl
    ? `<img src="${esc(safeUrl(logoUrl, store.siteUrl))}" height="36" alt="${esc(storeName)}" style="display:block;max-height:36px;width:auto" />`
    : `<span style="font-size:20px;font-weight:700;color:${look.headText};letter-spacing:-0.02em">${esc(storeName)}</span>`

  const trackingHtml = order.trackingNumber
    ? `<div style="margin-top:16px;padding:20px;background:#f0f7f1;border:2px solid #4a8a55;border-radius:12px;text-align:center">
        <div style="font-size:14px;color:#3d6b45;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;margin-bottom:6px">${esc(carrier?.label ?? L.carrier)} — ${esc(L.ttnBox)}</div>
        <div style="font-size:26px;font-weight:800;color:#1a1a1a;letter-spacing:0.06em;font-family:'Courier New',monospace">${esc(order.trackingNumber)}</div>
        ${order.deliveryStatus ? `<div style="font-size:14px;color:#3d6b45;margin-top:6px;font-weight:600">${esc(order.deliveryStatus)}</div>` : ''}
        ${trackingUrl ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:14px auto 0"><tr><td style="border-radius:8px;background:#4a8a55"><a href="${safeUrl(trackingUrl)}" style="display:inline-block;padding:12px 28px;font-size:15px;font-weight:700;color:#ffffff;text-decoration:none">${esc(L.track)}</a></td></tr></table>` : ''}
      </div>`
    : ''

  const requisitesHtml = requisitesText
    ? `<div style="margin-top:16px;padding:18px 20px;background:#ecf8f5;border:2px solid #2f7a6d;border-radius:12px">
        <div style="font-size:12px;color:#1f5e54;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;margin-bottom:8px">${esc(L.requisitesTitle)}</div>
        <div style="font-size:16px;color:#10231f;white-space:pre-line;line-height:1.7;font-family:'Courier New',monospace;font-weight:700">${esc(requisitesText)}</div>
        <div style="margin-top:10px;font-size:13px;color:#1f5e54">${esc(L.requisitesHint)}</div>
      </div>`
    : ''

  const html = `<!DOCTYPE html>
<html lang="${loc}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(heading)}</title></head>
<body style="margin:0;padding:0;background:#f4f4f2">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all">${esc(intro)} ${esc(storeName)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f2;padding:24px 12px">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:14px;overflow:hidden;font-family:Arial,Helvetica,sans-serif;color:#1a1a1a">
  <tr><td style="padding:24px 28px;background:${look.head};border-bottom:1px solid #ececea">
    ${siteUrl ? `<a href="${esc(siteUrl)}" style="text-decoration:none">${logoHtml}</a>` : logoHtml}
  </td></tr>
  <tr><td style="padding:28px 28px 8px">
    <h1 style="margin:0 0 8px;font-size:22px;line-height:1.3;color:#1a1a1a">${esc(heading)}</h1>
    <p style="margin:0;font-size:15px;line-height:1.6;color:#4a4a47">${esc(L.hello)}, ${esc(order.customerName ?? L.client)}! ${esc(intro)}</p>
    ${trackingHtml}
    ${requisitesHtml}
  </td></tr>
  <tr><td style="padding:20px 28px 4px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;font-size:14px">
      ${rowsHtml}
    </table>
  </td></tr>
  <tr><td style="padding:12px 28px 24px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:14px;color:#4a4a47">
      <tr><td style="padding:4px 0">${esc(L.itemsSum)}</td><td style="padding:4px 0;text-align:right">${money(order.itemsTotal, order.currency, loc)}</td></tr>
      ${discount ? `<tr><td style="padding:4px 0">${esc(L.discount)}</td><td style="padding:4px 0;text-align:right">${discount}</td></tr>` : ''}
      <tr><td style="padding:4px 0">${esc(L.deliveryCost)}</td><td style="padding:4px 0;text-align:right">${deliveryPrice}</td></tr>
      <tr><td style="padding:10px 0 0;font-size:17px;font-weight:700;color:#1a1a1a;border-top:1px solid #ececea">${esc(L.total)}</td><td style="padding:10px 0 0;text-align:right;font-size:17px;font-weight:700;color:#1a1a1a;border-top:1px solid #ececea">${money(order.total, order.currency, loc)}</td></tr>
    </table>
    <div style="margin-top:14px;font-size:13px;color:#6b6b68">
      ${esc(L.statusOrder)}: <strong style="color:#1a1a1a">${esc(statusLabel)}</strong>
      ${deliveryLine ? `<br/>${esc(deliveryLine)}` : ''}
    </div>
    ${siteUrl ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:20px"><tr><td style="border-radius:8px;background:${look.button}"><a href="${esc(siteUrl)}/account/orders" style="display:inline-block;padding:12px 24px;font-size:14px;font-weight:600;color:${look.buttonText};text-decoration:none">${esc(L.myOrders)}</a></td></tr></table>` : ''}
  </td></tr>
  <tr><td style="padding:20px 28px;background:#fafaf8;border-top:1px solid #ececea">
    <p style="margin:0 0 4px;font-size:13px;color:#6b6b68">${esc(L.regards)}, ${esc(L.team)} <strong style="color:#1a1a1a">${esc(storeName)}</strong></p>
    ${store.phone ? `<p style="margin:0 0 2px;font-size:13px;color:#6b6b68">${esc(L.phone)}: <a href="tel:${store.phone.replace(/[^+\d]/g, '')}" style="color:#6b6b68">${esc(store.phone)}</a></p>` : ''}
    ${store.supportEmail ? `<p style="margin:0 0 2px;font-size:13px;color:#6b6b68">Email: <a href="mailto:${esc(store.supportEmail)}" style="color:#6b6b68">${esc(store.supportEmail)}</a></p>` : ''}
    ${siteUrl ? `<p style="margin:0 0 8px;font-size:13px;color:#6b6b68"><a href="${esc(siteUrl)}" style="color:#6b6b68">${esc(siteUrl.replace(/^https?:\/\//, ''))}</a></p>` : ''}
    ${footer ? `<p style="margin:8px 0 0;font-size:13px;color:#6b6b68;white-space:pre-line">${esc(footer)}</p>` : ''}
    <p style="margin:8px 0 0;font-size:12px;color:#9a9a97">${esc(L.footerHtml)} ${esc(storeName)}. ${esc(L.service)}</p>
  </td></tr>
</table>
</td></tr>
</table>
</body>
</html>`

  return { subject: `${heading} — ${storeName}`, text, html }
}
