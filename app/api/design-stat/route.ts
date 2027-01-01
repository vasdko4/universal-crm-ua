import { NextResponse, type NextRequest } from 'next/server'
import { detectBot } from '@/lib/analytics/visitor'
import { csrfCheck } from '@/lib/api/csrf'
import { readJson } from '@/lib/api/helpers'
import { clientIp, isRateLimited } from '@/lib/api/rate-limit'
import { cleanIds, countBlocks } from '@/lib/design/clicks'
import { CATALOG_BANNER } from '@/lib/design/shop-fields'
import { readShownDesign } from '@/lib/design/store'

export const dynamic = 'force-dynamic'

/** Blocks seen and pressed during one visit of a page. Ids the design does not have are dropped. */
export async function POST(req: NextRequest) {
  const csrf = csrfCheck(req)
  if (csrf) return csrf
  if (await isRateLimited('design-stat', clientIp(req), 60, 60_000)) return new NextResponse(null, { status: 429 })
  const body = await readJson<{ seen?: unknown; pressed?: unknown }>(req)
  if (detectBot(req.headers.get('user-agent')).isBot) return new NextResponse(null, { status: 204 })
  try {
    const { config } = await readShownDesign()
    const known = new Set([CATALOG_BANNER, ...[config.blocks ?? [], ...Object.values(config.pages)].flat().map((b) => b.id)])
    const own = (raw: unknown) => cleanIds(raw).filter((id) => known.has(id))
    await countBlocks(own(body?.seen), own(body?.pressed))
  } catch (e) {
    // Statistics never break the shop.
    console.error('[design-stat]', (e as Error).message)
  }
  return new NextResponse(null, { status: 204 })
}
