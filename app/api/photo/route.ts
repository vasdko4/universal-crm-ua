import { NextResponse, type NextRequest } from 'next/server'
import { fitToFrame, preparePhoto } from '@/lib/shop/photo-cutout'
import { isPhotoFit } from '@/lib/shop/photo-frame'
import { readShopPhoto } from '@/lib/shop/photo-source'

const KEEP = 24
const AT_ONCE = 2
const MAX_WAITING = 120

// The optimizer asks for the same photo once per width: the last answers are kept for it.
const ready = new Map<string, Promise<Buffer | null>>()
let busy = 0
const waiting: (() => void)[] = []

async function make(src: string, frame: Parameters<typeof fitToFrame>[1]): Promise<Buffer | null> {
  // Pixels of a photo take ~10 MB, so a small server works on two of them at a time.
  if (busy >= AT_ONCE) await new Promise<void>((go) => waiting.push(go))
  else busy++
  try {
    const image = await readShopPhoto(src)
    const photo = image && (await preparePhoto(image))
    return photo ? await fitToFrame(photo, frame) : null
  } finally {
    const next = waiting.shift()
    if (next) next()
    else busy--
  }
}

/**
 * A photo of the shop without its empty margins, fitted to a frame: a room fills it, goods on
 * white lose the background. Only files the shop keeps itself and only a few shapes.
 */
export async function GET(req: NextRequest) {
  const src = req.nextUrl.searchParams.get('src') ?? ''
  const frame = req.nextUrl.searchParams.get('f')
  if (!src || !isPhotoFit(frame)) return new NextResponse('Bad request', { status: 400 })

  const key = `${frame} ${src}`
  let answer = ready.get(key)
  if (!answer) {
    if (waiting.length >= MAX_WAITING) return new NextResponse('Busy', { status: 503, headers: { 'Cache-Control': 'no-store' } })
    answer = make(src, frame).catch(() => null)
    ready.set(key, answer)
    if (ready.size > KEEP) ready.delete(ready.keys().next().value as string)
  }
  const image = await answer
  if (!image) {
    ready.delete(key)
    return new NextResponse('Not found', { status: 404, headers: { 'Cache-Control': 'no-store' } })
  }
  return new NextResponse(new Uint8Array(image), {
    headers: { 'Content-Type': frame === 'share' ? 'image/jpeg' : 'image/webp', 'Cache-Control': 'public, max-age=31536000, s-maxage=31536000, immutable' },
  })
}
