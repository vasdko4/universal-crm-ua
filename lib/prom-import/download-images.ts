import { createHash } from 'node:crypto'
import sharp from 'sharp'
import { buildAllowedImageUrl } from '@/lib/api/safe-image-url'
import { findStoredImage, getStorageSettings, putImageNamed, readStoredImage, storagePublicBase } from '@/lib/storage'

const MAX_BYTES = 8 * 1024 * 1024 // 8 MB
/** As of a photo uploaded by hand (app/api/admin/upload). */
const MAX_SIDE = 1600

/**
 * File name (without extension) made from the source address: importing the same
 * photo again gives the same file, not a copy. Prom names a photo
 * `<photo id>_w<width>_h<height>_<product name>.jpg`, and only the id matters.
 */
export function sourceFileBase(safeUrl: string): string {
  const { origin, pathname } = new URL(safeUrl)
  const promId = pathname.match(/^\/(\d+)_w\d+_h\d+_/)?.[1]
  const identity = promId ? `prom:${promId}` : origin + pathname
  // v2: trimmed, square, transparent-background processing. The new prefix
  // makes a re-import regenerate photos stored by the old pipeline instead
  // of returning the existing file untouched; dedup within v2 is unchanged.
  return `src2-${createHash('sha256').update(identity).digest('hex').slice(0, 32)}`
}

/**
 * Marketplace photos often carry wide white margins (a narrow sofa centred
 * on a tall white canvas), so in a square card/gallery the product looks
 * small with empty or blurred sides. Trim the uniform border, then pad to
 * a square with transparency: the product fills the frame and the card
 * background shows through instead of a white box.
 *
 * Trimming is conservative: a small threshold against the corner colour,
 * and the result is rejected when it would leave a sliver (a nearly blank
 * or one-colour image), falling back to the untrimmed photo. Interior
 * photos without uniform borders pass through essentially unchanged apart
 * from the transparent square padding.
 */
export async function processImportedImage(buffer: Buffer): Promise<Buffer> {
  const rotated = await sharp(buffer)
    .rotate()
    .resize(MAX_SIDE, MAX_SIDE, { fit: 'inside', withoutEnlargement: true })
    .ensureAlpha()
    .png()
    .toBuffer()
  const meta = await sharp(rotated).metadata()
  const origW = meta.width ?? 0
  const origH = meta.height ?? 0
  if (!origW || !origH) return sharp(rotated).webp({ quality: 85, alphaQuality: 100 }).toBuffer()

  let trimmed = rotated
  try {
    // Only near-white margins are trimmed. A uniform interior wall must not
    // be cropped away just because it is one colour.
    const corner = await sharp(rotated).extract({ left: 0, top: 0, width: 1, height: 1 }).raw().toBuffer()
    const nearWhite = corner[0] >= 240 && corner[1] >= 240 && corner[2] >= 240
    const candidate = nearWhite ? await sharp(rotated).trim({ threshold: 16 }).png().toBuffer() : rotated
    const cm = await sharp(candidate).metadata()
    const cw = cm.width ?? 0
    const ch = cm.height ?? 0
    // Keep the trim only when a real picture remains: at least 32px on each
    // side and at least 2% of the original area. A narrow product is fine;
    // a blank frame trimmed to a line is not.
    if (cw >= 32 && ch >= 32 && cw * ch >= origW * origH * 0.02) trimmed = candidate
  } catch {
    /* trim is best-effort; keep the original */
  }

  const tm = await sharp(trimmed).metadata()
  const tw = tm.width ?? origW
  const th = tm.height ?? origH
  const side = Math.max(tw, th)
  const left = Math.floor((side - tw) / 2)
  const top = Math.floor((side - th) / 2)
  return sharp(trimmed)
    .extend({
      top,
      bottom: side - th - top,
      left,
      right: side - tw - left,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .webp({ quality: 85, alphaQuality: 100 })
    .toBuffer()
}

type Fingerprint = { width: number; height: number; pixels: Buffer }

async function fingerprint(image: Buffer): Promise<Fingerprint | null> {
  try {
    const { width = 0, height = 0 } = await sharp(image).metadata()
    const pixels = await sharp(image).flatten({ background: '#fff' }).resize(32, 32, { fit: 'fill' }).removeAlpha().toColourspace('srgb').raw().toBuffer()
    return { width, height, pixels }
  } catch {
    return null
  }
}

/** Same picture up to re-compression (stored photos are WebP of the original). */
function samePicture(a: Fingerprint, b: Fingerprint): boolean {
  if (a.width !== b.width || a.height !== b.height || a.pixels.length !== b.pixels.length) return false
  let diff = 0
  for (let i = 0; i < a.pixels.length; i++) diff += Math.abs(a.pixels[i] - b.pixels[i])
  return diff / a.pixels.length < 1.5
}

/**
 * Photos the product already has. Those imported before names were made from
 * the source address can only be recognised by the picture itself.
 */
function currentPhotos(urls: string[]) {
  let loaded: Promise<{ url: string; print: Fingerprint }[]> | null = null
  const load = async () => {
    const found: { url: string; print: Fingerprint }[] = []
    for (const url of urls) {
      const bytes = await readStoredImage(url)
      const print = bytes && (await fingerprint(bytes))
      if (print) found.push({ url, print })
    }
    return found
  }
  return async (image: Buffer): Promise<string | null> => {
    if (urls.length === 0) return null
    loaded ??= load()
    const known = await loaded
    const print = known.length > 0 ? await fingerprint(image) : null
    return (print && known.find((k) => samePicture(k.print, print))?.url) ?? null
  }
}

/**
 * Download a remote image, convert to WebP, and store it in the configured
 * photo storage (local disk / Vercel Blob / S3 bucket — lib/storage.ts).
 * Returns the stored URL or null on failure.
 * Remote URLs are never stored — files must live in our storage.
 */
export async function downloadImageLocally(
  remoteUrl: string,
  findCurrent: (image: Buffer) => Promise<string | null> = async () => null,
): Promise<string | null> {
  // SSRF guard: only allow-listed image hosts (Prom CDN, Vercel blob) —
  // the raw URL never reaches fetch; the rebuilt URL is a literal origin
  // plus a sanitized path, https-only, no credentials or ports.
  const safeUrl = buildAllowedImageUrl(remoteUrl)
  if (!safeUrl) return null

  const base = sourceFileBase(safeUrl)
  const stored = await findStoredImage(`${base}${/\.gif$/i.test(new URL(safeUrl).pathname) ? '.gif' : '.webp'}`)
  if (stored) return stored
  
  try {
    const res = await fetch(safeUrl, {
      // Covers the body as well: a server that goes silent halfway must not hold the import.
      signal: AbortSignal.timeout(30_000),
      // Never follow redirects: a 3xx to an internal host would bypass the
      // allow-list above. Redirects land in !res.ok below and are skipped.
      redirect: 'manual',
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; PowerFox/1.0)' },
    })
    if (!res.ok) return null
    
    const contentType = res.headers.get('content-type') || ''
    if (!contentType.startsWith('image/')) return null
    
    // Stream the body with a running size cap instead of buffering the
    // whole response first: a hostile server could otherwise exhaust memory
    // before the 8 MB check ever ran.
    const body = res.body
    if (!body) return null
    const reader = body.getReader()
    const chunks: Uint8Array[] = []
    let total = 0
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      total += value.byteLength
      if (total > MAX_BYTES) {
        await reader.cancel()
        return null
      }
      chunks.push(value)
    }
    const buffer = Buffer.concat(chunks)
    if (buffer.length === 0) return null

    // Skip conversion for GIFs (animated) — keep as-is
    const isGif = contentType.includes('gif')

    const fileName = `${base}.${isGif ? 'gif' : 'webp'}`

    if (isGif) {
      const current = await findCurrent(buffer)
      if (current) return current
      return await putImageNamed(buffer, fileName, 'image/gif')
    }
    const webpBuffer = await processImportedImage(buffer)
    // Recognise an already-stored copy by the *processed* picture: a photo
    // stored by the old pipeline (untrimmed, white margins) no longer
    // matches, so a re-import regenerates it instead of keeping the old one.
    const current = await findCurrent(webpBuffer)
    if (current) return current
    const url = await putImageNamed(webpBuffer, fileName, 'image/webp')

    // Generate 400px thumbnail for product cards — avoids on-the-fly
    // Next.js resize on first page load (major speedup for catalog).
    // Best-effort: cards fall back to the original when it is missing.
    // Made from the processed square so the thumb keeps the transparency.
    try {
      const thumbName = fileName.replace(/\.webp$/, '-thumb.webp')
      const thumbBuffer = await sharp(webpBuffer)
        .resize(400, 400, { fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 75, alphaQuality: 100 })
        .toBuffer()
      await putImageNamed(thumbBuffer, thumbName, 'image/webp')
    } catch {
      /* thumbnail is optional */
    }

    return url
  } catch {
    return null
  }
}

/**
 * Download multiple images, preserving order. Failed downloads are skipped.
 * `current` are the photos the product has now; the same picture is not stored twice.
 */
export async function downloadImagesLocally(urls: string[], current: string[] = []): Promise<string[]> {
  const findCurrent = currentPhotos(current)
  const results: string[] = []
  const ownBase = storagePublicBase(await getStorageSettings())
  for (const url of urls) {
    if (!url) continue
    // Already in our storage (local disk or own S3 bucket) — keep as-is
    if (url.startsWith('/uploads/') || (ownBase && url.startsWith(`${ownBase}/`))) {
      results.push(url)
      continue
    }
    const local = await downloadImageLocally(url, findCurrent)
    if (local) results.push(local)
  }
  return results
}
