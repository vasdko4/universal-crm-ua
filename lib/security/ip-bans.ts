import { pool } from '@/lib/db'
import { isIpInCidrs, parseIp } from '@/lib/net/ip'

/**
 * IP blacklist with 10-minute auto-bans for attack attempts.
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

export type IpBanSource = 'auto' | 'manual'

export type IpBanRow = {
  id: number
  ip: string
  reason: string
  source: IpBanSource
  /** ISO timestamp, or null for a permanent (manual) ban. */
  bannedUntil: string | null
  createdAt: string
  createdBy: string | null
}

export type IpBanSettings = {
  autoBanEnabled: boolean
  autoBanMinutes: number
}

// Loopback / private / link-local space is never auto-banned: behind a
// reverse proxy a misread header could otherwise lock out the shop itself,
// its health checks or every visitor sharing the Docker bridge gateway.
const NEVER_BAN_CIDRS = [
  '127.0.0.0/8',
  '10.0.0.0/8',
  '172.16.0.0/12',
  '192.168.0.0/16',
  '169.254.0.0/16',
  '::1/128',
  'fc00::/7',
  'fe80::/10',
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

type Cache = {
  /** ip -> banned-until epoch ms (Infinity = permanent). */
  bans: Map<string, number>
  settings: IpBanSettings
  checkedAt: number
}

let cache: Cache = {
  bans: new Map(),
  settings: { autoBanEnabled: true, autoBanMinutes: DEFAULT_AUTO_BAN_MINUTES },
  checkedAt: 0,
}
let loading: Promise<void> | null = null

async function load(): Promise<void> {
  try {
    const [bans, settings] = await Promise.all([
      pool.query<{ ip: string; banned_until: Date | null }>(
        `SELECT ip, banned_until FROM ip_bans
          WHERE banned_until IS NULL OR banned_until > NOW()`,
      ),
      pool.query<{ auto_ban_enabled: boolean; auto_ban_minutes: number }>(
        `SELECT auto_ban_enabled, auto_ban_minutes FROM ip_ban_settings WHERE id = 1`,
      ),
    ])
    const map = new Map<string, number>()
    for (const row of bans.rows) {
      map.set(
        normalizeIp(row.ip),
        row.banned_until ? new Date(row.banned_until).getTime() : Number.POSITIVE_INFINITY,
      )
    }
    const s = settings.rows[0]
    cache = {
      bans: map,
      settings: {
        autoBanEnabled: s?.auto_ban_enabled ?? true,
        autoBanMinutes: clampMinutes(s?.auto_ban_minutes),
      },
      checkedAt: Date.now(),
    }
  } catch {
    // No database yet (fresh install, table not migrated) or a transient
    // failure: keep the last known list, retry after the TTL.
    cache = { ...cache, checkedAt: Date.now() }
  }
}

function clampMinutes(value: unknown): number {
  const n = Number(value)
  if (!Number.isFinite(n) || n <= 0) return DEFAULT_AUTO_BAN_MINUTES
  return Math.min(Math.round(n), 7 * 24 * 60)
}

async function refreshIfStale(): Promise<void> {
  if (Date.now() - cache.checkedAt > CACHE_TTL_MS && !loading) {
    loading = load().finally(() => {
      loading = null
    })
  }
  if (cache.checkedAt === 0 && loading) {
    let timer: ReturnType<typeof setTimeout> | undefined
    await Promise.race([
      loading,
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
  const until = cache.bans.get(normalizeIp(ip))
  return until !== undefined && until > Date.now()
}

export async function getIpBanSettings(): Promise<IpBanSettings> {
  await refreshIfStale()
  return cache.settings
}

/**
 * Ban an IP for attacking. Repeat attacks extend the ban. A permanent
 * manual ban is never shortened by an auto-ban. Fire-and-forget safe:
 * failures are swallowed so the 403 response never depends on the write.
 */
export async function autoBanIp(ip: string, reason: string): Promise<void> {
  if (!isBannableIp(ip)) return
  await refreshIfStale()
  if (!cache.settings.autoBanEnabled) return
  const key = normalizeIp(ip)
  const existing = cache.bans.get(key)
  if (existing === Number.POSITIVE_INFINITY) return
  const until = banUntilAfterAttack(existing, Date.now(), cache.settings.autoBanMinutes)
  cache.bans.set(key, until)
  try {
    await pool.query(
      `INSERT INTO ip_bans (ip, reason, source, banned_until)
       VALUES ($1, $2, 'auto', to_timestamp($3 / 1000.0))
       ON CONFLICT (ip) DO UPDATE SET
         reason = EXCLUDED.reason,
         banned_until = CASE
           WHEN ip_bans.banned_until IS NULL THEN NULL
           ELSE GREATEST(ip_bans.banned_until, EXCLUDED.banned_until)
         END`,
      [key, reason.slice(0, 200), until],
    )
  } catch {
    // Cache already bans this process; the row lands on the next attack.
  }
}

/** All bans for the admin center, active first, newest first. */
export async function listIpBans(): Promise<IpBanRow[]> {
  const { rows } = await pool.query(
    `SELECT id, ip, reason, source, banned_until, created_at, created_by
       FROM ip_bans
      ORDER BY (banned_until IS NULL OR banned_until > NOW()) DESC, created_at DESC
      LIMIT 500`,
  )
  return rows.map((r) => ({
    id: r.id,
    ip: r.ip,
    reason: r.reason,
    source: r.source === 'manual' ? 'manual' : 'auto',
    bannedUntil: r.banned_until ? new Date(r.banned_until).toISOString() : null,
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
  const key = normalizeIp(ip)
  const until = minutes === null ? null : Date.now() + clampMinutes(minutes) * 60_000
  await pool.query(
    `INSERT INTO ip_bans (ip, reason, source, banned_until, created_by)
     VALUES ($1, $2, 'manual', $3, $4)
     ON CONFLICT (ip) DO UPDATE SET
       reason = EXCLUDED.reason,
       source = 'manual',
       banned_until = EXCLUDED.banned_until,
       created_by = EXCLUDED.created_by`,
    [key, reason.slice(0, 200), until ? new Date(until) : null, createdBy],
  )
  cache.bans.set(key, until ?? Number.POSITIVE_INFINITY)
}

export async function removeBan(id: number): Promise<string | null> {
  const { rows } = await pool.query<{ ip: string }>(
    `DELETE FROM ip_bans WHERE id = $1 RETURNING ip`,
    [id],
  )
  const ip = rows[0]?.ip ?? null
  if (ip) cache.bans.delete(normalizeIp(ip))
  return ip
}

export async function saveIpBanSettings(settings: IpBanSettings): Promise<IpBanSettings> {
  const clean: IpBanSettings = {
    autoBanEnabled: settings.autoBanEnabled,
    autoBanMinutes: clampMinutes(settings.autoBanMinutes),
  }
  await pool.query(
    `INSERT INTO ip_ban_settings (id, auto_ban_enabled, auto_ban_minutes)
     VALUES (1, $1, $2)
     ON CONFLICT (id) DO UPDATE SET
       auto_ban_enabled = EXCLUDED.auto_ban_enabled,
       auto_ban_minutes = EXCLUDED.auto_ban_minutes,
       updated_at = NOW()`,
    [clean.autoBanEnabled, clean.autoBanMinutes],
  )
  cache = { ...cache, settings: clean }
  return clean
}

/** Pure expiry/extension logic, unit-tested without a database. */
export function banUntilAfterAttack(
  existingUntilMs: number | undefined,
  nowMs: number,
  minutes: number,
): number {
  if (existingUntilMs === Number.POSITIVE_INFINITY) return Number.POSITIVE_INFINITY
  return Math.max(existingUntilMs ?? 0, nowMs + clampMinutes(minutes) * 60_000)
}

export function isBanActive(untilMs: number | undefined, nowMs: number): boolean {
  return untilMs !== undefined && untilMs > nowMs
}
