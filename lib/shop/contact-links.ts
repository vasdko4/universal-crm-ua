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

type SocialKey = 'instagram' | 'telegram' | 'viber' | 'tiktok'

function profileHref(raw: string, host: string, prefix: string): string {
  const v = raw.trim()
  if (isUrl(v)) return v
  if (v.toLowerCase().replace(/^(?:www|m)\./, '').startsWith(`${host}/`)) return `https://${v}`
  const name = v.replace(/^@/, '').replace(/[^\w.]/g, '')
  return name ? `https://www.${host}/${prefix}${name}` : ''
}

const SOCIAL_HREF: Record<SocialKey, (raw: string) => string> = {
  instagram: (v) => profileHref(v, 'instagram.com', ''),
  telegram: telegramHref,
  viber: viberHref,
  tiktok: (v) => profileHref(v, 'tiktok.com', '@'),
}

/** Working links of the social networks that are switched on and filled in. */
export function socialHrefs(
  social: Partial<Record<SocialKey, { url: string; enabled: boolean }>> | undefined,
): Partial<Record<SocialKey, string>> {
  const out: Partial<Record<SocialKey, string>> = {}
  for (const key of Object.keys(SOCIAL_HREF) as SocialKey[]) {
    const link = social?.[key]
    if (!link?.enabled || !link.url?.trim()) continue
    const href = SOCIAL_HREF[key](link.url)
    if (href) out[key] = href
  }
  return out
}
