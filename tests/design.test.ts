import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { BLOCK_DEFS, fitsPage, isPlain, isSection, isShown, LOOK_FIELDS, MAX_BLOCKS, newBlock, normalizeBlocks, templateBlocks, type BlockType } from '@/lib/design/blocks'
import { contrast, inkOn, readable, toHex } from '@/lib/design/color'
import { BAR_FIELDS, EMPTY_DESIGN, isBarShown, normalizeDesign } from '@/lib/design/config'
import { cleanLink, inDates, reader, type Field } from '@/lib/design/fields'
import { COLOR_SETS, PRESETS, starterBlock } from '@/lib/design/presets'
import { adjustedColors, normalizeTheme, THEME_GROUPS, themeCss, themeLayout, themePalette, themeScheme, themeTemplate } from '@/lib/design/theme'
import { youtubeId } from '@/lib/design/video'
import { homeSectionOrder } from '@/lib/shop/home-layout'
import { templateLayout } from '@/lib/shop/template-layouts'
import { getTemplate, TEMPLATES } from '@/lib/shop/templates'

const ALL_FIELDS: Field[] = [
  ...THEME_GROUPS.flatMap((g) => g.fields), ...BAR_FIELDS, ...LOOK_FIELDS,
  ...Object.values(BLOCK_DEFS).flatMap((d) => [...d.fields, ...(d.item?.fields ?? [])]),
]

describe('an untouched design changes nothing', () => {
  it('adds no CSS and keeps layout, fonts and blocks of every template', () => {
    for (const t of TEMPLATES) {
      const layout = templateLayout(t)
      expect(themeCss(t, {}), t.id).toBe('')
      expect(themeLayout(t, {}), t.id).toEqual(layout)
      expect(themeTemplate(t, {}), t.id).toBe(t)
      const blocks = templateBlocks(t.style, layout?.hero)
      expect(blocks.map((b) => b.type), t.id).toEqual(['hero', ...homeSectionOrder(t.style, layout?.hero)])
      expect(blocks.every((b) => isPlain(b) && isShown(b, new Date())), t.id).toBe(true)
    }
    expect(normalizeDesign(null)).toEqual(EMPTY_DESIGN)
    expect(normalizeDesign({ themes: { warm: { radius: -1, header: '', hideStock: false } } })).toEqual(EMPTY_DESIGN)
  })

  it('knows a printed section for each ready-made block', () => {
    for (const [type, def] of Object.entries(BLOCK_DEFS)) {
      expect(isSection(type as BlockType), type).toBe(Boolean(def.builtin) && type !== 'hero' && type !== 'content')
    }
  })
})

describe('colours chosen by the owner stay readable', () => {
  const PAIRS = [
    ['foreground', 'background'], ['foreground', 'card'], ['primary-foreground', 'primary'], ['primary', 'background'], ['primary', 'card'],
    ['muted-foreground', 'background'], ['muted-foreground', 'card'], ['muted-foreground', 'muted'],
    ['destructive', 'card'], ['destructive-foreground', 'destructive'], ['success', 'card'],
    ['pop-foreground', 'pop'], ['pop', 'deep'], ['deep-foreground', 'deep'],
  ]
  const check = (palette: Record<string, string>, note: string) => {
    for (const [text, surface] of PAIRS) {
      if (palette[text] && palette[surface]) expect(contrast(palette[text], palette[surface]), `${note}: ${text} on ${surface}`).toBeGreaterThanOrEqual(4.5)
    }
  }

  it('on any template, for any colours', () => {
    const samples = ['#ffffff', '#000000', '#808080', '#ffff00', '#ff0000', '#0000ff', '#767676', '#39ff14', '#f5d0fe', '#1e3a2f']
    for (const t of TEMPLATES) {
      for (const [i, color] of samples.entries()) {
        const next = (n: number) => samples[(i + n) % samples.length]
        check(themePalette(t, { primary: color }), `${t.id} primary ${color}`)
        check(themePalette(t, { background: color }), `${t.id} background ${color}`)
        check(themePalette(t, { background: color, card: next(1), text: next(2), primary: next(3), deep: next(4), pop: next(5) }), `${t.id} all ${color}`)
      }
    }
  }, 30_000)

  it('reads a new primary on the surfaces the template keeps', () => {
    for (const t of TEMPLATES) {
      const { primary } = themePalette(t, { primary: '#ffe600' })
      expect(Math.min(contrast(primary, t.swatches.bg), contrast(primary, t.swatches.card)), t.id).toBeGreaterThanOrEqual(4.5)
    }
  })

  it('says which colour was moved and leaves a good one alone', () => {
    const warm = getTemplate('warm')
    expect(adjustedColors(warm, { primary: '#7a2e0e' })).toEqual({})
    expect(Object.keys(adjustedColors(warm, { primary: '#ffe600' }))).toEqual(['primary'])
    expect(readable('#123456', ['#ffffff'])).toBe('#123456')
    expect(inkOn('#000000')).toBe('#ffffff')
    expect(toHex('oklch(1 0 0)')).toBe('#ffffff')
  })

  it('keeps every ready colour set and switches to dark with a dark page', () => {
    for (const s of COLOR_SETS) expect(normalizeTheme(s.colors), s.id).toEqual(s.colors)
    const night = COLOR_SETS.find((s) => s.id === 'night')!.colors
    expect(themeScheme(getTemplate('warm'), night)).toBe('dark')
    expect(themeScheme(getTemplate('dark-tech'), { background: '#ffffff' })).toBe('light')
    expect(themeScheme(getTemplate('dark-tech'), {})).toBe('dark')
  })
})

describe('nothing harmful gets into a design', () => {
  it('drops code from the style sheet', () => {
    const evil = '</style><script>alert(1)</script>'
    const theme = normalizeTheme({ primary: evil, radius: evil, width: evil, header: evil, displayFont: evil, pattern: evil, other: evil })
    expect(theme).toEqual({})
    const everything = normalizeTheme(Object.fromEntries(THEME_GROUPS.flatMap((g) => g.fields).map((f) => [
      f.key, f.kind === 'color' ? '#336699' : f.kind === 'number' ? f.max : f.kind === 'switch' ? true : f.kind === 'select' ? f.options.at(-1)![0] : '',
    ])))
    for (const t of TEMPLATES) expect(themeCss(t, everything), t.id).not.toMatch(/<|undefined|NaN|null/)
  })

  it('lets only real links and pictures through', () => {
    expect(cleanLink('javascript:alert(1)')).toBe('')
    expect(cleanLink('//evil.example')).toBe('')
    expect(cleanLink(' /catalog?discount=1 ')).toBe('/catalog?discount=1')
    expect(cleanLink('#faq')).toBe('#faq')
    expect(cleanLink('tel:+380501112233')).toBe('tel:+380501112233')
    const [banner] = normalizeBlocks([{ type: 'banner', values: { image: 'data:text/html,x', link: 'javascript:1', height: 'huge', shade: 500 } }])
    expect(banner.values).toMatchObject({ image: '', link: '', height: 'm', shade: 90 })
  })

  it('repairs broken lists of blocks', () => {
    const many = Array.from({ length: 60 }, () => ({ id: 'same', type: 'text' }))
    const blocks = normalizeBlocks([{ type: 'nope' }, null, { type: 'hero' }, { type: 'hero' }, { type: 'toString' }, ...many])
    expect(blocks).toHaveLength(MAX_BLOCKS)
    expect(blocks.filter((b) => b.type === 'hero')).toHaveLength(1)
    expect(new Set(blocks.map((b) => b.id)).size).toBe(MAX_BLOCKS)
    expect(normalizeBlocks('x')).toEqual([])
    const again = normalizeBlocks(JSON.parse(JSON.stringify(blocks)))
    expect(again).toEqual(blocks)
  })

  it('takes the id only of a YouTube video', () => {
    for (const url of ['https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=5', 'https://youtu.be/dQw4w9WgXcQ?si=x', 'https://m.youtube.com/shorts/dQw4w9WgXcQ']) {
      expect(youtubeId(url)).toBe('dQw4w9WgXcQ')
    }
    for (const url of ['', 'dQw4w9WgXcQ', 'https://evil.example/watch?v=dQw4w9WgXcQ', 'https://youtube.com/watch?v=x"onload=']) expect(youtubeId(url)).toBeNull()
  })
})

describe('blocks', () => {
  it('follow the chosen days of Kyiv', () => {
    const at = (iso: string) => inDates('2027-03-01', '2027-03-02', new Date(iso))
    expect(at('2027-02-28T21:59:00Z')).toBe(false)
    expect(at('2027-02-28T22:00:00Z')).toBe(true)
    expect(at('2027-03-02T21:59:59Z')).toBe(true)
    expect(at('2027-03-02T22:00:01Z')).toBe(false)
    expect(isShown({ ...newBlock('text'), hidden: true }, new Date())).toBe(false)
    expect(isBarShown({ on: true, to: '2020-01-01' }, new Date())).toBe(false)
  })

  it('show the other language while a translation is missing', () => {
    const v = { title: { uk: 'Так', ru: ' ' } }
    expect(reader(v, 'ru').text('title')).toBe('Так')
    expect(reader(v, 'uk').text('nothing')).toBe('')
  })

  it('start from presets and starters that survive cleaning, in both languages', () => {
    const starters = (Object.keys(BLOCK_DEFS) as BlockType[]).filter((type) => fitsPage(type, 'home')).map(starterBlock)
    for (const list of [starters, ...PRESETS.map((p) => p.build())]) {
      expect(normalizeBlocks(list)).toEqual(list)
      for (const b of list) {
        for (const value of [b.values, ...b.items].flatMap((v) => Object.values(v))) {
          if (typeof value === 'object' && !Array.isArray(value)) expect(Boolean(value.uk), `${b.type}: ${JSON.stringify(value)}`).toBe(Boolean(value.ru))
        }
      }
    }
  })
})

describe('definitions', () => {
  it('name every setting in both languages', () => {
    for (const f of ALL_FIELDS) {
      const texts = [f.label, ...(f.hint ? [f.hint] : []), ...(f.kind === 'select' ? f.options.map(([, text]) => text) : [])]
      for (const text of texts) expect(text[0] && text[1], f.key).toBeTruthy()
      if (f.kind === 'number') expect(f.def >= f.min && f.def <= f.max, f.key).toBe(true)
    }
  })

  it('offer only header and card layouts the style sheet knows', () => {
    const css = readFileSync('app/(shop)/shop-styles.css', 'utf8')
    const layout = THEME_GROUPS.find((g) => g.id === 'layout')!.fields.find((f) => f.key === 'header')!
    for (const [id] of layout.kind === 'select' ? layout.options : []) if (id) expect(css).toContain(`[data-header='${id}']`)
  })
})
