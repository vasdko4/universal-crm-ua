import { normalizeUaPhone } from '@/lib/shop/phone'

const isUrl = (v: string) => /^https?:\/\//i.test(v)

/** Digits with the country code: messengers do not open the local form (067…). */
function internationalDigits(v: string): string {
  return (normalizeUaPhone(v) ?? v).replace(/\D/g, '')
}

export function whatsappHref(raw: string): string {
  const v = raw.trim()
  if (isUrl(v)) return v
  if (/^(?:wa\.me|(?:www\.|api\.)?whatsapp\.com)\//i.test(v)) return `https://${v}`
  return `https://wa.me/${internationalDigits(v)}`
}

export function viberHref(raw: string): string {
  const v = raw.trim()
  if (isUrl(v) || /^viber:\/\//i.test(v)) return v
  // A bare "+" in a query string is read as a space.
  return `viber://chat?number=%2B${internationalDigits(v)}`
}

export function telegramHref(raw: string): string {
  const v = raw.trim()
  if (isUrl(v)) return v
  if (/^(?:t|telegram)\.me\//i.test(v)) return `https://${v}`
  if (/^\+?[\d\s()-]+$/.test(v)) return `https://t.me/+${internationalDigits(v)}`
  return `https://t.me/${v.replace(/\W/g, '')}`
}
