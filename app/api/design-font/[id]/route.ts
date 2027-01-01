import { NextResponse } from 'next/server'
import { readFontFile } from '@/lib/design/fonts'

/** A font uploaded in the constructor. The file behind an id never changes, so browsers keep it for a year. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const font = /^[1-9]\d{0,8}$/.test(id) ? await readFontFile(Number(id)).catch(() => null) : null
  if (!font) return new NextResponse('Not found', { status: 404 })
  return new NextResponse(new Uint8Array(font.bytes), {
    headers: {
      'Content-Type': font.type,
      'Content-Length': String(font.bytes.length),
      'Cache-Control': 'public, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
    },
  })
}
