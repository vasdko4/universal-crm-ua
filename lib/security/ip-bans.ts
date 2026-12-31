import { pool } from '@/lib/db'
import { CLOUDFLARE_IP_RANGES } from '@/lib/net/cloudflare-ips'
import { isIpInCidrs, parseIp, v6GroupsToIPv4 } from '@/lib/net/ip'

/**
 * IP blacklist with auto-bans for attack attempts: 10 minutes by default,
 * three times longer for each repeat, up to three hours. Many phones of one
 * mobile operator share an address, so auto-bans stay short.
 *
 * proxy.ts consults this on every request, so the active bans and the
 * auto-ban settings live in process memory and refresh from Postgres at
 * most every {@link CACHE_TTL_MS} (background refresh, like
 * lib/net/storage-origin.ts). A ban written by this process is applied to
 * the cache immediately; a ban written by another instance or by hand in
 * the admin center appears within one TTL. If the database is unreachable
 * the last known list stays in force — the shop never breaks because the
 * blacklist could not be read, and an empty cache simply bans nobody.
 */

export const DEFAULT_AUTO_BAN_MINUTES = 10
const CACHE_TTL_MS = 30_000
const FIRST_LOAD_TIMEOUT_MS = 1_000

const MAX_REPEAT_MINUTES = 180
/** A repeat after this many quiet days counts as the first offence again. */
const FORGET_DAYS = 7
/** Doubtful requests (see AttackHit.certain) within the window before a ban. */
export const STRIKES_TO_BAN = 3
const STRIKE_WINDOW_MS = 10 * 60_000

export type IpBanSource = 'auto' | 'manual'

export type IpBanRow = {
  id: number
  ip: string
  reason: string
  source: IpBanSource
  /** ISO timestamp, or null for a permanent (manual) ban. */
  bannedUntil: string | null
  /** How many times the detector banned this address. */
  hits: number
  createdAt: string
  createdBy: string | null
}

export type IpBanSettings = {
  autoBanEnabled: boolean
  autoBanMinutes: number
  /** Messages about break-in attempts, see lib/security/alerts.ts. */
  alertsEnabled: boolean
  /** Limit of pages per address, see lib/security/page-limit.ts. */
  botLimitEnabled: boolean
  botLimitPerMinute: number
}

export const DEFAULT_SECURITY_SETTINGS: IpBanSettings = {
  autoBanEnabled: true,
  autoBanMinutes: DEFAULT_AUTO_BAN_MINUTES,
  alertsEnabled: true,
  botLimitEnabled: true,
  botLimitPerMinute: 120,
}

// Loopback / private / link-local space is never auto-banned: behind a
// reverse proxy a misread header could otherwise lock out the shop itself,
// its health checks or every visitor sharing the Docker bridge gateway.
// A Cloudflare edge address stands for thousands of visitors at once.
const NEVER_BAN_CIDRS = [
  '0.0.0.0/8',
  '127.0.0.0/8',
  '10.0.0.0/8',
  '100.64.0.0/10',
  '172.16.0.0/12',
  '192.168.0.0/16',
  '169.254.0.0/16',
  '::1/128',
  'fc00::/7',
  'fe80::/10',
  ...CLOUDFLARE_IP_RANGES,
]

export function isBannableIp(ip: string): boolean {
  if (!ip || ip === 'unknown') return false
  if (!parseIp(ip)) return false
  return !isIpInCidrs(ip, NEVER_BAN_CIDRS)
}

/** Normalize for storage/comparison: trim, lowercase, drop the zone id. */
export function normalizeIp(ip: string): string {
  return ip.trim().toLowerCase().split('%')[0]
}

/**
 * What a ban is stored under. IPv6: the whole /64, because one connection
 * owns all of it and can change address for every request. IPv4 written as
 * ::ffff:a.b.c.d is the same address as a.b.c.d.
 */
export function banKey(ip: string): string {
  const clean = normalizeIp(ip).replace(/\/64$/, '')
  const parsed = parseIp(clean)
  if (!parsed) return clean
  if (parsed.kind === 'v4') return parsed.value.join('.')
  const v4 = v6GroupsToIPv4(parsed.value)
  if (v4) return v4.join('.')
  return `${parsed.value.slice(0, 4).map((g) => g.toString(16)).join(':')}::/64`
}

type Cache = {
  /** ip -> banned-until epoch ms (Infinity = permanent). */
  bans: Map<string, number>
  settings: IpBanSettings
  checkedAt: number
}

/**
 * Changes made by this process that a list read from the database may not
 * have yet. `keepUntil`: a list whose reading began before it gets the change
 * applied on top. `until: null` is a removed ban.
 */
type LocalEdits = Map<string, { until: number | null; keepUntil: number }>

type State = { cache: Cache; loading: Promise<void> | null; localEdits: LocalEdits }

// Next bundles proxy.ts and the admin actions separately, each with its own
// copy of this module. One object for the process, or a ban lifted in the
// admin center would still hold in the proxy until the next refresh.
const shared = globalThis as typeof globalThis & { __ipBans?: State }
const state: State = (shared.__ipBans ??= {
  cache: {
    bans: new Map(),
    settings: DEFAULT_SECURITY_SETTINGS,
    checkedAt: 0,
  },
  loading: null,
  localEdits: new Map(),
})

function applyLocal(key: string, until: number | null, keepUntil: number): void {
  if (until === null) state.cache.bans.delete(key)
  else state.cache.bans.set(key, until)
  state.localEdits.set(key, { until, keepUntil })
}

async function load(): Promise<void> {
  const startedAt = Date.now()
  try {
    const [bans, settings] = await Promise.all([
      pool.query<{ ip: string; banned_until: Date | null }>(
        `SELECT ip, banned_until FROM ip_bans
          WHERE banned_until IS NULL OR banned_until > NOW()`,
      ),
      // As JSON: a column whose migration has not run yet is just missing.
      pool.query<{ s: Record<string, unknown> }>(
        `SELECT to_jsonb(t) AS s FROM ip_ban_settings t WHERE id = 1`,
      ),
    ])
    const map = new Map<string, number>()
    for (const row of bans.rows) {
      map.set(
        banKey(row.ip),
        row.banned_until ? new Date(row.banned_until).getTime() : Number.POSITIVE_INFINITY,
      )
    }
    for (const [key, edit] of state.localEdits) {
      if (edit.keepUntil < startedAt) state.localEdits.delete(key)
      else if (edit.until === null) map.delete(key)
      else map.set(key, edit.until)
    }
    const s = settings.rows[0]?.s ?? {}
    state.cache = {
      bans: map,
      settings: {
        autoBanEnabled: s.auto_ban_enabled !== false,
        autoBanMinutes: clampMinutes(s.auto_ban_minutes),
        alertsEnabled: s.alerts_enabled !== false,
        botLimitEnabled: s.bot_limit_enabled !== false,
        botLimitPerMinute: clampPages(s.bot_limit_per_minute),
      },
      checkedAt: Date.now(),
    }
  } catch {
    // No database yet (fresh install, table not migrated) or a transient
    // failure: keep the last known list, retry after the TTL.
    state.cache = { ...state.cache, checkedAt: Date.now() }
  }
}

function clampMinutes(value: unknown): number {
  const n = Number(value)
  if (!Number.isFinite(n) || n <= 0) return DEFAULT_AUTO_BAN_MINUTES
  return Math.min(Math.round(n), 7 * 24 * 60)
}

/** At least 30: fewer would stop people who browse quickly. */
function clampPages(value: unknown): number {
  const n = Math.round(Number(value))
  return n > 0 ? Math.min(Math.max(n, 30), 10_000) : DEFAULT_SECURITY_SETTINGS.botLimitPerMinute
}

async function refreshIfStale(): Promise<void> {
  if (Date.now() - state.cache.checkedAt > CACHE_TTL_MS && !state.loading) {
    state.loading = load().finally(() => {
      state.loading = null
    })
  }
  if (state.cache.checkedAt === 0 && state.loading) {
    let timer: ReturnType<typeof setTimeout> | undefined
    await Promise.race([
      state.loading,
      new Promise((resolve) => {
        timer = setTimeout(resolve, FIRST_LOAD_TIMEOUT_MS)
      }),
    ])
    clearTimeout(timer)
  }
}

/** True when the IP is currently banned (manual or unexpired auto-ban). */
export async function isIpBanned(ip: string): Promise<boolean> {
  if (!isBannableIp(ip)) return false
  await refreshIfStale()
  const until = state.cache.bans.get(banKey(ip))
  return until !== undefined && until > Date.now()
}

export async function getSecuritySettings(): Promise<IpBanSettings> {
  await refreshIfStale()
  return state.cache.settings
}

/** Many addresses banned within minutes is one attack from a botnet. */
const WAVE_BANS = 10
async function alertOnWave(): Promise<void> {
  const { rows } = await pool.query<{ n: number }>(
    `SELECT COUNT(*)::int AS n FROM ip_bans WHERE source = 'auto' AND created_at > NOW() - INTERVAL '10 minutes'`,
  )
  if (rows[0].n < WAVE_BANS) return
  const { securityAlert } = await import('@/lib/security/alerts')
  void securityAlert('ban-wave', {
    uk: `Магазин атакують: за 10 хвилин забанено адрес: ${rows[0].n}. Список: Адмінка → Чорний список IP.`,
    ru: `Магазин атакуют: за 10 минут забанено адресов: ${rows[0].n}. Список: Админка → Чёрный список IP.`,
  })
}

const strikes = new Map<string, { count: number; resetAt: number }>()

/** Counts a doubtful request; true when the address has earned a ban. */
export function addStrike(ip: string, now = Date.now()): boolean {
  const key = banKey(ip)
  const entry = strikes.get(key)
  if (entry && entry.resetAt > now) {
    entry.count++
    if (entry.count < STRIKES_TO_BAN) return false
    strikes.delete(key)
    return true
  }
  if (strikes.size >= 5_000) {
    for (const [k, v] of strikes) if (v.resetAt <= now) strikes.delete(k)
    if (strikes.size >= 5_000) strikes.clear()
  }
  strikes.set(key, { count: 1, resetAt: now + STRIKE_WINDOW_MS })
  return false
}

/**
 * Ban an IP for attacking; each repeat lasts longer. A manual ban is never
 * shortened. Fire-and-forget safe: failures are swallowed so the 403
 * response never depends on the write.
 */
export async function autoBanIp(ip: string, reason: string): Promise<void> {
  if (!isBannableIp(ip)) return
  await refreshIfStale()
  if (!state.cache.settings.autoBanEnabled) return
  const key = banKey(ip)
  // Requests sent at the same moment are one offence, not several.
  if ((state.cache.bans.get(key) ?? 0) > Date.now()) return
  const minutes = state.cache.settings.autoBanMinutes
  const first = Date.now() + minutes * 60_000
  applyLocal(key, first, first)
  try {
    const { rows } = await pool.query<{ banned_until: Date | null }>(
      `INSERT INTO ip_bans AS b (ip, reason, source, banned_until, hits)
       VALUES ($1, $2, 'auto', NOW() + $3::int * INTERVAL '1 minute', 1)
       ON CONFLICT (ip) DO UPDATE SET
         reason = EXCLUDED.reason,
         source = 'auto',
         created_by = NULL,
         created_at = NOW(),
         hits = CASE WHEN b.banned_until < NOW() - $4::int * INTERVAL '1 day' THEN 1 ELSE b.hits + 1 END,
         banned_until = NOW() + INTERVAL '1 minute' * CASE
           WHEN b.banned_until < NOW() - $4::int * INTERVAL '1 day' THEN $3::int
           ELSE GREATEST($3::int, LEAST($5::int, $3::int * POWER(3, LEAST(b.hits, 10)))) END
       WHERE b.banned_until <= NOW()
       RETURNING banned_until`,
      [key, reason.slice(0, 200), minutes, FORGET_DAYS, MAX_REPEAT_MINUTES],
    )
    if (rows[0]?.banned_until) {
      applyLocal(key, new Date(rows[0].banned_until).getTime(), Date.now())
      await alertOnWave()
    }
    // No row: another instance or the owner banned it first. Read their term.
    else {
      state.localEdits.delete(key)
      state.cache = { ...state.cache, checkedAt: 1 }
    }
  } catch {
    // The ban stays in this process's memory for its whole term.
  }
}

/** All bans for the admin center, active first, newest first. */
export async function listIpBans(): Promise<IpBanRow[]> {
  const { rows } = await pool.query(
    `SELECT id, ip, reason, source, banned_until, created_at, created_by,
            COALESCE((to_jsonb(b)->>'hits')::int, 0) AS hits
       FROM ip_bans b
      ORDER BY (banned_until IS NULL OR banned_until > NOW()) DESC, created_at DESC
      LIMIT 500`,
  )
  return rows.map((r) => ({
    id: r.id,
    ip: r.ip,
    reason: r.reason,
    source: r.source === 'manual' ? 'manual' : 'auto',
    bannedUntil: r.banned_until ? new Date(r.banned_until).toISOString() : null,
    hits: r.hits,
    createdAt: new Date(r.created_at).toISOString(),
    createdBy: r.created_by,
  }))
}

/** Manual ban from the admin center; `minutes = null` means permanent. */
export async function addManualBan(
  ip: string,
  reason: string,
  minutes: number | null,
  createdBy: string,
): Promise<void> {
  const key = banKey(ip)
  const until = minutes === null ? null : Date.now() + clampMinutes(minutes) * 60_000
  await pool.query(
    `INSERT INTO ip_bans (ip, reason, source, banned_until, created_by)
     VALUES ($1, $2, 'manual', $3, $4)
     ON CONFLICT (ip) DO UPDATE SET
       reason = EXCLUDED.reason,
       source = 'manual',
       banned_until = EXCLUDED.banned_until,
       created_at = NOW(),
       created_by = EXCLUDED.created_by`,
    [key, reason.slice(0, 200), until ? new Date(until) : null, createdBy],
  )
  applyLocal(key, until ?? Number.POSITIVE_INFINITY, Date.now())
}

export async function removeBan(id: number): Promise<string | null> {
  const { rows } = await pool.query<{ ip: string }>(
    `DELETE FROM ip_bans WHERE id = $1 RETURNING ip`,
    [id],
  )
  const ip = rows[0]?.ip ?? null
  if (ip) applyLocal(banKey(ip), null, Date.now())
  return ip
}

export async function saveIpBanSettings(settings: IpBanSettings): Promise<IpBanSettings> {
  const clean: IpBanSettings = {
    autoBanEnabled: settings.autoBanEnabled,
    autoBanMinutes: clampMinutes(settings.autoBanMinutes),
    alertsEnabled: settings.alertsEnabled,
    botLimitEnabled: settings.botLimitEnabled,
    botLimitPerMinute: clampPages(settings.botLimitPerMinute),
  }
  await pool.query(
    `INSERT INTO ip_ban_settings (id, auto_ban_enabled, auto_ban_minutes, alerts_enabled, bot_limit_enabled, bot_limit_per_minute)
     VALUES (1, $1, $2, $3, $4, $5)
     ON CONFLICT (id) DO UPDATE SET
       auto_ban_enabled = EXCLUDED.auto_ban_enabled,
       auto_ban_minutes = EXCLUDED.auto_ban_minutes,
       alerts_enabled = EXCLUDED.alerts_enabled,
       bot_limit_enabled = EXCLUDED.bot_limit_enabled,
       bot_limit_per_minute = EXCLUDED.bot_limit_per_minute,
       updated_at = NOW()`,
    [clean.autoBanEnabled, clean.autoBanMinutes, clean.alertsEnabled, clean.botLimitEnabled, clean.botLimitPerMinute],
  )
  state.cache = { ...state.cache, settings: clean }
  return clean
}
