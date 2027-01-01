import { NextResponse, type NextRequest } from 'next/server'
import { csrfCheck } from '@/lib/api/csrf'
import { isRateLimited } from '@/lib/api/rate-limit'
import { readFont } from '@/lib/design/font-file'
import { addFont, listFonts, MAX_FONT_BYTES } from '@/lib/design/fonts'
import { getAdminUserWithWritePermission } from '@/lib/session'

const refuse = (error: string, status = 400) => NextResponse.json({ error }, { status })

/** Font for the constructor: what it is comes from the bytes, not from the name. */
export async function POST(req: NextRequest) {
  const csrf = csrfCheck(req)
  if (csrf) return csrf
  const admin = await getAdminUserWithWritePermission('design')
  if (!admin) return refuse('Доступ запрещён', 403)
  if (await isRateLimited('design-font', admin.id, 20, 60_000)) return refuse('Забагато запитів', 429)
  if (Number(req.headers.get('content-length')) > MAX_FONT_BYTES + 64 * 1024) return refuse('Файл шрифту більший за 2 МБ', 413)
  const file = (await req.formData().catch(() => null))?.get('file')
  if (!(file instanceof File)) return refuse('Файл не передан')
  if (file.size > MAX_FONT_BYTES) return refuse('Файл шрифту більший за 2 МБ', 413)
  const bytes = Buffer.from(await file.arrayBuffer())
  const font = readFont(bytes)
  if (!font) return refuse('Це не шрифт: потрібен файл WOFF2, WOFF, TTF або OTF')
  const name = file.name.replace(/\.\w+$/, '').replace(/[^\p{L}\p{N} ._-]/gu, '').trim().slice(0, 60) || 'Font'
  const id = await addFont(name, font, bytes)
  if (!id) return refuse('Шрифтів уже 12. Видаліть зайвий')
  return NextResponse.json({ id, fonts: await listFonts() })
}
