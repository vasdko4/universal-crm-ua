import 'server-only'
import { unstable_cache } from 'next/cache'
import { isOwnBlobUrl } from '@/lib/api/blob-url'
import { fetchAllowedImage } from '@/lib/api/proxy-image'
import { frameOf, preparePhoto } from '@/lib/shop/photo-cutout'
import type { PhotoFrame } from '@/lib/shop/photo-frame'
import { readStoredImage } from '@/lib/storage'

/** Bytes of a photo kept by the shop: on its disk, in its bucket or in Vercel Blob. */
export async function readShopPhoto(src: string): Promise<Buffer | null> {
  if (!isOwnBlobUrl(src)) return readStoredImage(src)
  const answer = await fetchAllowedImage(src)
  return answer.ok ? Buffer.from(answer.body) : null
}

// A failure throws, so it is not remembered.
const measure = unstable_cache(
  async (src: string): Promise<PhotoFrame> => {
    const image = await readShopPhoto(src)
    const photo = image && (await preparePhoto(image))
    if (!photo) throw new Error('photo is not available')
    return frameOf(photo)
  },
  ['photo-frame-1'],
)

/** Shape of the big photo on the product page, so that it is neither cut much nor framed by empty stripes. */
export async function photoFrame(src: string | null | undefined): Promise<PhotoFrame> {
  return src ? measure(src).catch(() => '4x3' as const) : '4x3'
}
