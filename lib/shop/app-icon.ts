import 'server-only'
import sharp from 'sharp'
import { readShopPhoto } from '@/lib/shop/photo-source'

/** A wider logo is a word: in a square it would be unreadable. */
const WIDEST = 1.5
/** Android cuts a maskable icon to a circle; only this part is always seen. */
const SAFE = 0.7

export async function squareIcon(picture: Buffer, size: number, maskable: boolean): Promise<Buffer> {
  const inner = maskable ? Math.round(size * SAFE) : size
  const edge = size - inner
  const before = Math.floor(edge / 2)
  return sharp(picture, { density: 300 })
    .resize(inner, inner, { fit: 'contain', background: '#ffffff' })
    .flatten({ background: '#ffffff' })
    .extend({ top: before, left: before, bottom: edge - before, right: edge - before, background: '#ffffff' })
    .png()
    .toBuffer()
}

/** The favicon of the shop, else its square logo. Null when there is neither, or it cannot be read. */
export async function appIcon(favicon: string | null | undefined, logo: string | null | undefined, size: number, maskable: boolean): Promise<Buffer | null> {
  for (const url of [favicon, logo]) {
    if (!url?.trim()) continue
    try {
      const picture = await readShopPhoto(url.trim())
      if (!picture) continue
      const { width = 0, height = 0 } = await sharp(picture).metadata()
      if (url === logo && Math.max(width / height, height / width) > WIDEST) continue
      return await squareIcon(picture, size, maskable)
    } catch {
      // Not a picture sharp can read (.ico): try the next one.
    }
  }
  return null
}
