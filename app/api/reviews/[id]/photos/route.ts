import { pool } from '@/lib/db'
import { csrfCheck } from '@/lib/api/csrf'
import { fail, ok, parsePositiveInt } from '@/lib/api/helpers'
import { detectImageKind } from '@/lib/api/image-kind'
import { clientIp, isRateLimited } from '@/lib/api/rate-limit'
import { isReviewUploadKey, MAX_REVIEW_PHOTOS } from '@/lib/shop/review-photos'
import { deleteImage, putImage } from '@/lib/storage'

const MAX_BYTES = 8 * 1024 * 1024
/** A phone photo is 12–50 MP; more is a decompression bomb. */
const MAX_PIXELS = 60_000_000

/**
 * One photo for a review that has just been sent and is not moderated yet. The
 * key comes from submitReview(). Stored bytes are always re-encoded, which also
 * drops the place and the phone model from the file.
 */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const csrf = csrfCheck(req)
  if (csrf) return csrf
  const id = parsePositiveInt((await params).id)
  if (id == null || !isReviewUploadKey(id, req.headers.get('x-review-key') ?? '')) return fail('forbidden', 403)
  if (await isRateLimited('review-photos', clientIp(req), 20, 600_000)) return fail('rate_limited', 429)
  if (Number(req.headers.get('content-length') ?? 0) > MAX_BYTES + 1024 * 1024) return fail('too_large', 413)

  const file = await req.formData().then((f) => f.get('file')).catch(() => null)
  if (!(file instanceof File)) return fail('no_file', 400)
  if (file.size > MAX_BYTES) return fail('too_large', 413)
  const body = Buffer.from(await file.arrayBuffer())
  if (!detectImageKind(body)) return fail('bad_format', 400)

  const open = `id = $1 AND status = 'pending' AND created_at > NOW() - INTERVAL '1 hour' AND jsonb_array_length(images) < ${MAX_REVIEW_PHOTOS}`
  const { rowCount } = await pool.query(`SELECT 1 FROM product_reviews WHERE ${open}`, [id])
  if (!rowCount) return fail('closed', 409)

  let webp: Buffer
  try {
    const { default: sharp } = await import('sharp')
    webp = await sharp(body, { limitInputPixels: MAX_PIXELS })
      .rotate()
      .resize(1600, 1600, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 80 })
      .toBuffer()
  } catch {
    return fail('bad_format', 400)
  }
  try {
    const url = await putImage(webp, '.webp', 'image/webp')
    const saved = await pool.query(
      `UPDATE product_reviews SET images = images || jsonb_build_array($2::text) WHERE ${open}`,
      [id, url],
    )
    if (!saved.rowCount) {
      await deleteImage(url).catch(() => {})
      return fail('closed', 409)
    }
    return ok({ url })
  } catch (e) {
    console.error('[review-photos] not saved:', (e as Error).message)
    return fail('not_saved', 500)
  }
}
