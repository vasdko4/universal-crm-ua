import { pluralize } from '@/lib/i18n/plural'
import type { Locale } from '@/lib/i18n/config'

/** Goods made to order: how long it takes and how it is written everywhere. */

export const MAX_PREORDER_DAYS = 365

/** Whole days within the limit; anything else = the term is not set. */
export function preorderTerm(raw: unknown): number | null {
  const n = typeof raw === 'string' && raw.trim() !== '' ? Number(raw) : raw
  return typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= MAX_PREORDER_DAYS ? n : null
}

/** "до 14 днів"; empty without a term. */
export function preorderTermText(days: number | null | undefined, locale: Locale): string {
  const term = preorderTerm(days)
  if (!term) return ''
  // After "до" only numbers ending in 1 take the singular: до 21 дня, до 22 днів.
  const many = locale === 'ru' ? 'дней' : 'днів'
  return `до ${term} ${pluralize(term, 'дня', many, many)}`
}

/** "Передзамовлення, до 14 днів"; without a term just the word. */
export function preorderLabel(days: number | null | undefined, locale: Locale): string {
  const word = locale === 'ru' ? 'Предзаказ' : 'Передзамовлення'
  const term = preorderTermText(days, locale)
  return term ? `${word}, ${term}` : word
}

/** What the cart knows about a product sold past its stock. */
export type CartPreorder = { days: number | null; stock: number }

/** The part of the line above the stock is made to order. */
export function cartLineNote(
  line: { quantity: number; preorder?: CartPreorder | null },
  shopDays: number | null,
  locale: Locale,
): string | null {
  return line.preorder && line.quantity > line.preorder.stock ? preorderLabel(line.preorder.days ?? shopDays, locale) : null
}

/** Name of an ordered line with its variant and preorder mark, for letters and the bot. */
export function orderLineDetails(
  line: { variantLabel?: string | null; preorderDays?: number | null },
  locale: Locale = 'uk',
): string {
  return [line.variantLabel, line.preorderDays == null ? null : preorderLabel(line.preorderDays, locale)].filter(Boolean).join('; ')
}
