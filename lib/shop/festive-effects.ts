import type { ArtName } from '@/lib/shop/festive-art'
import { cleanMonthDay, inPeriod, kyivToday, OCCASIONS, periodOf, type Occasion, type Period } from '@/lib/shop/festive-calendar'

/** Decorations of the storefront for seasons and holidays. */

export type EffectAmount = 'light' | 'normal' | 'rich'

export type EffectsConfig = {
  enabled: boolean
  /** 'auto' follows the calendar; an occasion shows it whatever the date. */
  mode: 'auto' | Occasion
  /** Occasions switched off one by one. */
  off: Occasion[]
  periods: Partial<Record<Occasion, Period>>
  amount: EffectAmount
  onPhone: boolean
  garland: boolean
}

export type EffectLook = {
  pieces: ArtName[]
  /** fall = straight down, sway = like a leaf, rise = up like a balloon. */
  motion: 'fall' | 'sway' | 'rise'
  /** Strip under the header. */
  top?: 'lights' | 'flags' | 'hearts' | 'webs'
}

export type PublicEffect = EffectLook & { occasion: Occasion; count: number; onPhone: boolean }

export const EFFECT_LOOKS: Record<Occasion, EffectLook> = {
  nicholas: { pieces: ['flake', 'flake', 'star', 'boot'], motion: 'fall', top: 'lights' },
  christmas: { pieces: ['flake', 'flake', 'star', 'bell'], motion: 'fall', top: 'lights' },
  newyear: { pieces: ['flake', 'confetti', 'star', 'flake', 'ball'], motion: 'fall', top: 'lights' },
  valentine: { pieces: ['heart', 'heart', 'heartline'], motion: 'rise', top: 'hearts' },
  women: { pieces: ['tulip', 'petal', 'petal'], motion: 'sway' },
  easter: { pieces: ['egg', 'petal', 'daisy'], motion: 'sway', top: 'flags' },
  mother: { pieces: ['daisy', 'heart', 'petal'], motion: 'sway', top: 'hearts' },
  independence: { pieces: ['ribbonblue', 'ribbonyellow', 'sunflower'], motion: 'sway', top: 'flags' },
  school: { pieces: ['pencil', 'mapleleaf', 'book'], motion: 'sway', top: 'flags' },
  halloween: { pieces: ['bat', 'pumpkin', 'ghost', 'bat'], motion: 'rise', top: 'webs' },
  blackfriday: { pieces: ['tag', 'confetti', 'percent'], motion: 'fall' },
  winter: { pieces: ['flake', 'flakesoft', 'flake'], motion: 'fall' },
  spring: { pieces: ['petal', 'petal', 'daisy'], motion: 'sway' },
  summer: { pieces: ['butterfly', 'daisy', 'bubble', 'bubble'], motion: 'rise' },
  autumn: { pieces: ['mapleleaf', 'oakleaf', 'birchleaf'], motion: 'sway' },
}

const COUNT: Record<EffectAmount, number> = { light: 9, normal: 16, rich: 28 }
export const EFFECT_AMOUNTS = ['light', 'normal', 'rich'] as const

const isOccasion = (value: unknown): value is Occasion => (OCCASIONS as readonly unknown[]).includes(value)

export function normalizeEffects(raw: unknown): EffectsConfig {
  const v = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const own = (v.periods && typeof v.periods === 'object' ? v.periods : {}) as Record<string, Partial<Period> | null>
  const periods: EffectsConfig['periods'] = {}
  for (const occasion of OCCASIONS) {
    const from = cleanMonthDay(own[occasion]?.from)
    const to = cleanMonthDay(own[occasion]?.to)
    if (from && to) periods[occasion] = { from, to }
  }
  return {
    enabled: v.enabled === true,
    mode: isOccasion(v.mode) ? v.mode : 'auto',
    off: Array.isArray(v.off) ? OCCASIONS.filter((o) => (v.off as unknown[]).includes(o)) : [],
    periods,
    amount: EFFECT_AMOUNTS.find((a) => a === v.amount) ?? 'normal',
    onPhone: v.onPhone !== false,
    garland: v.garland !== false,
  }
}

/** Holidays come before seasons in OCCASIONS, so a holiday wins over its season. */
export function occasionToday(config: EffectsConfig, now: Date): Occasion | null {
  if (!config.enabled) return null
  if (config.mode !== 'auto') return config.mode
  const { year, day } = kyivToday(now)
  return OCCASIONS.find((o) => !config.off.includes(o) && inPeriod(day, periodOf(o, config.periods[o], year))) ?? null
}

export function publicEffect(config: EffectsConfig, now: Date): PublicEffect | null {
  const occasion = occasionToday(config, now)
  if (!occasion) return null
  const { top, ...look } = EFFECT_LOOKS[occasion]
  return { ...look, top: config.garland ? top : undefined, occasion, count: COUNT[config.amount], onPhone: config.onPhone }
}
