import { NextResponse, type NextRequest } from 'next/server'
import { authorizeCronRequest } from '@/lib/cron-auth'
import { isCronJobEnabled, recordCronRun } from '@/lib/cron/store'
import { withCronLock } from '@/lib/cron/with-cron-lock'
import { BACKUP_RETENTION_DAYS, backupsToDelete, runDatabaseBackup } from '@/lib/shop/db-backup'
import { uploadBackupOffsite } from '@/lib/storage'
import { reportError } from '@/lib/server-errors'

export const dynamic = 'force-dynamic'
export const maxDuration = 300

/**
 * Nightly PostgreSQL backup → local disk (BACKUP_DIR, named volume),
 * 10-day retention, plus an off-site copy when BACKUP_S3_BUCKET is set. Vercel Cron (see vercel.json). Auth: CRON_SECRET
 * Bearer, fail-closed. Dumps are data-only NDJSON+gzip; restore via
 * scripts/db-restore-backup.mjs <local .jsonl.gz file>.
 */
export async function GET(req: NextRequest) {
  const auth = authorizeCronRequest(process.env.CRON_SECRET, req.headers.get('authorization'))
  if (!auth.ok) {
    return NextResponse.json({ ok: false, error: auth.error }, { status: auth.status })
  }

  // Admin Cron tab kill-switch: disabled jobs refuse to run (fail closed).
  if (!(await isCronJobEnabled('db-backup'))) {
    return NextResponse.json({ ok: false, error: 'cron job disabled' }, { status: 503 })
  }

  // Audit P1 (3.4.108): Vercel's filesystem is ephemeral — a backup
  // written there vanishes on the next deploy, so the cron would report
  // success for a dump nobody can restore. Skip the write on Vercel
  // (self-hosted runs are unaffected).
  if (process.env.VERCEL) {
    console.log('[cron.db-backup] skipped: Vercel ephemeral filesystem')
    return NextResponse.json({ ok: true, skipped: true, reason: 'vercel-ephemeral-fs' })
  }

  // Single-flight (audit A4/A5): without it two same-minute runs write
  // the same file and one dump is silently lost. Auth + kill-switch stay
  // first (cheap checks before taking the lock).
  const locked = await withCronLock('db-backup', async () => {
    try {
      const summary = await runDatabaseBackup()
      // Off-site copy (BACKUP_S3_BUCKET). Its failure must not discard the
      // local dump, but it has to be loud: that copy is the disaster plan.
      let offsite: { photos: number; pruned: number } | 'failed' | null
      try {
        offsite = await uploadBackupOffsite(summary.pathname, (names) =>
          backupsToDelete(names, new Date(), BACKUP_RETENTION_DAYS),
        )
      } catch (e) {
        offsite = 'failed'
        await reportError('cron.db-backup-offsite', e, { alertAdmin: true })
      }
      if (offsite === 'failed') {
        await recordCronRun('db-backup', 'error', 'local copy is fine, S3 upload failed')
      } else {
        await recordCronRun('db-backup', 'ok')
      }
      return NextResponse.json({ ok: true, ...summary, offsite })
    } catch (e) {
      const err = e as Error
      await recordCronRun('db-backup', 'error', err.message)
      await reportError('cron.db-backup', err, { alertAdmin: true })
      return NextResponse.json({ ok: false, error: 'Внутрішня помилка' }, { status: 500 })
    }
  })
  if (!locked.acquired) {
    return NextResponse.json({ ok: false, error: 'cron job already running' }, { status: 409 })
  }
  return locked.result
}
