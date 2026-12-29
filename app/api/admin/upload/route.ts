import { type NextRequest, NextResponse } from 'next/server'
import { getAdminUser, staffTwoFactorSatisfied } from '@/lib/session'
import { canWrite } from '@/lib/permissions'
import { readJson } from '@/lib/api/helpers'
import { detectImageKind, extForImageKind, mimeForImageKind } from '@/lib/api/image-kind'
import { csrfCheck } from '@/lib/api/csrf'
import { isRateLimited } from '@/lib/api/rate-limit'
import { putImage, deleteImage, getStorageSettings, isS3Configured, ON_VERCEL } from '@/lib/storage'
import { registerMedia } from '@/lib/media'

const MAX_BYTES = 8 * 1024 * 1024 // 8 MB
const MAX_DIMENSION = 1600
const WEBP_QUALITY = 82


async function loadSharp(): Promise<(typeof import('sharp'))['default'] | null> {
  try {
    return (await import('sharp')).default
  } catch (error) {
    console.error('[upload] sharp unavailable, storing original image:', error)
    return null
  }
}

export async function POST(request: NextRequest) {
  // CSRF first (audit #5): cookie-authenticated admin handler.
  const csrf = csrfCheck(request)
  if (csrf) return csrf
  const admin = await getAdminUser()
  if (
    !admin ||
    !(await staffTwoFactorSatisfied(admin.id)) ||
    !(canWrite(admin.permissions, 'products') || canWrite(admin.permissions, 'settings'))
  ) {
    return NextResponse.json({ error: 'Доступ запрещён' }, { status: 403 })
  }
  if (await isRateLimited('admin-upload', admin.id, 30, 60_000)) {
    return NextResponse.json({ error: 'Забагато запитів' }, { status: 429 })
  }

  // Before parsing a multipart body, reject bodies that cannot possibly fit
  // the 8 MB file limit (content-length + framing overhead). App Router
  // route handlers have no built-in body limit, so without this the whole
  // upload is buffered by formData() before the file.size check runs.
  // Chunked bodies without content-length still hit the file.size check.
  const contentLength = Number(request.headers.get('content-length'))
  if (Number.isFinite(contentLength) && contentLength > MAX_BYTES + 2 * 1024 * 1024) {
    return NextResponse.json({ error: 'Файл больше 8 МБ' }, { status: 413 })
  }

  try {
    const formData = await request.formData()
    // Count limit: exactly one file per request — extra parts are rejected
    // instead of silently ignored, so a multi-file body cannot smuggle
    // unvalidated files past the single-file checks below.
    const files = formData.getAll('file')
    if (files.length > 1) {
      return NextResponse.json({ error: 'Можно загрузить только один файл за раз' }, { status: 400 })
    }
    const file = formData.get('file')

    if (!file || !(file instanceof File)) {
      return NextResponse.json({ error: 'Файл не передан' }, { status: 400 })
    }
    if (file.size > MAX_BYTES) {
      return NextResponse.json({ error: 'Файл больше 8 МБ' }, { status: 400 })
    }

    // On Vercel there is no writable disk: uploads need Vercel Blob or a
    // configured S3 bucket (Налаштування → Сховище фото).
    const storage = await getStorageSettings()
    const s3Ready = storage.driver === 's3' && isS3Configured(storage)
    if (ON_VERCEL && !process.env.BLOB_READ_WRITE_TOKEN && !s3Ready) {
      return NextResponse.json(
        {
          error:
            'Хранилище изображений не настроено. Подключите S3-бакет в админке ' +
            '(Налаштування → Сховище фото) или Vercel Blob к проекту.',
        },
        { status: 503 },
      )
    }

    let body: Buffer = Buffer.from(await file.arrayBuffer())
    const kind = detectImageKind(body)
    if (!kind) {
      return NextResponse.json(
        { error: 'Недопустимый формат. Разрешены JPG, PNG, WEBP, GIF, AVIF' },
        { status: 400 },
      )
    }

    let ext = extForImageKind(kind)
    let contentType = mimeForImageKind(kind)

    // GIF stays as-is (animation). Everything else is re-encoded to WebP so
    // the stored bytes come from sharp, not the attacker-supplied payload.
    if (kind !== 'gif') {
      const sharp = await loadSharp()
      if (!sharp) {
        return NextResponse.json(
          { error: 'Не удалось проверить изображение. Попробуйте другой файл.' },
          { status: 422 },
        )
      }
      try {
        const compressed = await sharp(body)
          .rotate()
          .resize(MAX_DIMENSION, MAX_DIMENSION, { fit: 'inside', withoutEnlargement: true })
          .webp({ quality: WEBP_QUALITY })
          .toBuffer()
        body = compressed
        ext = '.webp'
        contentType = 'image/webp'
      } catch (error) {
        console.error('[upload] compression failed:', error)
        return NextResponse.json(
          { error: 'Файл не является корректным изображением' },
          { status: 400 },
        )
      }
    }

    const url = await putImage(body, ext, contentType)
    await registerMedia(url)
    return NextResponse.json({ url })
  } catch (error) {
    console.error('[v0] upload error:', error)
    // The full error stays in the server log only: the message may carry
    // storage internals that must not reach the admin UI.
    return NextResponse.json({ error: 'Не удалось загрузить файл' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  const csrf = csrfCheck(request)
  if (csrf) return csrf
  const admin = await getAdminUser()
  if (
    !admin ||
    !(await staffTwoFactorSatisfied(admin.id)) ||
    !(canWrite(admin.permissions, 'products') || canWrite(admin.permissions, 'settings'))
  ) {
    return NextResponse.json({ error: 'Доступ запрещён' }, { status: 403 })
  }
  if (await isRateLimited('admin-upload', admin.id, 30, 60_000)) {
    return NextResponse.json({ error: 'Забагато запитів' }, { status: 429 })
  }

  try {
    const body = await readJson<{ url?: string }>(request)
    if (!body) {
      return NextResponse.json({ error: 'Некорректный JSON' }, { status: 400 })
    }
    const url = body.url
    if (!url) {
      return NextResponse.json({ error: 'URL не передан' }, { status: 400 })
    }
    await deleteImage(url)
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('[v0] delete error:', error)
    return NextResponse.json({ error: 'Не удалось удалить файл' }, { status: 500 })
  }
}
