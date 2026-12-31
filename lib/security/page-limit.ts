import { banKey } from '@/lib/security/ip-bans'

/**
 * Storefront pages one address may open. Nobody reads two pages a second for
 * an hour, but a program that copies the catalog and prices does.
 *
 * A browser also asks for pages by itself: Next.js loads the pages behind
 * the links on the screen in advance, dozens at a time. Those requests are
 * told by Sec-Fetch-Dest and get a wider limit.
 */
const MINUTE_MS = 60_000
const HOUR_MS = 60 * MINUTE_MS
const HOURLY_FACTOR = 12
const BACKGROUND_FACTOR = 10
const MAX_KEYS = 20_000

type Usage = { minute: number; minuteEnds: number; hour: number; hourEnds: number }
const usage = new Map<string, Usage>()

const SKIP = /^\/(?:api|admin|sign-in|setup|feed|uploads|_next)(?:\/|$)|\.[a-z0-9]{2,5}$/i

export function isCountedPage(pathname: string, method: string): boolean {
  return (method === 'GET' || method === 'HEAD') && !SKIP.test(pathname)
}

/** Counts one page; true when the address is over its limit. */
export function overPageLimit(ip: string, perMinute: number, fetchDest: string | null, now = Date.now()): boolean {
  const background = fetchDest === 'empty'
  const key = `${background ? 'b' : 'p'}:${banKey(ip)}`
  const minuteLimit = perMinute * (background ? BACKGROUND_FACTOR : 1)
  let entry = usage.get(key)
  if (!entry) {
    if (usage.size >= MAX_KEYS) {
      for (const [k, v] of usage) if (v.hourEnds <= now) usage.delete(k)
      if (usage.size >= MAX_KEYS) usage.clear()
    }
    entry = { minute: 0, minuteEnds: 0, hour: 0, hourEnds: 0 }
    usage.set(key, entry)
  }
  if (entry.minuteEnds <= now) Object.assign(entry, { minute: 0, minuteEnds: now + MINUTE_MS })
  if (entry.hourEnds <= now) Object.assign(entry, { hour: 0, hourEnds: now + HOUR_MS })
  entry.minute++
  entry.hour++
  return entry.minute > minuteLimit || entry.hour > minuteLimit * HOURLY_FACTOR
}
