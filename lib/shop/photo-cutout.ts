import sharp from 'sharp'
import { nearestFrame, PHOTO_FRAMES, type PhotoFit, type PhotoFrame } from '@/lib/shop/photo-frame'

const MAX_SIDE = 1600
/** From here a grey pixel joined to the edge is background. */
const LIGHT = 226
/** The same for a shadow that reaches the edge of the photo. */
const SHADOW = 190
/** Free space around goods that were cut out. */
const MARGIN = 0.06

type Raw = { data: Buffer; width: number; height: number }

async function readRaw(image: Buffer): Promise<Raw> {
  const { data, info } = await sharp(image)
    .rotate()
    .resize(MAX_SIDE, MAX_SIDE, { fit: 'inside', withoutEnlargement: true })
    .ensureAlpha()
    .toColourspace('srgb')
    .raw()
    .toBuffer({ resolveWithObject: true })
  return { data, width: info.width, height: info.height }
}

/** Cuts off rows and columns where nothing is visible. */
function trimClear({ data, width, height }: Raw): Raw | null {
  let left = width, top = height, right = -1, bottom = -1
  for (let y = 0, i = 3; y < height; y++) {
    for (let x = 0; x < width; x++, i += 4) {
      if (data[i] < 24) continue
      if (x < left) left = x
      if (x > right) right = x
      if (y < top) top = y
      bottom = y
    }
  }
  if (right < left) return null
  const w = right - left + 1, h = bottom - top + 1
  if (w === width && h === height) return { data, width, height }
  const out = Buffer.allocUnsafe(w * h * 4)
  for (let y = 0; y < h; y++) {
    const from = ((top + y) * width + left) * 4
    data.copy(out, y * w * 4, from, from + w * 4)
  }
  return { data: out, width: w, height: h }
}

function darkest(d: Buffer, i: number): number {
  return Math.min(d[i], d[i + 1], d[i + 2])
}

/** White, light grey or already clear. A cream wall is not: its channels differ. */
function isBackground(d: Buffer, i: number): boolean {
  if (d[i + 3] < 24) return true
  const low = darkest(d, i)
  return low >= LIGHT && Math.max(d[i], d[i + 1], d[i + 2]) - low <= 12
}

function edgePixels({ width, height }: Raw): number[] {
  const edge: number[] = []
  for (let x = 0; x < width; x++) edge.push(x, (height - 1) * width + x)
  for (let y = 1; y < height - 1; y++) edge.push(y * width, y * width + width - 1)
  return edge
}

/**
 * Goods on a white sheet: most of the edge is white.
 * Everything white that is joined to the edge becomes clear, soft shadows stay as shadows. White
 * parts of the goods themselves are not joined to the edge and stay.
 */
function clearWhite(raw: Raw): boolean {
  const { data, width, height } = raw
  const edge = edgePixels(raw)
  const start = edge.filter((p) => isBackground(data, p * 4))
  if (start.length < edge.length * 0.6) return false

  const seen = new Uint8Array(width * height)
  const queue = new Int32Array(width * height)
  let end = 0
  for (const p of start) {
    if (!seen[p]) {
      seen[p] = 1
      queue[end++] = p
    }
  }
  const spread = (from: number, fits: (p: number, before: number) => boolean) => {
    const visit = (p: number, before: number) => {
      if (seen[p] || !fits(p, before)) return
      seen[p] = 1
      queue[end++] = p
    }
    for (let at = from; at < end; at++) {
      const p = queue[at], x = p % width
      if (x > 0) visit(p - 1, p)
      if (x < width - 1) visit(p + 1, p)
      if (p >= width) visit(p - width, p)
      if (p < width * (height - 1)) visit(p + width, p)
    }
  }
  spread(0, (p) => isBackground(data, p * 4))
  const sheet = end
  // Nearly everything gone: a white thing on white, better left alone.
  if (end > width * height * 0.95) return false

  // A wide shadow that runs out of the photo is darker than the sheet: it would end in a straight line.
  const soft = (p: number) => {
    const low = darkest(data, p * 4)
    return low >= SHADOW && Math.max(data[p * 4], data[p * 4 + 1], data[p * 4 + 2]) - low <= 30
  }
  for (const p of edge) {
    if (!seen[p] && soft(p)) {
      seen[p] = 1
      queue[end++] = p
    }
  }
  spread(sheet, (p, before) => soft(p) && Math.abs(darkest(data, p * 4) - darkest(data, before * 4)) <= 6)

  // The sheet is rarely pure white: what most of its edge looks like is fully clear.
  const levels = start.filter((p) => data[p * 4 + 3] >= 24).map((p) => darkest(data, p * 4)).sort((a, b) => a - b)
  const white = Math.min(242, (levels[Math.floor(levels.length * 0.15)] ?? 255) - 2)
  for (let at = 0; at < end; at++) {
    const i = queue[at] * 4
    if (data[i + 3] < 24) {
      data[i + 3] = 0
      continue
    }
    let shade = Math.max(0, white - darkest(data, i)) / white
    if (at >= sheet) {
      const x = queue[at] % width, y = Math.floor(queue[at] / width)
      shade *= Math.min(1, Math.min(x, y, width - 1 - x, height - 1 - y) / (Math.min(width, height) * 0.15))
    }
    data[i] = data[i + 1] = data[i + 2] = 0
    data[i + 3] = Math.round(shade * 255)
  }
  return true
}

export type PreparedPhoto = Raw & { cutout: boolean }

/** Photo without empty margins; `cutout` says that its background is clear. */
export async function preparePhoto(image: Buffer): Promise<PreparedPhoto | null> {
  const raw = trimClear(await readRaw(image))
  if (!raw) return null
  if (!clearWhite(raw)) return { ...raw, cutout: false }
  const goods = trimClear(raw)
  return goods && { ...goods, cutout: true }
}

/** The frame the big photo of a product page should have. */
export function frameOf(photo: PreparedPhoto): PhotoFrame {
  return photo.cutout ? '4x3' : nearestFrame(photo.width / photo.height)
}

/** A room fills the frame to its edges; goods cut out of white lie whole in the middle. */
export async function fitToFrame(photo: PreparedPhoto, frame: PhotoFit): Promise<Buffer> {
  const { width, height } = photo
  const image = sharp(photo.data, { raw: { width, height, channels: 4 } })
  if (frame === 'whole') {
    // Goods keep their white sheet: on a dark page dark goods would be lost.
    const margin = photo.cutout ? Math.round(Math.max(width, height) * MARGIN) : 0
    return image
      .flatten({ background: '#fff' })
      .extend({ left: margin, right: margin, top: margin, bottom: margin, background: '#fff' })
      .webp({ quality: 88 })
      .toBuffer()
  }
  const ratio = PHOTO_FRAMES[frame]
  if (photo.cutout) {
    const w = Math.round(Math.max(width, height * ratio) * (1 + MARGIN * 2)), h = Math.round(w / ratio)
    const left = Math.round((w - width) / 2), top = Math.round((h - height) / 2)
    return image
      .extend({ left, right: w - width - left, top, bottom: h - height - top, background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .webp({ quality: 88, alphaQuality: 90 })
      .toBuffer()
  }
  const w = Math.min(width, Math.round(height * ratio)), h = Math.min(height, Math.round(width / ratio))
  // Furniture stands on the floor: more is taken from the ceiling than from below.
  return image
    .extract({ left: Math.round((width - w) / 2), top: Math.round((height - h) * 0.65), width: w, height: h })
    .webp({ quality: 88 })
    .toBuffer()
}
