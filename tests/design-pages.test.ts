import { readFileSync } from 'node:fs'
import { describe, expect, it, vi } from 'vitest'
import { cleanIds } from '@/lib/design/clicks'
import { contrast } from '@/lib/design/color'
import { EMPTY_DESIGN, normalizeDesign } from '@/lib/design/config'
import { partsOf, type Values } from '@/lib/design/fields'
import { readFont } from '@/lib/design/font-file'
import { fontValue } from '@/lib/design/font-value'
import { letterFooter, letterLook, PLAIN_LETTER } from '@/lib/design/letter-look'
import { categoryPage, normalizePages, pageBlocks, pageKind } from '@/lib/design/pages'
import { activePlan, planProblem } from '@/lib/design/plan-days'
import { productParts, productTabs, SHOP_FIELDS, SHOP_GROUPS } from '@/lib/design/shop-fields'
import { normalizeTheme, themeCss, themeTemplate } from '@/lib/design/theme'
import { renderLetter } from '@/lib/reminders/letter'
import { templateFontCss } from '@/lib/shop/template-fonts'
import { getTemplate, TEMPLATES } from '@/lib/shop/templates'

// The build replaces these loaders; here any family is enough.
vi.mock('next/font/google', async () => {
  const names = [...readFileSync('lib/shop/template-fonts.ts', 'utf8').matchAll(/= ([A-Z]\w+)\(\{/g)].map((m) => m[1])
  return Object.fromEntries(names.map((name) => [name, () => ({ style: { fontFamily: `'${name}'` }, variable: '', className: '' })]))
})

const read = (path: string) => readFileSync(path, 'utf8')
const shop = (values: unknown) => normalizeDesign({ shop: values }).shop

describe('insides of the pages', () => {
  it('stay as they are until something is chosen', () => {
    expect(shop({})).toEqual(EMPTY_DESIGN.shop)
    expect(productParts(shop({}))).toEqual(['info', 'bought', 'related', 'recent'])
    expect(productTabs({} as Values)).toEqual(['description', 'specs', 'reviews', 'questions'])
  })

  it('keep the order and hide parts, whatever was sent', () => {
    const own = shop({ pdParts: ['related', '-recent', 'related', 'nope', 5], pdTabs: ['-description', '-specs', '-reviews', '-questions'] })
    expect(productParts(own)).toEqual(['related', 'info', 'bought'])
    expect(productTabs(own)).toEqual([])
    expect(shop({ pdParts: ['info', 'bought', 'related', 'recent'] }).pdParts).toEqual([])
    expect(partsOf([['a', ['a', 'a']]], null)).toEqual([{ id: 'a', hidden: false }])
  })

  it('every setting is read by the shop', () => {
    const source = ['app/(shop)/product/[slug]/page.tsx', 'app/(shop)/catalog/page.tsx', 'app/(shop)/category/[slug]/page.tsx', 'app/(shop)/checkout/page.tsx',
      'app/(shop)/account/(protected)/layout.tsx', 'components/shop/catalog-view.tsx', 'lib/design/letter-look.ts', 'lib/design/shop-fields.ts'].map(read).join('\n')
    for (const { key } of SHOP_FIELDS) expect(source, key).toMatch(new RegExp(`'${key}'|shop\\.${key}\\b`))
    const keys = SHOP_FIELDS.map((f) => f.key)
    expect(new Set(keys).size).toBe(keys.length)
    expect(SHOP_GROUPS.flatMap((g) => g.pages).every((p) => pageKind(p) !== 'home')).toBe(true)
  })
})

describe('blocks of one category', () => {
  const text = [{ type: 'text', id: 'a' }]
  it('win over those of its parent and of all categories', () => {
    const pages = normalizePages({ category: [{ type: 'faq' }], 'c:5': text, 'c:6': [], 'c:0': text, 'c:x': text })
    expect(Object.keys(pages).sort()).toEqual(['c:5', 'c:6', 'category'])
    const types = (...keys: Parameters<typeof pageBlocks>[1]) => pageBlocks(pages, keys)?.map((b) => b.type)
    expect(types(categoryPage(7), categoryPage(5), 'category')).toEqual(['content', 'text'])
    expect(types(categoryPage(7), 'category')).toEqual(['content', 'faq'])
    // A category emptied on purpose shows nothing extra.
    expect(types(categoryPage(6), 'category')).toEqual(['content'])
    expect(types('cart')).toBeUndefined()
  })

  it('checkout and account take only quiet blocks', () => {
    const list = [{ type: 'banner' }, { type: 'products' }, { type: 'html' }, { type: 'cta' }, { type: 'features' }, { type: 'faq' }]
    const pages = normalizePages({ checkout: list, account: list, cart: list })
    expect(pages.checkout.map((b) => b.type)).toEqual(['content', 'features', 'faq'])
    expect(pages.account.map((b) => b.type)).toEqual(['content', 'features', 'faq'])
    expect(pages.cart).toHaveLength(7)
  })
})

describe('designs by the calendar', () => {
  const noon = (day: string) => new Date(`${day}T10:00:00Z`)
  it('are shown on whole Kyiv days, the one that started last first', () => {
    const plans = [{ id: 1, from: '2026-12-01', to: '' }, { id: 2, from: '2026-12-20', to: '2027-01-10' }]
    expect(activePlan(plans, noon('2026-11-30'))).toBeNull()
    expect(activePlan(plans, noon('2026-12-10'))?.id).toBe(1)
    expect(activePlan(plans, new Date('2026-12-19T22:00:00Z'))?.id).toBe(2)
    expect(activePlan(plans, new Date('2026-12-19T21:59:00Z'))?.id).toBe(1)
    expect(activePlan(plans, noon('2027-01-11'))?.id).toBe(1)
  })
  it('refuses impossible days', () => {
    const now = noon('2027-01-01')
    expect(planProblem('2027-01-05', '', now)).toBeNull()
    expect(planProblem('2026-12-20', '2027-01-01', now)).toBeNull()
    expect(planProblem('', '', now)).toBe('dates')
    expect(planProblem('2027-02-05', '2027-02-01', now)).toBe('dates')
    expect(planProblem('2026-12-01', '2026-12-31', now)).toBe('past')
  })
})

describe('own fonts', () => {
  const font = (tables: string[]) => {
    const head = Buffer.alloc(12 + tables.length * 16 + 100)
    head.set([0, 1, 0, 0, 0, tables.length])
    tables.forEach((t, i) => head.write(t, 12 + i * 16, 'latin1'))
    return head
  }
  /** Flags of WOFF2 tables: cmap 0, glyf 10, loca 11, fvar 47. */
  const woff2 = (directory: number[], length = 200) => {
    const head = Buffer.alloc(200)
    head.write('wOF2', 0, 'latin1')
    head.writeUInt32BE(length, 8)
    head.writeUInt16BE(4, 12)
    head.set(directory, 48)
    return head
  }

  it('are recognised by their bytes', () => {
    expect(readFont(font(['cmap', 'glyf']))).toEqual({ format: 'ttf', variable: false })
    expect(readFont(font(['cmap', 'fvar', 'glyf']))).toEqual({ format: 'ttf', variable: true })
    expect(readFont(font(['glyf']))).toBeNull()
    expect(readFont(Buffer.from(`<svg onload=alert(1)>${' '.repeat(200)}`))).toBeNull()
    expect(readFont(Buffer.alloc(300))).toBeNull()
    expect(readFont(Buffer.from('wOF2'))).toBeNull()
  })

  it('tell a file with every weight, also inside WOFF2', () => {
    // cmap(len 5), glyf transformed (two lengths), loca transformed, last table.
    const start = [0, 5, 10, 0x81, 0x00, 7, 11, 4, 0]
    expect(readFont(woff2([...start, 47, 9]))).toEqual({ format: 'woff2', variable: true })
    expect(readFont(woff2([...start, 1, 9]))).toEqual({ format: 'woff2', variable: false })
    expect(readFont(woff2([...start, 47, 9], 999))).toBeNull()
  })

  it('go to the page only as a number', () => {
    const theme = normalizeTheme({ displayFont: fontValue({ id: 3, variable: true }), textFont: "own:3');}" })
    expect(theme).toEqual({ displayFont: 'own:3v' })
    const css = templateFontCss(themeTemplate(getTemplate('warm'), theme))!
    expect(css).toContain("@font-face{font-family:'own-3';src:url(/api/design-font/3);font-display:swap;font-weight:100 900}")
    expect(css).toContain("--font-display:'own-3'")
    expect(normalizeTheme({ buttons: 'own:3' })).toEqual({})
  })
})

describe('tablet', () => {
  it('comes after the phone rules and only between phone and computer', () => {
    const css = themeCss(getTemplate('warm'), normalizeTheme({ mbSpacing: '0.5', tbSpacing: '3', tbColumns: '4' }))
    expect(css.indexOf('(max-width:1023.98px){')).toBeLessThan(css.indexOf('(min-width:640px) and (max-width:1023.98px)'))
    expect(css).toContain('repeat(4,minmax(0,1fr))')
    expect(templateFontCss(getTemplate('warm'), 1, 1, 0.8)).toContain('(min-width:640px)')
    expect(templateFontCss(getTemplate('warm'))).not.toContain('@media')
  })
})

describe('letters', () => {
  const letter = { locale: 'uk', subject: 's', title: 't', intro: 'i', rows: [], button: { label: 'b', path: '/x' } } as const
  const base = { name: 'Shop', logoUrl: null, phone: null, siteUrl: 'https://shop.test' }

  it('do not change until asked, and the switch of the constructor returns them', () => {
    expect(letterLook(normalizeDesign({ shop: { ltColor: '#ff0000' } }), 'warm')).toEqual(PLAIN_LETTER)
    expect(letterLook(normalizeDesign({ off: true, shop: { ltOn: true } }), 'warm')).toEqual(PLAIN_LETTER)
    expect(renderLetter(letter, base, null)).toEqual(renderLetter(letter, { ...base, look: PLAIN_LETTER }, null))
  })

  it('are readable in the colours of every template', () => {
    for (const { id } of TEMPLATES) {
      const look = letterLook(normalizeDesign({ shop: { ltOn: true, ltHead: true } }), id)
      expect(look.button, id).toMatch(/^#[0-9a-f]{6}$/)
      expect(contrast(look.button, look.buttonText), id).toBeGreaterThanOrEqual(4.5)
      expect(contrast(look.button, '#ffffff'), id).toBeGreaterThanOrEqual(4.5)
      expect(renderLetter(letter, { ...base, look }, null).html).toContain(`background:${look.button}`)
    }
  })

  it('escape the words of the owner', () => {
    const look = letterLook(normalizeDesign({ shop: { ltOn: true, ltFooter: { uk: '<b>x</b>', ru: '' } } }), 'warm')
    expect(letterFooter(look, 'ru')).toBe('<b>x</b>')
    const { html } = renderLetter(letter, { ...base, look }, null)
    expect(html).toContain('&lt;b&gt;x')
    expect(html).not.toContain('<b>x')
  })
})

describe('statistics of blocks', () => {
  it('takes only ids of blocks, each once', () => {
    expect(cleanIds(['a1', 'a1', 'B', "x'", 5, null, 'ctbanner'])).toEqual(['a1', 'ctbanner'])
    expect(cleanIds('a')).toEqual([])
    expect(cleanIds(Array.from({ length: 500 }, (_, i) => `b${i}`))).toHaveLength(60)
  })
})
