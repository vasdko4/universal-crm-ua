import { NextResponse, type NextRequest } from 'next/server'
import { sendReports } from '@/lib/bot/notify'
import { authorizeCronRequest } from '@/lib/cron-auth'
import { isCronJobEnabled, recordCronRun } from '@/lib/cron/store'
import { withCronLock } from '@/lib/cron/with-cron-lock'
import { reportError } from '@/lib/server-errors'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

/** The daily summary of the shop for staff who work through the Telegram bot, each at the hour they chose. */
export async function GET(req: NextRequest) {
  const auth = authorizeCronRequest(process.env.CRON_SECRET, req.headers.get('authorization'))
  if (!auth.ok) {
    return NextResponse.json({ ok: false, error: auth.error }, { status: auth.status })
  }

  if (!(await isCronJobEnabled('bot-report'))) {
    return NextResponse.json({ ok: false, error: 'cron job disabled' }, { status: 503 })
  }

  const locked = await withCronLock('bot-report', async () => {
    try {
      const sent = await sendReports()
      await recordCronRun('bot-report', 'ok')
      return NextResponse.json({ ok: true, sent })
    } catch (e) {
      await recordCronRun('bot-report', 'error', (e as Error).message)
      void reportError('cron.bot-report', e)
      return NextResponse.json({ ok: false, error: 'Внутрішня помилка' }, { status: 500 })
    }
  })
  if (!locked.acquired) {
    return NextResponse.json({ ok: false, error: 'cron job already running' }, { status: 409 })
  }
  return locked.result
}
