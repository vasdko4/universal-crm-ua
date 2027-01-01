import { inDates } from '@/lib/design/fields'
import { kyivDayBoundary } from '@/lib/shop/promo-dates'

const DAY = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/

/** What is wrong with the days of a new plan, null when nothing. */
export function planProblem(from: string, to: string, now: Date): 'dates' | 'past' | null {
  if (!DAY.test(from) || (to !== '' && (!DAY.test(to) || to < from))) return 'dates'
  return to !== '' && now > kyivDayBoundary(to, true) ? 'past' : null
}

/** Of several plans of one day the one that started last is shown. */
export function activePlan<T extends { from: string; to: string }>(plans: readonly T[], now: Date): T | null {
  return plans.filter((p) => inDates(p.from, p.to, now)).sort((a, b) => b.from.localeCompare(a.from))[0] ?? null
}
