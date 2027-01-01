import { kyivDayBoundary } from '@/lib/shop/promo-dates'
import { safeOpenUrl } from '@/lib/safe-url'
import type { Locale } from '@/lib/i18n/config'

/**
 * Settings of the storefront constructor are described, not coded: a block, the
 * announcement bar and the look of a template are lists of fields. One form in
 * the admin draws any list, one function here cleans whatever was sent.
 */

/** Interface text, [uk, ru]. */
export type Text = readonly [uk: string, ru: string]
/** Text typed by the owner. */
export type Localized = { uk: string; ru: string }
export type Value = string | number | boolean | number[] | string[] | Localized
export type Values = Record<string, Value>
export type Option = readonly [value: string, label: Text]

/** `asis` of a number: the default means "as in the template". */
type Base = {
  key: string
  label: Text
  hint?: Text
  /** The form hides a field that would do nothing. */
  when?: (values: Values) => boolean
}

export type Field = Base &
  (
    | { kind: 'text'; max?: number; lines?: number; code?: boolean }
    | { kind: 'plain'; max?: number; pattern?: RegExp }
    | { kind: 'image' }
    | { kind: 'link' }
    /** `fonts`: the fonts uploaded by the owner are offered too. */
    | { kind: 'select'; options: readonly Option[]; fonts?: boolean }
    /** Parts of a page in the order of the owner, a hidden one starts with "-"; empty = as they are. */
    | { kind: 'parts'; options: readonly Option[] }
    | { kind: 'number'; min: number; max: number; step?: number; def: number; unit?: string; asis?: boolean }
    | { kind: 'switch'; def?: boolean }
    | { kind: 'date' }
    | { kind: 'color' }
    | { kind: 'category' }
    | { kind: 'categories' }
    | { kind: 'products' }
  )

const MAX_IDS = 24
const HEX = /^#[0-9a-f]{6}$/i
/** A font of design_fonts: "own:3", with "v" when one file holds every weight. */
export const OWN_FONT = /^own:[1-9]\d{0,8}v?$/
const DAY = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const str = (v: unknown, max: number) => (typeof v === 'string' ? v.slice(0, max) : '')

/** Every part once: first as the owner put them, then the ones added to the shop later. */
export function partsOf(options: readonly Option[], value: unknown): { id: string; hidden: boolean }[] {
  const rest = new Set(options.map(([id]) => id))
  const out: { id: string; hidden: boolean }[] = []
  for (const item of Array.isArray(value) ? value : []) {
    const hidden = typeof item === 'string' && item.startsWith('-')
    const id = hidden ? item.slice(1) : item
    if (rest.delete(id)) out.push({ id, hidden })
  }
  return [...out, ...[...rest].map((id) => ({ id, hidden: false }))]
}

/** Pages of the shop and ordinary links; a script address never gets through. */
export function cleanLink(raw: unknown): string {
  const value = str(raw, 500).trim()
  if (/^#[\w-]+$/.test(value)) return value
  return safeOpenUrl(value, ['tel:', 'mailto:', 'viber:', 'tg:']) ?? ''
}

export function defaultValue(field: Field): Value {
  switch (field.kind) {
    case 'text':
      return { uk: '', ru: '' }
    case 'select':
      return field.options[0][0]
    case 'number':
      return field.def
    case 'switch':
      return field.def ?? false
    case 'category':
      return 0
    case 'categories':
    case 'products':
    case 'parts':
      return []
    default:
      return ''
  }
}

function cleanValue(field: Field, raw: unknown): Value {
  const fallback = defaultValue(field)
  switch (field.kind) {
    case 'text': {
      const max = field.max ?? 200
      return isRecord(raw) ? { uk: str(raw.uk, max), ru: str(raw.ru, max) } : fallback
    }
    case 'plain': {
      const value = str(raw, field.max ?? 200).trim()
      return !field.pattern || field.pattern.test(value) ? value : ''
    }
    case 'image':
      return safeOpenUrl(str(raw, 1000)) ?? ''
    case 'link':
      return cleanLink(raw)
    case 'select':
      return field.options.some(([v]) => v === raw) || (field.fonts && typeof raw === 'string' && OWN_FONT.test(raw)) ? (raw as string) : fallback
    case 'parts': {
      const parts = partsOf(field.options, raw)
      const asis = parts.every((p, i) => !p.hidden && p.id === field.options[i][0])
      return asis ? [] : parts.map((p) => (p.hidden ? `-${p.id}` : p.id))
    }
    case 'number': {
      if (typeof raw !== 'number' || !Number.isFinite(raw)) return fallback
      const step = field.step ?? 1
      const value = Math.min(field.max, Math.max(field.min, Math.round(raw / step) * step))
      return Number(value.toFixed(3))
    }
    case 'switch':
      return typeof raw === 'boolean' ? raw : fallback
    case 'date':
      return typeof raw === 'string' && DAY.test(raw) ? raw : ''
    case 'color':
      return typeof raw === 'string' && HEX.test(raw) ? raw.toLowerCase() : ''
    case 'category':
      return Number.isInteger(raw) && Number(raw) > 0 ? Number(raw) : 0
    case 'categories':
    case 'products':
      return Array.isArray(raw)
        ? [...new Set(raw.filter((id): id is number => Number.isInteger(id) && id > 0))].slice(0, MAX_IDS)
        : []
  }
}

/** Keeps only known fields, each of them valid. */
export function cleanValues(fields: readonly Field[], raw: unknown): Values {
  const source = isRecord(raw) ? raw : {}
  return Object.fromEntries(fields.map((f) => [f.key, cleanValue(f, source[f.key])]))
}

export const sameValue = (a: Value | undefined, b: Value | undefined) => JSON.stringify(a) === JSON.stringify(b)

/** Typed readers: a block component must not care how a value is stored. */
export function reader(values: Values, locale: Locale) {
  return {
    /** Text of the page language; an empty translation falls back to the other one. */
    text(key: string): string {
      const v = values[key]
      if (!isRecord(v)) return ''
      const { uk, ru } = v as Localized
      return (locale === 'ru' ? ru.trim() || uk.trim() : uk.trim() || ru.trim())
    },
    str: (key: string): string => (typeof values[key] === 'string' ? (values[key] as string) : ''),
    num: (key: string): number => (typeof values[key] === 'number' ? (values[key] as number) : 0),
    on: (key: string): boolean => values[key] === true,
    ids: (key: string): number[] => (Array.isArray(values[key]) ? (values[key] as number[]) : []),
  }
}
export type Reader = ReturnType<typeof reader>

/** Dates are whole Kyiv days: from 00:00 of the first to 23:59:59 of the last. */
export function inDates(from: Value | undefined, to: Value | undefined, now: Date): boolean {
  if (typeof from === 'string' && from && now < kyivDayBoundary(from, false)) return false
  return !(typeof to === 'string' && to && now > kyivDayBoundary(to, true))
}
