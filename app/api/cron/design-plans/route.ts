import { revalidateTag } from 'next/cache'
import { NextResponse, type NextRequest } from 'next/server'
import { authorizeCronRequest } from '@/lib/cron-auth'
import { isCronJobEnabled, recordCronRun } from '@/lib/cron/store'
import { withCronLock } from '@/lib/cron/with-cron-lock'
import { reportError } from '@/lib/server-errors'
import { auditLog } from '@/lib/audit-log'
import { getAdminDictionary } from '@/lib/i18n/admin/dictionaries'
import { settlePlans } from '@/lib/design/settle-plans'
import { DESIGN_TAG } from '@/lib/design/store'
import { STORE_SETTINGS_TAG } from '@/lib/store-settings'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

/** Removes demo goods and pictures from a shop that has its own products (lib/design-plans.ts). */
export async function GET(req: NextRequest) {
  const auth = authorizeCronRequest(process.env.CRON_SECRET, req.headers.get('authorization'))
  if (!auth.ok) {
    return NextResponse.json({ ok: false, error: auth.error }, { status: auth.status })
  }
  if (!(await isCronJobEnabled('design-plans'))) {
    return NextResponse.json({ ok: false, error: 'cron job disabled' }, { status: 503 })
  }
  const locked = await withCronLock('design-plans', async () => {
    try {
      const { published, removed } = await settlePlans()
      if (published.length > 0 || removed > 0) {
        revalidateTag(DESIGN_TAG, 'max')
        revalidateTag(STORE_SETTINGS_TAG, 'max')
      }
      for (const name of published) {
        void auditLog({
          userName: 'Cron',
          action: 'update',
          entity: 'design',
          details: `${getAdminDictionary('uk').design.published}: ${name}`,
        })
      }
      await recordCronRun('design-plans', 'ok')
      return NextResponse.json({ ok: true, published: published.length, removed })
    } catch (e) {
      await recordCronRun('design-plans', 'error', (e as Error).message)
      void reportError('cron.design-plans', e)
      return NextResponse.json({ ok: false, error: 'Внутрішня помилка' }, { status: 500 })
    }
  })
  if (!locked.acquired) {
    return NextResponse.json({ ok: false, error: 'cron job already running' }, { status: 409 })
  }
  return locked.result
}
