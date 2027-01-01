import { NextResponse, type NextRequest } from 'next/server'
import { authorizeCronRequest } from '@/lib/cron-auth'
import { isCronJobEnabled, recordCronRun } from '@/lib/cron/store'
import { withCronLock } from '@/lib/cron/with-cron-lock'
import { reportError } from '@/lib/server-errors'
import { auditLog, fillAuditTemplate } from '@/lib/audit-log'
import { getAdminDictionary } from '@/lib/i18n/admin/dictionaries'
import { revalidateStorefront } from '@/lib/shop/cache'
import { runDemoCleanup } from '@/lib/demo-cleanup'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

/** Removes demo goods and pictures from a shop that has its own products (lib/demo-cleanup.ts). */
export async function GET(req: NextRequest) {
  const auth = authorizeCronRequest(process.env.CRON_SECRET, req.headers.get('authorization'))
  if (!auth.ok) {
    return NextResponse.json({ ok: false, error: auth.error }, { status: auth.status })
  }
  if (!(await isCronJobEnabled('demo-cleanup'))) {
    return NextResponse.json({ ok: false, error: 'cron job disabled' }, { status: 503 })
  }
  const locked = await withCronLock('demo-cleanup', async () => {
    try {
      const { products, images } = await runDemoCleanup()
      if (products.length > 0) {
        revalidateStorefront()
        void auditLog({
          userName: 'Cron',
          action: 'delete',
          entity: 'product',
          details: fillAuditTemplate(getAdminDictionary('uk').auditLog.productsPurged, {
            count: products.length,
            ids: products.join(', '),
          }),
        })
      }
      await recordCronRun('demo-cleanup', 'ok')
      return NextResponse.json({ ok: true, products: products.length, images })
    } catch (e) {
      await recordCronRun('demo-cleanup', 'error', (e as Error).message)
      void reportError('cron.demo-cleanup', e)
      return NextResponse.json({ ok: false, error: 'Внутрішня помилка' }, { status: 500 })
    }
  })
  if (!locked.acquired) {
    return NextResponse.json({ ok: false, error: 'cron job already running' }, { status: 409 })
  }
  return locked.result
}
