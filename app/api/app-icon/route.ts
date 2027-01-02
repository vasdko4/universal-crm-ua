import { NextResponse, type NextRequest } from 'next/server'
import { appIcon } from '@/lib/shop/app-icon'
import { ICON_SIZES } from '@/lib/shop/app-icon-url'
import { getStoreSettingsInternal } from '@/lib/store-settings'

// Two sizes of two kinds of one shop; a new favicon has a new key.
const KEEP = 8
const ready = new Map<string, Promise<Buffer | null>>()

/** Icon of the installed shop, made from its own favicon or logo. Without them: the picture of the CRM. */
export async function GET(req: NextRequest) {
  const size = Number(req.nextUrl.searchParams.get('size'))
  if (!ICON_SIZES.some((s) => s === size)) return new NextResponse('Bad request', { status: 400 })
  const maskable = req.nextUrl.searchParams.get('maskable') === '1'
  const s = await getStoreSettingsInternal().catch(() => null)

  const key = JSON.stringify([size, maskable, s?.faviconUrl, s?.logoUrl])
  let answer = ready.get(key)
  if (!answer) {
    answer = appIcon(s?.faviconUrl, s?.logoUrl, size, maskable)
    ready.set(key, answer)
    if (ready.size > KEEP) ready.delete(ready.keys().next().value as string)
  }
  const icon = await answer
  if (!icon) {
    ready.delete(key)
    return new NextResponse(null, { status: 307, headers: { Location: `/icons/icon-${size}${maskable ? '-maskable' : ''}.png`, 'Cache-Control': 'no-store' } })
  }
  return new NextResponse(new Uint8Array(icon), { headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=86400' } })
}
