import { resolve4, resolve6, reverse } from 'node:dns/promises'
import { parseIp } from '@/lib/net/ip'

/**
 * Real search crawlers, told from scrapers that only borrow their name: the
 * address must resolve to the engine's domain and that name back to the
 * address. This is how Google, Bing and Apple ask sites to check.
 */
const ENGINES: { agent: RegExp; domains: string[] }[] = [
  // Not googleusercontent.com: any rented Google Cloud server has that name.
  { agent: /google/i, domains: ['.googlebot.com', '.google.com'] },
  { agent: /bingbot|adidxbot|bingpreview/i, domains: ['.search.msn.com'] },
  { agent: /applebot/i, domains: ['.applebot.apple.com'] },
]

const TIMEOUT_MS = 1_500
const KEEP_REAL_MS = 24 * 3_600_000
const KEEP_FAKE_MS = 3_600_000
const known = new Map<string, { real: boolean; until: number }>()

const same = (a: string, b: string) => parseIp(a)?.value.join() === parseIp(b)?.value.join()

async function check(ip: string, domains: string[]): Promise<boolean> {
  const names = await reverse(ip)
  for (const name of names.slice(0, 3)) {
    if (!domains.some((d) => name.toLowerCase().endsWith(d))) continue
    const addresses = await (ip.includes(':') ? resolve6(name) : resolve4(name))
    if (addresses.some((a) => same(a, ip))) return true
  }
  return false
}

export async function isSearchBot(ip: string, userAgent: string | null): Promise<boolean> {
  const engine = userAgent && ENGINES.find((e) => e.agent.test(userAgent))
  if (!engine) return false
  const now = Date.now()
  const cached = known.get(ip)
  if (cached && cached.until > now) return cached.real
  let timer: ReturnType<typeof setTimeout> | undefined
  const real = await Promise.race([
    check(ip, engine.domains).catch(() => false),
    new Promise<boolean>((resolve) => {
      timer = setTimeout(() => resolve(false), TIMEOUT_MS)
    }),
  ])
  clearTimeout(timer)
  if (known.size >= 5_000) known.clear()
  known.set(ip, { real, until: now + (real ? KEEP_REAL_MS : KEEP_FAKE_MS) })
  return real
}
