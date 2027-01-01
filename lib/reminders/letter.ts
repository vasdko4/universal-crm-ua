import { currentLetterLook } from '@/lib/design/current-letter'
import { letterFooter, PLAIN_LETTER, type LetterLook } from '@/lib/design/letter-look'
import { sendMail } from '@/lib/mailer'
import { getPublicSiteUrl } from '@/lib/seo'
import { storefrontMediaUrl } from '@/lib/shop/own-image-url'
import { getStoreSettingsInternal } from '@/lib/store-settings'
import { unsubscribePath } from './optout'

export type LetterLocale = 'uk' | 'ru'

export type LetterRow = {
  name: string
  image: string | null
  /** Grey line under the name. */
  note?: string
  /** Bold text on the right: the sum or the price. */
  amount?: string
  url?: string
}

export type Letter = {
  locale: LetterLocale
  subject: string
  title: string
  intro: string
  rows: LetterRow[]
  total?: { label: string; value: string }
  /** Path inside the shop. */
  button?: { label: string; path: string }
  footnote?: string
}

export type LetterShop = { name: string; logoUrl: string | null; phone: string | null; siteUrl: string; look?: LetterLook }

export async function letterShop(): Promise<LetterShop & { defaultLocale: LetterLocale }> {
  const settings = await getStoreSettingsInternal()
  return {
    name: settings.storeName,
    logoUrl: settings.logoUrl,
    phone: settings.contact?.phones?.find(Boolean) ?? null,
    siteUrl: await getPublicSiteUrl(),
    look: await currentLetterLook(),
    defaultLocale: settings.defaultLocale === 'ru' ? 'ru' : 'uk',
  }
}

export const letterMoney = (value: number, locale: LetterLocale) =>
  `${value.toLocaleString(locale === 'ru' ? 'ru-RU' : 'uk-UA').replace(/[\u00a0\u202f]/g, ' ')} ₴`

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** Names may come from a shopper's own cart: everything is escaped here. */
export function renderLetter(letter: Letter, shop: LetterShop, unsubscribe: string | null): { text: string; html: string } {
  const ru = letter.locale === 'ru'
  const regards = ru ? 'С уважением' : 'З повагою'
  const stopLabel = ru ? 'Не получать такие письма' : 'Не отримувати такі листи'
  const at = (path: string) => (shop.siteUrl ? `${shop.siteUrl}${path}` : '')
  const image = (src: string | null) =>
    !src ? '' : /^https?:\/\//.test(src) || shop.siteUrl ? storefrontMediaUrl(shop.siteUrl, src) : ''
  const buttonUrl = letter.button ? at(letter.button.path) : ''
  const stopUrl = unsubscribe ? at(unsubscribe) : ''

  const text = [
    letter.title,
    letter.intro,
    letter.rows
      .map((r) => [`• ${r.name}`, r.note, r.amount].filter(Boolean).join(' — ') + (r.url ? `\n  ${r.url}` : ''))
      .join('\n'),
    letter.total ? `${letter.total.label}: ${letter.total.value}` : '',
    letter.footnote ?? '',
    buttonUrl ? `${letter.button!.label}: ${buttonUrl}` : '',
    `${regards}, ${shop.name}`,
    stopUrl ? `${stopLabel}: ${stopUrl}` : '',
  ]
    .filter(Boolean)
    .join('\n\n')

  const look = shop.look ?? PLAIN_LETTER
  const footer = letterFooter(look, letter.locale)
  const logo = image(look.logo ?? shop.logoUrl)
  const brand = logo
    ? `<img src="${esc(logo)}" height="36" alt="${esc(shop.name)}" style="display:block;max-height:36px;width:auto" />`
    : `<span style="font-size:20px;font-weight:700;color:${look.headText}">${esc(shop.name)}</span>`
  const rows = letter.rows
    .map((r) => {
      const src = image(r.image)
      const thumb = src
        ? `<img src="${esc(src)}" width="64" height="64" alt="" style="display:block;width:64px;height:64px;object-fit:contain;border-radius:8px;background:#f4f4f2" />`
        : `<div style="width:64px;height:64px;border-radius:8px;background:#f4f4f2"></div>`
      const name = r.url
        ? `<a href="${esc(r.url)}" style="color:#1a1a1a;font-weight:600;text-decoration:none">${esc(r.name)}</a>`
        : `<span style="font-weight:600">${esc(r.name)}</span>`
      return `<tr>
        <td style="padding:12px 0;border-bottom:1px solid #ececea;width:76px;vertical-align:top">${thumb}</td>
        <td style="padding:12px;border-bottom:1px solid #ececea;vertical-align:top">${name}${r.note ? `<div style="font-size:13px;color:#6b6b68;margin-top:4px">${esc(r.note)}</div>` : ''}</td>
        <td style="padding:12px 0;border-bottom:1px solid #ececea;text-align:right;vertical-align:top;white-space:nowrap;font-weight:600">${esc(r.amount ?? '')}</td>
      </tr>`
    })
    .join('')
  const html = `<!DOCTYPE html>
<html lang="${letter.locale}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(letter.subject)}</title></head>
<body style="margin:0;padding:0;background:#f4f4f2">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f2;padding:24px 12px">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:14px;overflow:hidden;font-family:Arial,Helvetica,sans-serif;color:#1a1a1a">
  <tr><td style="padding:24px 28px;background:${look.head};border-bottom:1px solid #ececea">${shop.siteUrl ? `<a href="${esc(shop.siteUrl)}" style="text-decoration:none">${brand}</a>` : brand}</td></tr>
  <tr><td style="padding:28px 28px 8px">
    <h1 style="margin:0 0 8px;font-size:22px;line-height:1.3">${esc(letter.title)}</h1>
    <p style="margin:0;font-size:15px;line-height:1.6;color:#4a4a47">${esc(letter.intro)}</p>
  </td></tr>
  <tr><td style="padding:8px 28px 4px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;font-size:14px">${rows}</table></td></tr>
  <tr><td style="padding:12px 28px 24px">
    ${letter.total ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:17px;font-weight:700"><tr><td>${esc(letter.total.label)}</td><td style="text-align:right">${esc(letter.total.value)}</td></tr></table>` : ''}
    ${buttonUrl ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:20px"><tr><td style="border-radius:8px;background:${look.button}"><a href="${esc(buttonUrl)}" style="display:inline-block;padding:12px 28px;font-size:15px;font-weight:700;color:${look.buttonText};text-decoration:none">${esc(letter.button!.label)}</a></td></tr></table>` : ''}
    ${letter.footnote ? `<p style="margin:16px 0 0;font-size:13px;color:#6b6b68">${esc(letter.footnote)}</p>` : ''}
  </td></tr>
  <tr><td style="padding:20px 28px;background:#fafaf8;border-top:1px solid #ececea;font-size:13px;color:#6b6b68">
    ${esc(regards)}, <strong style="color:#1a1a1a">${esc(shop.name)}</strong>${shop.phone ? `<br>Телефон: <a href="tel:${esc(shop.phone.replace(/[^+\d]/g, ''))}" style="color:#6b6b68">${esc(shop.phone)}</a>` : ''}
    ${footer ? `<div style="margin-top:8px;white-space:pre-line">${esc(footer)}</div>` : ''}
    ${stopUrl ? `<br><a href="${esc(stopUrl)}" style="color:#6b6b68">${esc(stopLabel)}</a>` : ''}
  </td></tr>
</table>
</td></tr>
</table>
</body>
</html>`
  return { text, html }
}

/**
 * `refused`: this address will never take the letter, do not try it again.
 * `down`: the mail server does not work at all, keep the letter for later.
 * `off`: no mail server is set up.
 */
export type Delivery = 'sent' | 'refused' | 'down' | 'off'

export async function deliver(to: string, letter: Letter, shop: LetterShop): Promise<Delivery> {
  const unsubscribe = unsubscribePath(to)
  try {
    const res = await sendMail({
      to,
      subject: `${letter.subject} — ${shop.name}`,
      ...renderLetter(letter, shop, unsubscribe),
      unsubscribeUrl: shop.siteUrl ? `${shop.siteUrl}${unsubscribe}` : undefined,
    })
    return res.sent ? 'sent' : 'off'
  } catch (e) {
    const { code, responseCode } = e as { code?: string; responseCode?: number }
    console.error('[reminders] letter failed:', (e as Error).message)
    return code === 'EENVELOPE' && (!responseCode || responseCode >= 500) ? 'refused' : 'down'
  }
}

/** Ends the run: the next letters would fail the same way. The cron tab shows the message. */
export class MailDownError extends Error {
  constructor() {
    super('Поштовий сервер не прийняв лист, решту надішлемо пізніше')
  }
}
