import type { DayHours, WeekDay } from '@/lib/store-settings-normalize'

const DAYS: WeekDay[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']

const minutes = (time: string): number | null => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(time.trim())
  return m ? Number(m[1]) * 60 + Number(m[2]) : null
}

/** Is somebody in the shop now, by the hours from Settings → Contacts (Kyiv time). */
export function isShopOpen(hours: Record<WeekDay, DayHours>, now = new Date()): boolean {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Kyiv',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now)
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? ''
  const index = DAYS.indexOf(get('weekday').toLowerCase() as WeekDay)
  const time = Number(get('hour')) * 60 + Number(get('minute'))
  const span = (day: WeekDay) => {
    const d = hours[day]
    const open = d && !d.closed ? minutes(d.open) : null
    const close = d && !d.closed ? minutes(d.close) : null
    return open == null || close == null ? null : { open, close }
  }
  const today = span(DAYS[index])
  if (today && time >= today.open && (time < today.close || today.close <= today.open)) return true
  // A shop that works past midnight is still on yesterday's hours.
  const before = span(DAYS[(index + 6) % 7])
  return Boolean(before && before.close < before.open && time < before.close)
}
