'use server'

import { assertOwner } from '@/lib/session'
import { auditBy } from '@/lib/audit-log'
import { isRateLimited } from '@/lib/api/rate-limit'
import { getCronJobStates, setCronJobEnabled } from '@/lib/cron/store'
import { CRON_JOBS } from '@/lib/cron/registry'
import { revalidatePath } from 'next/cache'

export type CronJobAdminRow = {
  id: string
  nameKey: string
  descKey: string
  intervalMs: number
  enabled: boolean
  lastRunAt: string | null
  lastStatus: string | null
  lastError: string | null
}

export async function getCronJobsAdmin(): Promise<CronJobAdminRow[]> {
  await assertOwner()
  const states = await getCronJobStates()
  const byId = new Map(states.map((s) => [s.id, s]))
  return CRON_JOBS.map((j) => {
    const s = byId.get(j.id)
    return {
      id: j.id,
      nameKey: j.nameKey,
      descKey: j.descKey,
      intervalMs: j.intervalMs,
      enabled: s?.enabled ?? true,
      lastRunAt: s?.lastRunAt ?? null,
      lastStatus: s?.lastStatus ?? null,
      lastError: s?.lastError ?? null,
    }
  })
}

export async function setCronJobEnabledAction(
  id: string,
  enabled: boolean,
): Promise<{ ok: boolean; error?: string }> {
  try {
    const me = await assertOwner()
    if (!CRON_JOBS.some((j) => j.id === id)) {
      return { ok: false, error: 'unknown job' }
    }
    await setCronJobEnabled(id, enabled)
    void auditBy(me, { action: 'toggle', entity: 'system', entityId: id }, 'cronToggled', {
      id,
      enabled: enabled ? '+' : '−',
    })
    revalidatePath('/admin/cron')
    return { ok: true }
  } catch (e) {
    console.error('[cron] setCronJobEnabled failed:', e)
    return { ok: false, error: 'cron_failed' }
  }
}

/**
 * Trigger a job right now via its HTTP endpoint (same path the scheduler
 * uses). Returns the endpoint result.
 */
export async function runCronJobNow(
  id: string,
): Promise<{ ok: boolean; stillRunning?: boolean; error?: string }> {
  try {
    const me = await assertOwner()
    // Manual triggers hit the live job endpoint — 10/min per admin.
    if (await isRateLimited('cron-run-now', me.id, 10, 60_000)) {
      return { ok: false, error: 'rate_limited' }
    }
    // Allowlist: use the registry's own id (trusted constant) in the URL,
    // never the raw request parameter — closes the SSRF dataflow.
    const job = CRON_JOBS.find((j) => j.id === id)
    if (!job) {
      return { ok: false, error: 'unknown job' }
    }
    const secret = process.env.CRON_SECRET
    if (!secret) return { ok: false, error: 'CRON_SECRET is not set' }
    void auditBy(me, { action: 'update', entity: 'system', entityId: job.id }, 'cronRunNow', { id: job.id })
    const port = process.env.PORT || '3000'
    const ctrl = new AbortController()
    const timer = setTimeout(() => ctrl.abort(), 55_000)
    try {
      const res = await fetch(`http://127.0.0.1:${port}/api/cron/${job.id}`, {
        headers: { Authorization: `Bearer ${secret}` },
        signal: ctrl.signal,
      })
      // 409: another trigger is running it right now.
      if (res.status === 409) return { ok: true, stillRunning: true }
      const body = (await res.text()).slice(0, 300)
      revalidatePath('/admin/cron')
      return res.ok ? { ok: true } : { ok: false, error: `HTTP ${res.status}: ${body}` }
    } catch (e) {
      // Only the waiting ends here: the job goes on and records its own result.
      if (ctrl.signal.aborted) return { ok: true, stillRunning: true }
      throw e
    } finally {
      clearTimeout(timer)
    }
  } catch (e) {
    console.error('[cron] runCronJobNow failed:', e)
    return { ok: false, error: 'cron_failed' }
  }
}
