import { describe, expect, it, vi } from 'vitest'
import sharp from 'sharp'

vi.mock('server-only', () => ({}))
const pictures = vi.hoisted(() => new Map<string, Buffer>())
vi.mock('@/lib/shop/photo-source', () => ({ readShopPhoto: async (src: string) => pictures.get(src) ?? null }))

import { themeColors } from '@/lib/design/theme'
import { appIcon } from '@/lib/shop/app-icon'
import { appIconUrl } from '@/lib/shop/app-icon-url'
import { TEMPLATES } from '@/lib/shop/templates'

const paint = (width: number, height: number) => sharp({ create: { width, height, channels: 4, background: '#cc0000' } }).png().toBuffer()
const pixel = async (icon: Buffer, x: number, y: number) => [...(await sharp(icon).extract({ left: x, top: y, width: 1, height: 1 }).removeAlpha().raw().toBuffer())]

describe('icon of the installed shop', () => {
  it('is square and keeps the picture inside the circle Android cuts', async () => {
    pictures.set('/uploads/f.png', await paint(64, 64))
    const plain = (await appIcon('/uploads/f.png', null, 192, false))!
    const masked = (await appIcon('/uploads/f.png', null, 192, true))!
    expect(await sharp(masked).metadata()).toMatchObject({ width: 192, height: 192, format: 'png' })
    expect(await pixel(plain, 2, 2)).toEqual([204, 0, 0])
    expect(await pixel(masked, 2, 2)).toEqual([255, 255, 255])
    expect(await pixel(masked, 96, 96)).toEqual([204, 0, 0])
  })

  it('takes a square logo when the favicon cannot be read, never a wide one', async () => {
    pictures.set('/uploads/f.ico', Buffer.from('not a picture'))
    pictures.set('/uploads/square.png', await paint(100, 90))
    pictures.set('/uploads/wide.png', await paint(400, 100))
    expect(await appIcon('/uploads/f.ico', '/uploads/square.png', 192, false)).not.toBeNull()
    expect(await appIcon('/uploads/f.ico', '/uploads/wide.png', 192, false)).toBeNull()
    expect(await appIcon(null, null, 192, false)).toBeNull()
  })

  it('has a new address with a new favicon', () => {
    expect(appIconUrl(192, 'a.png|')).not.toBe(appIconUrl(192, 'b.png|'))
  })
})

describe('colours outside the page', () => {
  it('are plain hex for every template and follow the constructor', () => {
    for (const t of TEMPLATES) {
      const { background, primary } = themeColors(t, {})
      expect(background).toMatch(/^#[0-9a-f]{6}$/)
      expect(primary).toMatch(/^#[0-9a-f]{6}$/)
    }
    expect(themeColors(TEMPLATES[0], { background: '#102030' }).background).toBe('#102030')
  })
})
