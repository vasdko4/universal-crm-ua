/** Shapes a photo may be asked for; few of them, so the cache stays small. */
export const PHOTO_FRAMES = { '1x1': 1, '4x3': 4 / 3, '3x2': 3 / 2, '16x9': 16 / 9, '2x1': 2 } as const
export type PhotoFrame = keyof typeof PHOTO_FRAMES
/** `whole`: nothing is cut but the empty margins. `share`: the picture of a link in a messenger. */
export type PhotoFit = PhotoFrame | 'whole' | 'share'

export function isPhotoFit(value: unknown): value is PhotoFit {
  return value === 'whole' || value === 'share' || (typeof value === 'string' && Object.hasOwn(PHOTO_FRAMES, value))
}

/** The frame that cuts the least of a photo with these proportions. */
export function nearestFrame(ratio: number): PhotoFrame {
  const loss = (frame: PhotoFrame) => Math.abs(Math.log(ratio / PHOTO_FRAMES[frame]))
  return (Object.keys(PHOTO_FRAMES) as PhotoFrame[]).reduce((best, frame) => (loss(frame) < loss(best) ? frame : best), '4x3')
}

/** Changes when photos are cut in another way: the answers are kept by browsers for a year. */
const VERSION = 2

/** Address of the photo fitted to a frame, or null for a file the shop does not keep itself. */
export function framedPhotoUrl(src: string | null | undefined, frame: PhotoFit): string | null {
  if (!src || !/\/products\/[^/?#]+\.(?:webp|jpe?g|png|avif)$/i.test(src)) return null
  if (!src.startsWith('/uploads/') && !src.startsWith('https://')) return null
  return `/api/photo?v=${VERSION}&f=${frame}&src=${encodeURIComponent(src)}`
}
