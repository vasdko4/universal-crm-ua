import type { Locale } from '@/lib/i18n/config'

/** Seasons and holidays of the Ukrainian year: which decoration and game are on today. */

export const OCCASIONS = [
  'nicholas', 'christmas', 'newyear', 'valentine', 'women', 'easter', 'mother', 'independence', 'school',
  'halloween', 'blackfriday', 'winter', 'spring', 'summer', 'autumn',
] as const
export type Occasion = (typeof OCCASIONS)[number]

/** First and last day as MM-DD, both included; `from` later than `to` runs over New Year. */
export type Period = { from: string; to: string }

export const OCCASION_NAMES: Record<Occasion, Record<Locale, string>> = {
  nicholas: { uk: 'День святого Миколая', ru: 'День святого Николая' },
  christmas: { uk: 'Різдво', ru: 'Рождество' },
  newyear: { uk: 'Новий рік', ru: 'Новый год' },
  valentine: { uk: 'День закоханих', ru: 'День влюблённых' },
  women: { uk: '8 березня', ru: '8 марта' },
  easter: { uk: 'Великдень', ru: 'Пасха' },
  mother: { uk: 'День матері', ru: 'День матери' },
  independence: { uk: 'День Незалежності', ru: 'День Независимости' },
  school: { uk: 'До школи', ru: 'Снова в школу' },
  halloween: { uk: 'Гелловін', ru: 'Хэллоуин' },
  blackfriday: { uk: 'Чорна п’ятниця', ru: 'Чёрная пятница' },
  winter: { uk: 'Зима', ru: 'Зима' },
  spring: { uk: 'Весна', ru: 'Весна' },
  summer: { uk: 'Літо', ru: 'Лето' },
  autumn: { uk: 'Осінь', ru: 'Осень' },
}

const DAY_MS = 24 * 60 * 60 * 1000
const monthDay = (time: number) => new Date(time).toISOString().slice(5, 10)

/** Easter by the Julian paschal cycle, as the Ukrainian churches keep it (Gregorian date). */
export function easterDay(year: number): number {
  const moon = (19 * (year % 19) + 15) % 30
  const week = (2 * (year % 4) + 4 * (year % 7) - moon + 34) % 7
  const month = Math.floor((moon + week + 114) / 31)
  const day = ((moon + week + 114) % 31) + 1
  const lag = Math.floor(year / 100) - Math.floor(year / 400) - 2
  return Date.UTC(year, month - 1, day) + lag * DAY_MS
}

/** The `n`-th given weekday (0 = Sunday) of a month (0 = January). */
function nthWeekday(year: number, month: number, weekday: number, n: number): number {
  const first = new Date(Date.UTC(year, month, 1)).getUTCDay()
  return Date.UTC(year, month, 1 + ((weekday - first + 7) % 7) + (n - 1) * 7)
}

const FIXED: Partial<Record<Occasion, Period>> = {
  nicholas: { from: '12-03', to: '12-06' },
  christmas: { from: '12-20', to: '12-26' },
  newyear: { from: '12-27', to: '01-08' },
  valentine: { from: '02-08', to: '02-14' },
  women: { from: '03-04', to: '03-08' },
  independence: { from: '08-21', to: '08-24' },
  school: { from: '08-25', to: '09-05' },
  halloween: { from: '10-25', to: '10-31' },
  winter: { from: '12-01', to: '02-29' },
  spring: { from: '03-01', to: '05-31' },
  summer: { from: '06-01', to: '08-31' },
  autumn: { from: '09-01', to: '11-30' },
}

export function defaultPeriod(occasion: Occasion, year: number): Period {
  const fixed = FIXED[occasion]
  if (fixed) return fixed
  const around = (day: number, before: number, after: number) => ({
    from: monthDay(day - before * DAY_MS),
    to: monthDay(day + after * DAY_MS),
  })
  if (occasion === 'easter') return around(easterDay(year), 7, 1)
  if (occasion === 'mother') return around(nthWeekday(year, 4, 0, 2), 5, 0)
  return around(nthWeekday(year, 10, 5, 4), 4, 2)
}

/** Today in Ukraine, whatever the clock of the server says. */
export function kyivToday(now: Date): { year: number; day: string } {
  const iso = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Kyiv', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)
  return { year: Number(iso.slice(0, 4)), day: iso.slice(5) }
}

export function inPeriod(day: string, { from, to }: Period): boolean {
  return from <= to ? day >= from && day <= to : day >= from || day <= to
}

/** MM-DD of a real day, or '' for "take the holiday's own dates". */
export function cleanMonthDay(value: unknown): string {
  if (typeof value !== 'string' || !/^\d{2}-\d{2}$/.test(value)) return ''
  const date = new Date(`2024-${value}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && monthDay(date.getTime()) === value ? value : ''
}

export function periodOf(occasion: Occasion, own: Partial<Period> | undefined, year: number): Period {
  return own?.from && own.to ? { from: own.from, to: own.to } : defaultPeriod(occasion, year)
}
