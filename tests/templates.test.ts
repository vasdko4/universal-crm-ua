import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { TEMPLATES, TEMPLATE_IDS, isTemplateId, getTemplate, isDarkTemplate } from '@/lib/shop/templates'
import { templateHeroCopy } from '@/lib/shop/template-copy'
import { onWhiteSheet } from '@/lib/shop/white-sheet'
import { photoShape } from '@/components/shop/photo-fill'
import { CATEGORY_COLUMNS, HOME_SECTION_ORDER, balancedColumns, homeRowSize, homeSectionOrder, endCategories, unseenFirst } from '@/lib/shop/home-layout'
import { templateLayout } from '@/lib/shop/template-layouts'
import { pickHeroProducts } from '@/lib/shop/hero-products'

const NICHE_IDS = [
  'cosmetics', 'fashion', 'electronics', 'autoparts', 'food', 'sneakers',
  'pharmacy', 'sport', 'toys', 'autochem', 'tea', 'books',
  'plumbing', 'home', 'furniture', 'tools', 'pets', 'flowers',
  'jewelry', 'gifts', 'garden', 'gaming', 'stationery', 'hobby',
  'appliances', 'moto', 'bikes', 'music', 'optics', 'fishing',
]

describe('storefront templates', () => {
  it('has at least 7 templates including 3 premium', () => {
    expect(TEMPLATES.length).toBeGreaterThanOrEqual(7)
    expect(TEMPLATES.filter((t) => t.premium).length).toBeGreaterThanOrEqual(3)
  })

  it('has unique ids', () => {
    expect(new Set(TEMPLATE_IDS).size).toBe(TEMPLATE_IDS.length)
  })

  it('every template defines a style and swatches', () => {
    for (const t of TEMPLATES) {
      expect(Object.keys(HOME_SECTION_ORDER)).toContain(t.style)
      expect(t.swatches.bg).toBeTruthy()
      expect(t.swatches.primary).toBeTruthy()
      expect(t.name).toBeTruthy()
    }
  })

  it('validates template ids', () => {
    expect(isTemplateId('classic')).toBe(true)
    expect(isTemplateId('marketplace')).toBe(true)
    expect(isTemplateId('nope')).toBe(false)
  })

  it('getTemplate falls back to classic', () => {
    expect(getTemplate('boutique').id).toBe('boutique')
    expect(getTemplate('unknown').id).toBe('classic')
  })

  it('has all 30 niche themes with uk/ru names, descriptions and oklch swatches', () => {
    const oklch = /^oklch\([\d.]+ [\d.]+ [\d.]+\)$/
    for (const id of NICHE_IDS) {
      expect(isTemplateId(id)).toBe(true)
      const tpl = getTemplate(id)
      expect(tpl.niche).toBe(true)
      expect(tpl.name).toBeTruthy()
      expect(tpl.nameRu).toBeTruthy()
      expect(tpl.description).toBeTruthy()
      expect(tpl.descriptionRu).toBeTruthy()
      for (const key of ['bg', 'card', 'primary', 'accent'] as const) {
        expect(tpl.swatches[key]).toMatch(oklch)
      }
    }
  })

  it('every niche theme has a matching [data-template] CSS block', () => {
    const css = readFileSync(join(__dirname, '..', 'app', 'globals.css'), 'utf8')
    for (const id of NICHE_IDS) {
      expect(css).toContain(`[data-template='${id}']`)
    }
  })
})

const root = join(__dirname, '..')
const globals = readFileSync(join(root, 'app', 'globals.css'), 'utf8')
const styles = readFileSync(join(root, 'app', '(shop)', 'shop-styles.css'), 'utf8')
const redesigned = TEMPLATES.filter((t) => t.id !== 'classic')

function palette(id: string): Record<string, string> {
  const block = globals.match(new RegExp(`body:has\\(\\[data-template='${id}'\\]\\) \\{([^}]*)\\}`))?.[1] ?? ''
  return Object.fromEntries([...block.matchAll(/--([\w-]+): ([^;]+);/g)].map((m) => [m[1], m[2]]))
}

/** WCAG relative luminance of an oklch() colour, clipped to sRGB. */
function luminance(color: string): number {
  const [l, c, h] = color.match(/[\d.]+/g)!.map(Number)
  const a = c * Math.cos((h * Math.PI) / 180)
  const b = c * Math.sin((h * Math.PI) / 180)
  const L = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const M = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const S = (l - 0.0894841775 * a - 1.291485548 * b) ** 3
  const clip = (x: number) => Math.min(1, Math.max(0, x))
  return (
    0.2126 * clip(4.0767416621 * L - 3.3077115913 * M + 0.2309699292 * S) +
    0.7152 * clip(-1.2684380046 * L + 2.6097574011 * M - 0.3413193965 * S) +
    0.0722 * clip(-0.0041960863 * L - 0.7034186147 * M + 1.707614701 * S)
  )
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

describe('template art directions', () => {
  it('keeps classic on its original look', () => {
    expect(getTemplate('classic').style).toBe('classic')
    expect(getTemplate('classic').fonts).toBeUndefined()
    // Every mention of classic in the style sheet excludes it.
    expect(styles.replaceAll(":not([data-style='classic'])", '')).not.toContain("[data-style='classic']")
  })

  it('gives every other template a style, fonts and texts in both languages', () => {
    for (const t of redesigned) {
      expect(t.style, t.id).not.toBe('classic')
      expect(styles, t.id).toContain(`[data-style='${t.style}'] {`)
      expect(t.fonts, t.id).toBeTruthy()
      for (const locale of ['uk', 'ru'] as const) {
        const copy = templateHeroCopy(t.id, locale)
        expect(copy?.badge && copy.title && copy.text, `${t.id} ${locale}`).toBeTruthy()
      }
    }
    expect(templateHeroCopy('classic', 'uk')).toBeNull()
  })

  it('passes the palette to dialogs and the mobile bar and matches the admin swatches', () => {
    for (const t of redesigned) {
      const p = palette(t.id)
      expect([p.background, p.card, p.primary, p.pop], t.id).toEqual([
        t.swatches.bg,
        t.swatches.card,
        t.swatches.primary,
        t.swatches.accent,
      ])
      expect(p.radius, t.id).toBe(t.radius)
    }
  })

  it('keeps text readable in every palette (WCAG AA)', () => {
    const pairs = [
      ['foreground', 'background'],
      ['card-foreground', 'card'],
      ['primary-foreground', 'primary'],
      ['primary', 'background'],
      ['primary', 'card'],
      ['muted-foreground', 'background'],
      ['muted-foreground', 'card'],
      ['muted-foreground', 'muted'],
      ['pop-foreground', 'pop'],
      ['deep-foreground', 'deep'],
      ['destructive-foreground', 'destructive'],
      ['success', 'card'],
    ]
    for (const t of redesigned) {
      const p = palette(t.id)
      for (const [text, surface] of pairs) {
        expect(contrast(p[text], p[surface]), `${t.id}: ${text} on ${surface}`).toBeGreaterThanOrEqual(4.5)
      }
    }
  })

  it('shows every home section in every style', () => {
    const base = [...HOME_SECTION_ORDER.classic].sort()
    for (const [style, order] of Object.entries(HOME_SECTION_ORDER)) {
      expect(new Set(order).size).toBe(order.length)
      expect(order.filter((id) => id !== 'spotlight').sort(), style).toEqual(base)
    }
    expect(homeRowSize('classic')).toBe(8)
    expect(homeRowSize('market')).toBe(6)
  })

  it('picks category columns without a ragged last row', () => {
    expect(balancedColumns(8, [3, 4, 5, 6])).toBe(4)
    expect(balancedColumns(12, [3, 4, 5, 6])).toBe(6)
    expect(balancedColumns(5, [3, 4, 5, 6])).toBe(5)
    expect(balancedColumns(8, CATEGORY_COLUMNS.market!)).toBe(8)
    expect(balancedColumns(7, [3, 4])).toBe(4)
    expect(balancedColumns(0, [3, 4])).toBe(1)
  })

  it('marks exactly the dark palettes as dark', () => {
    const css = readFileSync(join(process.cwd(), 'app/globals.css'), 'utf8')
    for (const t of TEMPLATES) {
      const start = css.indexOf(`[data-template='${t.id}']`)
      const block = css.slice(start, css.indexOf('}', start))
      expect(isDarkTemplate(t), t.id).toBe(block.includes('color-scheme: dark'))
    }
  })

  it('sets the sticky offset for every header', () => {
    const offsets = styles.slice(styles.indexOf('Desktop header height'))
    for (const t of redesigned) {
      expect(offsets, t.id).toContain(`[data-header='${templateLayout(t)!.header}']`)
    }
  })

  it('never repeats a layout: templates differ beyond colour', () => {
    expect(templateLayout(getTemplate('classic'))).toBeNull()
    const firstScreens = redesigned.map((t) => `${t.style}/${templateLayout(t)!.hero}`)
    expect(firstScreens.filter((x, i) => firstScreens.indexOf(x) !== i)).toEqual([])
    const combos = redesigned.map((t) => Object.values(templateLayout(t)!).join('/'))
    expect(combos.filter((x, i) => combos.indexOf(x) !== i)).toEqual([])
  })

  it('styles every product card layout', () => {
    for (const t of redesigned) {
      const { card } = templateLayout(t)!
      if (card !== 'base') expect(styles, t.id).toContain(`[data-card='${card}'] {`)
    }
  })

  it('moves the category tiles down when the first screen lists categories', () => {
    expect(homeSectionOrder('soft', 'panel')).toEqual(HOME_SECTION_ORDER.soft)
    const order = homeSectionOrder('soft', 'index')
    expect(order.indexOf('categories')).toBe(order.indexOf('popular') + 1)
    expect([...order].sort()).toEqual([...HOME_SECTION_ORDER.soft].sort())
  })
})

describe('first screen products', () => {
  const p = (id: number, name: string, image: string | null) => ({ id, name, image })

  it('never shows one photo twice', () => {
    const list = [p(1, 'Кабель USB', 'a.jpg'), p(2, 'Чохол', 'a.jpg'), p(3, 'Плівка', null), p(4, 'Лампа', 'b.jpg')]
    expect(pickHeroProducts(list, 4).map((x) => x.id)).toEqual([1, 4])
  })

  it('prefers different kinds of goods and fills up with similar ones', () => {
    const list = [p(1, 'Кабель USB-C', 'a'), p(2, 'Кабелі Lightning', 'b'), p(3, 'кабель HDMI', 'c'), p(4, 'Навушники', 'd')]
    expect(pickHeroProducts(list, 2).map((x) => x.id)).toEqual([1, 4])
    expect(pickHeroProducts(list, 4).map((x) => x.id)).toEqual([1, 4, 2, 3])
  })
})

describe('layout of an interior shop', () => {
  const cats = [{ id: 1, parentId: null }, { id: 2, parentId: 1 }, { id: 3, parentId: 1 }, { id: 4, parentId: null }]
  it('shows the last categories, or the top ones when there are too few', () => {
    expect(endCategories(cats).map((c) => c.id)).toEqual([2, 3, 4])
    expect(endCategories(cats.slice(0, 2)).map((c) => c.id)).toEqual([1])
  })
  it('puts goods already shown above last', () => {
    const list = [{ id: 1 }, { id: 2 }, { id: 3 }]
    expect(unseenFirst(list, [{ id: 1 }], 2)).toEqual([{ id: 2 }, { id: 3 }])
    expect(unseenFirst(list, list, 2)).toEqual([{ id: 1 }, { id: 2 }])
  })
  it('crops only what nobody can notice', () => {
    expect([photoShape(1.37, 4 / 3), photoShape(0.8, 4 / 3), photoShape(1.97, 4 / 3)]).toEqual(['near', 'tall', 'wide'])
  })
  it('knows goods on a white sheet from a room', () => {
    const photo = (edge: number, middle: number) =>
      Uint8Array.from({ length: 8 * 8 * 4 }, (_, i) => {
        const x = (i >> 2) % 8, y = i >> 5
        return i % 4 === 3 ? 255 : x === 0 || y === 0 || x === 7 || y === 7 ? edge : middle
      })
    expect([photo(252, 60), photo(200, 255)].map((rgba) => onWhiteSheet(rgba, 8, 8))).toEqual([true, false])
    // A cut out picture has no sheet of its own.
    expect(onWhiteSheet(new Uint8Array(8 * 8 * 4), 8, 8)).toBe(false)
  })
})

describe('category tiles', () => {
  it('fill the square tile with the photo', () => {
    const page = readFileSync('app/(shop)/page.tsx', 'utf8')
    const tile = page.slice(page.indexOf('tpl-cat-media'), page.indexOf('tpl-cat-label'))
    expect(tile).toContain('aspect-square')
    expect(tile).toContain('object-cover')
    const css = readFileSync('app/(shop)/shop-styles.css', 'utf8')
    for (const [, body] of css.matchAll(/\.tpl-cat-media\s*\{([^}]*)\}/g)) {
      // 3:2 belongs to the card layout whose photos are cut to the tile by /api/photo.
      expect(body).not.toMatch(/aspect-ratio:(?!\s*(1|3 \/ 2);)/)
    }
  })
})
