import { NextResponse, type NextRequest } from 'next/server'
import { runReminders } from '@/lib/reminders/run'
import { authorizeCronRequest } from '@/lib/cron-auth'
import { isCronJobEnabled, recordCronRun } from '@/lib/cron/store'
import { withCronLock } from '@/lib/cron/with-cron-lock'
import { reportError } from '@/lib/server-errors'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

/**
 * Letters the shop sends on its own: back in stock, abandoned carts, review
 * requests, and the low-stock message to Telegram (lib/reminders/run.ts).
 */
export async function GET(req: NextRequest) {
  const auth = authorizeCronRequest(process.env.CRON_SECRET, req.headers.get('authorization'))
  if (!auth.ok) {
    return NextResponse.json({ ok: false, error: auth.error }, { status: auth.status })
  }

  if (!(await isCronJobEnabled('reminders'))) {
    return NextResponse.json({ ok: false, error: 'cron job disabled' }, { status: 503 })
  }

  const locked = await withCronLock('reminders', async () => {
    try {
      const result = await runReminders()
      await recordCronRun('reminders', 'ok')
      return NextResponse.json({ ok: true, ...result })
    } catch (e) {
      await recordCronRun('reminders', 'error', (e as Error).message)
      void reportError('cron.reminders', e)
      return NextResponse.json({ ok: false, error: 'Внутрішня помилка' }, { status: 500 })
    }
  })
  if (!locked.acquired) {
    return NextResponse.json({ ok: false, error: 'cron job already running' }, { status: 409 })
  }
  return locked.result
}
