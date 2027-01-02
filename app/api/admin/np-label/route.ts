import { NextResponse, type NextRequest } from 'next/server'
import { eq, inArray } from 'drizzle-orm'
import { db } from '@/lib/db'
import { deliveryMethods, orders } from '@/lib/db/schema'
import { getAdminUserWithPermission } from '@/lib/session'
import { NP_LABELS_PER_PDF, isNovaPoshtaOrder, novaPoshtaPrintUrlMany } from '@/lib/delivery/ttn'
import { parsePositiveInt } from '@/lib/api/helpers'
import { decryptSecret } from '@/lib/secrets'
import { isRateLimited } from '@/lib/api/rate-limit'

/**
 * Proxies Nova Poshta printDocument PDF so the API key never lands in the
 * browser URL / history (the NP print URL embeds apiKey as a path segment).
 */
export async function GET(req: NextRequest) {
  const me = await getAdminUserWithPermission('orders')
  if (!me) return new NextResponse('Unauthorized', { status: 401 })
  if (await isRateLimited('admin-np-label', me.id, 60, 60_000)) {
    return new NextResponse('Too many requests', { status: 429 })
  }

  // Single label (?orderId=) or bulk print (?orderIds=1,2,3, max 50).
  const idsParam = req.nextUrl.searchParams.get('orderIds')
  const ids = idsParam
    ? idsParam
        .split(',')
        .map((part) => parsePositiveInt(part.trim()))
        .filter((id): id is number => id != null)
    : [parsePositiveInt(req.nextUrl.searchParams.get('orderId') ?? '')].filter(
        (id): id is number => id != null,
      )
  if (ids.length === 0) return new NextResponse('Bad orderId', { status: 400 })
  if (ids.length > NP_LABELS_PER_PDF) return new NextResponse(`Max ${NP_LABELS_PER_PDF} labels per file`, { status: 400 })

  const rows = await db.select().from(orders).where(inArray(orders.id, ids))
  // A Ukrposhta barcode among them makes Nova Poshta refuse the whole file.
  const byId = new Map(rows.filter((row) => isNovaPoshtaOrder(row.deliveryMethod)).map((row) => [row.id, row]))
  const ttns = ids
    .map((id) => (byId.get(id)?.trackingNumber || '').trim().replace(/[^A-Za-z0-9_-]/g, '').slice(0, 32))
    .filter(Boolean)
  if (ttns.length === 0) return new NextResponse('No TTN', { status: 404 })

  const [row] = await db
    .select()
    .from(deliveryMethods)
    .where(eq(deliveryMethods.code, 'nova_poshta'))
    .limit(1)
  const cfg = ((row?.config as Record<string, string>) ?? {}) as Record<string, string>
  const apiKey = (decryptSecret(cfg.apiKey) || process.env.NOVA_POSHTA_API_KEY || '').trim()
  if (!apiKey) return new NextResponse('No API key', { status: 400 })

  const upstream = await fetch(novaPoshtaPrintUrlMany(apiKey, ttns), {
    redirect: 'follow',
    signal: AbortSignal.timeout(20_000),
  })
  const pdf = upstream.ok ? Buffer.from(await upstream.arrayBuffer()) : null
  // Nova Poshta answers 200 with a page of text for a deleted waybill or a wrong key.
  if (!pdf?.subarray(0, 1024).includes('%PDF')) {
    return new NextResponse('Нова Пошта не повернула етикетку. Перевірте, чи накладна ще існує та чи діє ключ API.', {
      status: 502,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    })
  }

  // BUGFIX: never reflect the upstream Content-Type. This response is served
  // from the shop's own origin with `inline` disposition — if Nova Poshta
  // ever answered 200 with text/html (error page / compromised upstream),
  // that HTML would render in the admin's session (stored-XSS vector).
  // A shipping label is always a PDF; force it and add nosniff.
  return new NextResponse(new Uint8Array(pdf), {
    headers: {
      'Content-Type': 'application/pdf',
      'X-Content-Type-Options': 'nosniff',
      'Content-Disposition': `inline; filename="ttn-${ttns.length === 1 ? ttns[0] : `${ttns.length}-labels`}.pdf"`,
      'Cache-Control': 'private, no-store',
    },
  })
}
