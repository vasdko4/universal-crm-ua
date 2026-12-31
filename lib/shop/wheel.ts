import { formatPrice } from '@/lib/shop/format'
import type { Locale } from '@/lib/i18n/config'

/** Rules of the discount wheel, shared by the storefront, the admin and tests. */

export type WheelSegment = {
  id: string
  /** Empty label = the discount itself ("−10%") or "no prize". */
  labelUk: string
  labelRu: string
  /** Promo code won on this segment; null = no prize. */
  promotionId: number | null
  /** Relative chance, 1–100. */
  weight: number
  /** Games only: stars the visitor needs for this prize, 1–3. */
  stars?: number
}

export type WheelPages = 'all' | 'home' | 'catalog' | 'product' | 'cart'

export type WheelConfig = {
  isActive: boolean
  titleUk: string
  titleRu: string
  textUk: string
  textRu: string
  segments: WheelSegment[]
  targetPages: WheelPages[]
  autoOpen: boolean
  delaySeconds: number
  repeatDays: number
}

export type WheelPromo = {
  id: number
  code: string
  discountType: string
  discountValue: number
  isActive: boolean
  startsAt: Date | string | null
  endsAt: Date | string | null
  usageLimit: number | null
  usedCount: number
  minOrderAmount: number | null
}

export type PublicWheel = {
  title: string
  text: string
  segments: { id: string; label: string }[]
  targetPages: WheelPages[]
  autoOpen: boolean
  delaySeconds: number
  repeatDays: number
}

export type WheelPrize = {
  segmentId: string
  label: string
  /** False = the segment without a prize. */
  promo: boolean
  /** Null when there is no prize or its code no longer works. */
  code: string | null
  minOrderAmount: number | null
  endsAt: string | null
}

export const WHEEL_PAGES: readonly WheelPages[] = ['all', 'home', 'catalog', 'product', 'cart']
export const MAX_SEGMENTS = 10
export const MAX_LABEL = 24

const NO_PRIZE: Record<Locale, string> = { uk: 'Без призу', ru: 'Без приза' }

export const EMPTY_WHEEL: WheelConfig = {
  isActive: false,
  titleUk: '',
  titleRu: '',
  textUk: '',
  textRu: '',
  segments: [],
  targetPages: ['all'],
  autoOpen: true,
  delaySeconds: 15,
  repeatDays: 30,
}

/** The checkout would accept this code right now (cart conditions aside). */
export function isPromoLive(promo: WheelPromo, now = new Date()): boolean {
  if (!promo.isActive || !promo.code) return false
  if (promo.startsAt && new Date(promo.startsAt) > now) return false
  if (promo.endsAt && new Date(promo.endsAt) < now) return false
  return promo.usageLimit == null || promo.usedCount < promo.usageLimit
}

export function promoLabel(promo: Pick<WheelPromo, 'discountType' | 'discountValue'>, locale: Locale): string {
  return promo.discountType === 'percentage'
    ? `−${promo.discountValue}%`
    : `−${formatPrice(promo.discountValue, 'UAH', locale)}`
}

export function segmentLabel(segment: WheelSegment, promo: WheelPromo | undefined, locale: Locale): string {
  const own = (locale === 'ru' && segment.labelRu) || segment.labelUk
  return own || (promo ? promoLabel(promo, locale) : NO_PRIZE[locale])
}

/**
 * Segments that can come up now: a code that has ended or run out leaves the
 * wheel. Without a single prize left there is nothing to spin for.
 */
export function liveSegments(segments: WheelSegment[], promos: WheelPromo[], now = new Date()): WheelSegment[] {
  const live = new Set(promos.filter((p) => isPromoLive(p, now)).map((p) => p.id))
  const usable = segments.filter((s) => s.promotionId === null || live.has(s.promotionId))
  return usable.length > 1 && usable.some((s) => s.promotionId !== null) ? usable : []
}

/** `roll` is a whole number from 0 up to the sum of the weights. */
export function pickSegment(segments: WheelSegment[], roll: number): WheelSegment {
  let left = roll
  for (const segment of segments) {
    left -= segment.weight
    if (left < 0) return segment
  }
  return segments[segments.length - 1]
}

export function totalWeight(segments: WheelSegment[]): number {
  return segments.reduce((sum, s) => sum + s.weight, 0)
}

/** A wheel of two to four prizes looks empty, so its segments go round twice. */
export function drawnSegments<T>(segments: T[]): T[] {
  return segments.length > 4 ? segments : [...segments, ...segments]
}

/** Clockwise turn that brings the middle of segment `index` under the top pointer. */
export function landingAngle(index: number, count: number, turns: number, shift = 0): number {
  const step = 360 / count
  return turns * 360 - (index + 0.5) * step + shift * step * 0.35
}

/** Splits a long label at the space closest to its middle. */
export function labelLines(label: string): string[] {
  if (label.length <= 10) return [label]
  const spaces = [...label.matchAll(/\s/g)].map((m) => m.index)
  if (!spaces.length) return [label]
  const at = spaces.reduce((a, b) => (Math.abs(b - label.length / 2) < Math.abs(a - label.length / 2) ? b : a), spaces[0])
  return [label.slice(0, at), label.slice(at + 1)]
}

const text = (value: unknown, max: number) => (typeof value === 'string' ? value.trim().slice(0, max) : '')

const whole = (value: unknown, min: number, max: number, fallback: number) => {
  const n = Number(value)
  return value !== null && value !== '' && Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : fallback
}

/** Stored or submitted settings with every field in range. */
export function normalizeWheel(raw: unknown): WheelConfig {
  const v = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const pages = (Array.isArray(v.targetPages) ? v.targetPages : []).filter((p): p is WheelPages =>
    (WHEEL_PAGES as readonly unknown[]).includes(p),
  )
  const seen = new Set<string>()
  const segments = (Array.isArray(v.segments) ? v.segments : []).slice(0, MAX_SEGMENTS).map((item, i): WheelSegment => {
    const s = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>
    let id = text(s.id, 32) || `s${i}`
    while (seen.has(id)) id = `${id.slice(0, 30)}-${i}`
    seen.add(id)
    const promotionId = Number(s.promotionId)
    return {
      id,
      labelUk: text(s.labelUk, MAX_LABEL),
      labelRu: text(s.labelRu, MAX_LABEL),
      promotionId: Number.isInteger(promotionId) && promotionId > 0 ? promotionId : null,
      weight: whole(s.weight, 1, 100, 1),
      stars: whole(s.stars, 1, 3, 1),
    }
  })
  return {
    isActive: v.isActive === true,
    titleUk: text(v.titleUk, 120),
    titleRu: text(v.titleRu, 120),
    textUk: text(v.textUk, 300),
    textRu: text(v.textRu, 300),
    segments,
    targetPages: pages.length === 0 || pages.includes('all') ? ['all'] : pages,
    autoOpen: v.autoOpen !== false,
    delaySeconds: whole(v.delaySeconds, 8, 300, 15),
    repeatDays: whole(v.repeatDays, 0, 3650, 30),
  }
}
