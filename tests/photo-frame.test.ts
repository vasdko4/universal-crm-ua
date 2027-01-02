import { describe, expect, it } from 'vitest'
import sharp from 'sharp'
import { fitToFrame, frameOf, preparePhoto } from '@/lib/shop/photo-cutout'
import { framedPhotoUrl, isPhotoFit, nearestFrame } from '@/lib/shop/photo-frame'

const box = (width: number, height: number, background: string) =>
  sharp({ create: { width, height, channels: 4, background } }).png().toBuffer()
const put = async (sheet: Buffer, parts: [Buffer, number, number][]) =>
  sharp(sheet).composite(parts.map(([input, left, top]) => ({ input, left, top }))).png().toBuffer()
const alphaAt = async (image: Buffer, fx: number, fy: number) => {
  const { data, info } = await sharp(image).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  return data[(Math.floor(fy * info.height) * info.width + Math.floor(fx * info.width)) * 4 + 3]
}

describe('photo frames', () => {
  it('picks the nearest frame', () => {
    expect([0.79, 1.33, 1.45, 1.75, 1.97].map(nearestFrame)).toEqual(['1x1', '4x3', '3x2', '16x9', '2x1'])
    expect([isPhotoFit('3x2'), isPhotoFit('whole'), isPhotoFit('toString'), isPhotoFit(null)]).toEqual([true, true, false, false])
  })

  it('addresses only photos kept by the shop', () => {
    expect(framedPhotoUrl('/uploads/products/a.webp', '3x2')).toContain('src=%2Fuploads%2Fproducts%2Fa.webp')
    expect(framedPhotoUrl('https://x.public.blob.vercel-storage.com/products/a.webp', '3x2')).toContain('f=3x2')
    for (const src of [null, '', '/images/demo/a.webp', '/products/a.webp', '/api/media?src=x', '/uploads/products/a.gif']) {
      expect(framedPhotoUrl(src, '3x2')).toBeNull()
    }
  })

  it('cuts the clear stripes of a room and fills the frame', async () => {
    const photo = await put(await box(400, 400, '#00000000'), [[await box(400, 240, '#8a6a4a'), 0, 80]])
    const ready = (await preparePhoto(photo))!
    expect([ready.width, ready.height, ready.cutout, frameOf(ready)]).toEqual([400, 234, false, '16x9'])
    const out = await fitToFrame(ready, '3x2')
    const { width, height } = await sharp(out).metadata()
    expect([width, height]).toEqual([351, 234])
    expect(await alphaAt(out, 0.01, 0.01)).toBe(255)
  })

  it('clears white around goods but keeps white inside them', async () => {
    const photo = await put(await box(300, 300, '#f4f4f4'), [
      [await box(160, 160, '#205040'), 70, 70],
      [await box(40, 40, '#ffffff'), 130, 130],
    ])
    const ready = (await preparePhoto(photo))!
    expect([ready.width, ready.height, ready.cutout, frameOf(ready)]).toEqual([160, 160, true, '4x3'])
    const out = await fitToFrame(ready, '3x2')
    expect([await alphaAt(out, 0.02, 0.5), await alphaAt(out, 0.5, 0.5)]).toEqual([0, 255])
  })

  it('gives a whole photo without empty margins, goods stay on white', async () => {
    const room = (await preparePhoto(await put(await box(400, 400, '#00000000'), [[await box(400, 200, '#8a6a4a'), 0, 100]])))!
    const whole = await sharp(await fitToFrame(room, 'whole')).metadata()
    expect([whole.width, whole.height]).toEqual([400, 194])
    const goods = (await preparePhoto(await put(await box(300, 300, '#ffffff'), [[await box(100, 100, '#205040'), 50, 50]])))!
    const { data, info } = await sharp(await fitToFrame(goods, 'whole')).raw().toBuffer({ resolveWithObject: true })
    expect([info.width, info.height, info.channels]).toEqual([112, 112, 3])
    expect(Math.min(data[0], data[1], data[2])).toBeGreaterThan(245)
  })

  it('shows a tall photo whole when the frame would cut the goods', async () => {
    const chair = await put(await box(400, 500, '#c8c4be'), [[await box(300, 480, '#7a3030'), 50, 10]])
    const { data, info } = await sharp(await fitToFrame((await preparePhoto(chair))!, '3x2')).raw().toBuffer({ resolveWithObject: true })
    expect([info.width, info.height]).toEqual([750, 500])
    const red = (x: number, y: number) => data[(y * info.width + x) * info.channels] - data[(y * info.width + x) * info.channels + 1]
    // Top and bottom of the chair are there, the wall goes on to both sides.
    expect([red(375, 14) > 50, red(375, 484) > 50]).toEqual([true, true])
    expect(Math.abs(data[0] - 0xc8)).toBeLessThan(8)
  })

  it('gives messengers a JPEG of 1200x630 on white', async () => {
    for (const [w, h] of [[400, 200], [200, 900], [1600, 300]]) {
      const photo = (await preparePhoto(await put(await box(1600, 1600, '#00000000'), [[await box(w, h, '#8a6a4a'), 0, 100]])))!
      const out = await fitToFrame(photo, 'share')
      const { width, height, format } = await sharp(out).metadata()
      expect([width, height, format]).toEqual([1200, 630, 'jpeg'])
      const { data } = await sharp(out).raw().toBuffer({ resolveWithObject: true })
      expect(Math.min(data[0], data[1], data[2])).toBeGreaterThan(245)
    }
  })

  it('leaves a cream room and a blank sheet alone', async () => {
    const room = await put(await box(300, 200, '#fbf0dc'), [[await box(100, 60, '#205040'), 100, 120]])
    expect((await preparePhoto(room))!.cutout).toBe(false)
    expect((await preparePhoto(await box(300, 200, '#ffffff')))!.cutout).toBe(false)
    expect(await preparePhoto(await box(30, 20, '#00000000'))).toBeNull()
  })
})
