/**
 * In-process scheduler for the cron job registry.
 *
 * The store runs on a single Docker VPS (not Vercel), so Vercel Cron does
 * not apply. This ticker (started from instrumentation.ts, every 60s) runs
 * jobs from lib/cron/registry.ts when they are enabled in the cron_jobs
 * table and their interval has elapsed since the last run.
 *
 * Jobs are triggered over HTTP to localhost (same pattern as an external
 * cron hitting /api/cron/<id>), so the existing CRON_SECRET auth and route
 * logic are reused untouched. Disabled jobs are skipped here AND refused
 * by the routes themselves (fail closed).
 *
 * prom-sync is intentionally excluded — it has its own settings-driven
 * scheduler in lib/prom/scheduler.ts.
 */

import { pool } from '@/lib/db'
import { tryAdvisoryLock } from '@/lib/db/advisory-lock'
import { isDaytime, readAnomalyConfig } from '@/lib/analytics/anomaly'
import { CRON_JOBS } from './registry'
import { cronClock, cronErrorRecordedSince, isCronJobEnabled, recordCronRun } from './store'

const TICK_MS = 60_000
let started = false
const runningJobs = new Set<string>()

/**
 * How long the scheduler waits for a cron route to answer before aborting
 * the fetch. 280s leaves a margin for the route to finish and record its
 * own run — the old 55s cut jobs off mid-run (a delivery sync over many
 * orders, or a retry worker with a backlog, never got to finish).
 *
 * Note there is no 300s ceiling here: on Vercel the routes declare
 * maxDuration 60 (db-backup and prom-sync: 300), and on the Docker VPS
 * maxDuration is ignored entirely — no server-side ceiling at all.
 * Aborting the fetch also does NOT stop the server-side job (audit A5):
 * the route keeps running after the 280s abort, and the per-job advisory
 * lock (lib/cron/with-cron-lock.ts, held by the route for the whole job)
 * is what keeps a re-trigger from overlapping the orphaned run.
 */
const JOB_FETCH_TIMEOUT_MS = 280_000

// Same advisory-lock namespace as the Prom scheduler (one family of
// scheduler locks; the key differs per job).
const SCHEDULER_LOCK_NS = 20261111

function baseUrl(): string {
  const port = process.env.PORT || '3000'
  return `http://127.0.0.1:${port}`
}

export async function runJob(id: string): Promise<void> {
  if (runningJobs.has(id)) return
  // Distributed lock: another instance may already be running this job.
  // A lock failure (DB down) skips this tick; the next minute retries.
  let lock: Awaited<ReturnType<typeof tryAdvisoryLock>> = null
  try {
    lock = await tryAdvisoryLock(SCHEDULER_LOCK_NS, `cron:${id}`)
  } catch (e) {
    console.error(`[cron-scheduler] ${id} lock failed:`, (e as Error).message)
    return
  }
  if (!lock) return
  runningJobs.add(id)
  try {
    const secret = process.env.CRON_SECRET
    if (!secret) {
      await recordCronRun(id, 'error', 'CRON_SECRET is not set')
      return
    }
    const ctrl = new AbortController()
    const startedAt = await cronClock()
    const timer = setTimeout(() => ctrl.abort(), JOB_FETCH_TIMEOUT_MS)
    try {
      const res = await fetch(`${baseUrl()}/api/cron/${id}`, {
        headers: { Authorization: `Bearer ${secret}` },
        signal: ctrl.signal,
      })
      if (res.ok) {
        // The route has recorded its own result, which can be an error even
        // with a 200 (a backup whose off-site copy failed): do not overwrite it.
        console.log(`[cron-scheduler] ${id}: ok`)
      } else if (res.status === 409) {
        // Another trigger is running it right now and records its own result.
        console.log(`[cron-scheduler] ${id}: already running`)
      } else {
        const text = (await res.text()).slice(0, 200)
        // The answer says only "internal error"; the route has saved the cause.
        if (!(await cronErrorRecordedSince(id, startedAt))) {
          await recordCronRun(id, 'error', `HTTP ${res.status}: ${text}`)
        }
        console.error(`[cron-scheduler] ${id}: HTTP ${res.status}`)
      }
    } finally {
      clearTimeout(timer)
    }
  } catch (e) {
    const msg = (e as Error).message.slice(0, 200)
    await recordCronRun(id, 'error', msg)
    console.error(`[cron-scheduler] ${id} failed:`, msg)
  } finally {
    runningJobs.delete(id)
    await lock.release()
  }
}

export async function tick(now = Date.now()): Promise<void> {
  // On Vercel, vercel.json Cron handles scheduling — don't double-run.
  if (process.env.VERCEL) return
  let states: Map<string, string | null>
  try {
    const { rows } = await pool.query(`SELECT id, last_run_at FROM cron_jobs`)
    states = new Map(rows.map((r) => [String(r.id), r.last_run_at ? String(r.last_run_at) : null]))
  } catch {
    return
  }
  for (const job of CRON_JOBS) {
    try {
      if (!(await isCronJobEnabled(job.id))) continue
      const lastRaw = states.get(job.id)
      const last = lastRaw ? Date.parse(lastRaw) : NaN
      if (!Number.isFinite(last)) {
        // Never ran: no row yet (rows used to appear only when somebody opened
        // the Cron tab, so nothing ran before that) or no timestamp. Stamp now
        // and wait for the next interval instead of firing everything at once.
        // Status stays empty — the job hasn't actually run yet.
        try {
          await pool.query(
            `INSERT INTO cron_jobs (id, enabled, last_run_at) VALUES ($1, true, NOW())
             ON CONFLICT (id) DO UPDATE SET last_run_at = NOW(), updated_at = NOW()
             WHERE cron_jobs.last_run_at IS NULL`,
            [job.id],
          )
        } catch {
          // Best effort.
        }
        continue
      }
      if (now - last < job.intervalMs) continue
      if (job.daytimeOnly && !isDaytime(new Date(now), readAnomalyConfig())) continue
      // Fire and forget — runJob tracks its own in-flight set.
      void runJob(job.id)
    } catch (e) {
      console.error(`[cron-scheduler] tick error for ${job.id}:`, (e as Error).message)
    }
  }
}

/** Start the minute-tick. Idempotent; never throws. */
export function startCronScheduler(): void {
  if (started) return
  started = true
  if (process.env.VITEST) return
  if (process.env.VERCEL) return
  try {
    const timer = setInterval(() => {
      tick().catch((e) => console.error('[cron-scheduler] tick failed:', (e as Error).message))
    }, TICK_MS)
    const t = timer as unknown as { unref?: () => void }
    if (typeof t.unref === 'function') t.unref()
    console.log('[cron-scheduler] started (60s tick)')
  } catch (e) {
    console.error('[cron-scheduler] failed to start:', (e as Error).message)
  }
}
