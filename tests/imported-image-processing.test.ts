import sharp from 'sharp'
import { describe, expect, it } from 'vitest'
import { processImportedImage, sourceFileBase } from '@/lib/prom-import/download-images'

/** Narrow product centred on a tall white canvas, like marketplace photos. */
const narrowOnWhite = () =>
  sharp({ create: { width: 600, height: 900, channels: 3, background: { r: 255, g: 255, b: 255 } } })
    .composite([
      { input: { create: { width: 240, height: 700, channels: 3, background: { r: 180, g: 90, b: 90 } } }, left: 180, top: 100 },
    ])
    .jpeg({ quality: 90 })
    .toBuffer()

async function cornerAlpha(buf: Buffer): Promise<number> {
  const { data, info } = await sharp(buf).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  return data[3] // alpha of the top-left pixel
}

async function opaqueShare(buf: Buffer): Promise<number> {
  const { data, info } = await sharp(buf).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  let opaque = 0
  for (let i = 3; i < data.length; i += info.channels) if (data[i] > 200) opaque++
  return opaque / (info.width * info.height)
}

describe('processImportedImage', () => {
  it('keeps a huge photo no larger than one uploaded by hand', async () => {
    const huge = await sharp({ create: { width: 3000, height: 2000, channels: 3, background: '#789' } }).jpeg().toBuffer()
    const { width, height } = await sharp(await processImportedImage(huge)).metadata()
    expect([width, height]).toEqual([1600, 1600])
  })

  it('trims white margins and pads to a transparent square', async () => {
    const out = await processImportedImage(await narrowOnWhite())
    const meta = await sharp(out).metadata()
    expect(meta.format).toBe('webp')
    expect(meta.width).toBe(meta.height)
    expect(meta.hasAlpha).toBe(true)
    // Corners are transparent padding, not white.
    expect(await cornerAlpha(out)).toBe(0)
    // The product (240x700 of the original 600x900 = 31% of the frame)
    // now fills most of the square's height: opaque share well above the
    // original share, roughly 240/700 = 34% of the square.
    const share = await opaqueShare(out)
    expect(share).toBeGreaterThan(0.28)
    expect(share).toBeLessThan(0.42)
    // Height is preserved (the product was not shrunk).
    expect(meta.height).toBeGreaterThanOrEqual(690)
    expect(meta.height).toBeLessThanOrEqual(720)
  })

  it('keeps an interior photo without white borders intact', async () => {
    const interior = await sharp({
      create: { width: 800, height: 500, channels: 3, background: { r: 120, g: 140, b: 160 } },
    })
      .composite([
        { input: { create: { width: 300, height: 200, channels: 3, background: { r: 60, g: 60, b: 60 } } }, left: 250, top: 150 },
      ])
      .jpeg({ quality: 90 })
      .toBuffer()
    const out = await processImportedImage(interior)
    const meta = await sharp(out).metadata()
    expect(meta.width).toBe(800)
    expect(meta.height).toBe(800)
    // The photo itself is fully opaque; only the square padding is clear.
    expect(await opaqueShare(out)).toBeCloseTo(500 / 800, 1)
  })

  it('does not trim a blank frame down to a sliver', async () => {
    const blank = await sharp({
      create: { width: 400, height: 300, channels: 3, background: { r: 255, g: 255, b: 255 } },
    })
      .jpeg()
      .toBuffer()
    const out = await processImportedImage(blank)
    const meta = await sharp(out).metadata()
    expect(meta.width).toBe(400)
    expect(meta.height).toBe(400)
  })
})

describe('sourceFileBase', () => {
  it('uses the v2 scheme so re-imports regenerate old photos', () => {
    expect(sourceFileBase('https://images.prom.ua/123_w2000_h2000_kurtka.jpg')).toMatch(/^src2-[0-9a-f]{32}$/)
    expect(sourceFileBase('https://content1.rozetka.com.ua/goods/images/original/702121307.jpg')).toMatch(
      /^src2-[0-9a-f]{32}$/,
    )
  })

  it('is stable for the same photo (dedup within v2)', () => {
    const a = sourceFileBase('https://images.prom.ua/123_w2000_h2000_kurtka.jpg')
    const b = sourceFileBase('https://images.prom.ua/123_w700_h500_inshe.jpg')
    expect(a).toBe(b)
  })
})
