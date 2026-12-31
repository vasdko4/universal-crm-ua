import { createHash } from 'node:crypto'
import sharp from 'sharp'
import { buildAllowedImageUrl } from '@/lib/api/safe-image-url'
import { findStoredImage, getStorageSettings, putImageNamed, readStoredImage, storagePublicBase } from '@/lib/storage'

const MAX_BYTES = 8 * 1024 * 1024 // 8 MB

/**
 * File name (without extension) made from the source address: importing the same
 * photo again gives the same file, not a copy. Prom names a photo
 * `<photo id>_w<width>_h<height>_<product name>.jpg`, and only the id matters.
 */
export function sourceFileBase(safeUrl: string): string {
  const { origin, pathname } = new URL(safeUrl)
  const promId = pathname.match(/^\/(\d+)_w\d+_h\d+_/)?.[1]
  const identity = promId ? `prom:${promId}` : origin + pathname
  return `src-${createHash('sha256').update(identity).digest('hex').slice(0, 32)}`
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
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 20000)
    
    const res = await fetch(safeUrl, {
      signal: controller.signal,
      // Never follow redirects: a 3xx to an internal host would bypass the
      // allow-list above. Redirects land in !res.ok below and are skipped.
      redirect: 'manual',
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; PowerFox/1.0)' },
    })
    clearTimeout(timeout)
    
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

    const current = await findCurrent(buffer)
    if (current) return current
    
    // Skip conversion for GIFs (animated) — keep as-is
    const isGif = contentType.includes('gif')
    
    const fileName = `${base}.${isGif ? 'gif' : 'webp'}`

    if (isGif) {
      return await putImageNamed(buffer, fileName, 'image/gif')
    }
    const webpBuffer = await sharp(buffer)
      .webp({ quality: 85 })
      .toBuffer()
    const url = await putImageNamed(webpBuffer, fileName, 'image/webp')

    // Generate 400px thumbnail for product cards — avoids on-the-fly
    // Next.js resize on first page load (major speedup for catalog).
    // Best-effort: cards fall back to the original when it is missing.
    try {
      const thumbName = fileName.replace(/\.webp$/, '-thumb.webp')
      const thumbBuffer = await sharp(buffer)
        .resize(400, 400, { fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 75 })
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
