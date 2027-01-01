import { NextResponse, type NextRequest } from 'next/server'
import { pool } from '@/lib/db'
import { authorizeCronRequest } from '@/lib/cron-auth'
import { isCronJobEnabled, recordCronRun } from '@/lib/cron/store'
import { withCronLock } from '@/lib/cron/with-cron-lock'
import { reportError } from '@/lib/server-errors'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

const RETENTION_DAYS = 90

/** Delivered notifications are audit trail, not live data — a month is enough. */
const OUTBOX_SENT_RETENTION_DAYS = 30
/** Dead rows are worth keeping longer: they are the debugging trail for failed sends. */
const OUTBOX_DEAD_RETENTION_DAYS = 90
/**
 * geo_cache is keyed by IP hash and would otherwise grow by every distinct
 * visitor IP forever (there is no TTL on the rows). Region/city for an old
 * IP is stale anyway and cheap to re-resolve, so 90 days bounds the table
 * to ~3 months of distinct visitors.
 */
const GEO_CACHE_RETENTION_DAYS = 90

/**
 * rate_limits rows are keyed by scope:ip and are reused by the limiter's
 * upsert once their window expires — but nothing ever deleted them, so a
 * distinct spoofed key per request would accumulate as a small row on disk
 * forever (audit: lookup limiter, 3.4.96). Windows are at most minutes
 * long, so a 1-day grace is far past any live bucket.
 */
const RATE_LIMITS_RETENTION_DAYS = 1

/**
 * Tables that only ever grew. `where` is a constant from this file, never
 * input. Money events are kept for three years (accounting), the staff
 * journal for a year, cart contacts for half a year.
 */
const PRUNE = [
  { key: 'deletedCarts', sql: `DELETE FROM abandoned_carts WHERE updated_at < NOW() - INTERVAL '180 days'` },
  { key: 'deletedAdminLogs', sql: `DELETE FROM admin_logs WHERE created_at < NOW() - INTERVAL '365 days'` },
  { key: 'deletedPaymentEvents', sql: `DELETE FROM payment_events WHERE created_at < NOW() - INTERVAL '3 years'` },
  { key: 'deletedSessions', sql: `DELETE FROM session WHERE "expiresAt" < NOW()` },
  { key: 'deletedVerifications', sql: `DELETE FROM verification WHERE "expiresAt" < NOW() - INTERVAL '1 day'` },
  { key: 'deletedLocales', sql: `DELETE FROM locale_by_ip WHERE updated_at < NOW() - INTERVAL '90 days'` },
  { key: 'deletedStockAlerts', sql: `DELETE FROM stock_alerts WHERE COALESCE(sent_at, created_at + INTERVAL '275 days') < NOW() - INTERVAL '90 days'` },
  { key: 'deletedChats', sql: `DELETE FROM chat_threads WHERE updated_at < NOW() - INTERVAL '180 days'` },
  { key: 'deletedIpBans', sql: `DELETE FROM ip_bans WHERE banned_until < NOW() - INTERVAL '30 days'` },
  { key: 'deletedBlockStats', sql: `DELETE FROM design_clicks WHERE day < CURRENT_DATE - 180` },
] as const

/**
 * Drops storefront analytics_events older than 90 days so `/api/track`
 * cannot grow the table without bound (FIX-32). Also prunes the
 * notification_outbox terminal rows (sent/dead — the retry worker never
 * reads them again), stale geo_cache rows, expired rate_limits buckets, old
 * abandoned carts, staff journal, payment events, sessions and locale hints,
 * so no table grows without bound either.
 */
export async function GET(req: NextRequest) {
  const auth = authorizeCronRequest(process.env.CRON_SECRET, req.headers.get('authorization'))
  if (!auth.ok) {
    return NextResponse.json({ ok: false, error: auth.error }, { status: auth.status })
  }

  // Admin Cron tab kill-switch: disabled jobs refuse to run (fail closed).
  if (!(await isCronJobEnabled('analytics-retention'))) {
    return NextResponse.json({ ok: false, error: 'cron job disabled' }, { status: 503 })
  }

  // Single-flight (audit A4/A5): a second concurrent trigger — Vercel
  // Cron, direct CRON_SECRET call, admin "Run now" — gets 409 instead of
  // a duplicate run. Auth + kill-switch stay first (cheap checks before
  // taking the lock).
  const locked = await withCronLock('analytics-retention', async () => {
    try {
      const result = await pool.query(
        `DELETE FROM analytics_events
       WHERE created_at < NOW() - ($1::text || ' days')::interval
         AND type IN ('pageview', 'product_view', 'add_to_cart')`,
        [String(RETENTION_DAYS)],
      )
      // Terminal outbox rows: 'sent'/'dead' are never read by the retry
      // worker again (it only claims 'pending' and reaps stale 'sending').
      // updated_at is bumped on every status change, so it marks the end of
      // the row's life. One bounded DELETE per status, same style as the
      // analytics_events prune above (no LIMIT — the daily run keeps each
      // batch small).
      const outboxSent = await pool.query(
        `DELETE FROM notification_outbox
       WHERE status = 'sent'
         AND updated_at < NOW() - ($1::text || ' days')::interval`,
        [String(OUTBOX_SENT_RETENTION_DAYS)],
      )
      const outboxDead = await pool.query(
        `DELETE FROM notification_outbox
       WHERE status = 'dead'
         AND updated_at < NOW() - ($1::text || ' days')::interval`,
        [String(OUTBOX_DEAD_RETENTION_DAYS)],
      )
      const geoCache = await pool.query(
        `DELETE FROM geo_cache
       WHERE resolved_at < NOW() - ($1::text || ' days')::interval`,
        [String(GEO_CACHE_RETENTION_DAYS)],
      )
      // Expired rate-limit buckets: the limiter's upsert reuses a key once
      // its window passes, but keys that are never seen again would sit in
      // the table forever. Same style as the geo_cache prune above.
      const rateLimits = await pool.query(
        `DELETE FROM rate_limits
       WHERE reset_at < NOW() - ($1::text || ' days')::interval`,
        [String(RATE_LIMITS_RETENTION_DAYS)],
      )
      const pruned: Record<string, number> = {}
      for (const { key, sql } of PRUNE) {
        pruned[key] = (await pool.query(sql)).rowCount ?? 0
      }
      await recordCronRun('analytics-retention', 'ok')
      return NextResponse.json({
        ok: true,
        deleted: result.rowCount ?? 0,
        deletedOutboxSent: outboxSent.rowCount ?? 0,
        deletedOutboxDead: outboxDead.rowCount ?? 0,
        deletedGeoCache: geoCache.rowCount ?? 0,
        deletedRateLimits: rateLimits.rowCount ?? 0,
        ...pruned,
      })
    } catch (e) {
      await recordCronRun('analytics-retention', 'error', (e as Error).message)
      // A dead analytics-retention lets analytics_events grow without bound —
      // ping the admin, not just the logs.
      void reportError('cron.analytics-retention', e, { alertAdmin: true })
      return NextResponse.json({ ok: false, error: 'Внутрішня помилка' }, { status: 500 })
    }
  })
  if (!locked.acquired) {
    return NextResponse.json({ ok: false, error: 'cron job already running' }, { status: 409 })
  }
  return locked.result
}
