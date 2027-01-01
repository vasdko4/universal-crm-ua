import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { normalizeBlocks } from '@/lib/design/blocks'
import { codeCss, codeProblem, MAX_CODE } from '@/lib/design/code'
import { contrast } from '@/lib/design/color'
import { MAX_MENU, normalizeDesign } from '@/lib/design/config'
import { infoPage, normalizePages } from '@/lib/design/pages'
import { normalizeTheme, themeCss } from '@/lib/design/theme'
import { FOOTER, HEADER, MOBILE, TABLET, themeWheel } from '@/lib/design/theme-extra'
import { getTemplate, TEMPLATES } from '@/lib/shop/templates'
import { segmentTone, WHEEL_LOOKS } from '@/lib/shop/wheel-looks'

const read = (path: string) => readFileSync(path, 'utf8')

describe('code of the owner', () => {
  it('takes ordinary CSS as it is', () => {
    for (const css of [
      '.tpl-card { border: 2px solid var(--primary) }',
      '@media (width < 600px) { .a { color: red } }',
      '.a::before { content: "Sale: -20% } \\"" }',
      '.a { background: url(/uploads/a.webp) }',
      ".a { background: url('data:image/png;base64,AAAA//BB') }",
      '/* { " */ .a > .b { margin: 0 }',
    ]) {
      expect(codeProblem(css), css).toBeNull()
      expect(codeCss(css)).toBe(css)
    }
  })

  it('refuses broken code and other sites, however they are written', () => {
    for (const css of ['.a { color: red', '.a } .b {', '.a { content: "x }', '/* open', '.a{content:"a\nb"}']) expect(codeProblem(css), css).toBe('braces')
    for (const css of ['@import "/a.css";', '/* x */ @IMPORT "/a.css";', String.raw`@\69mport "/a.css";`]) expect(codeProblem(css), css).toBe('import')
    for (const css of [
      '.a{background:url(https://x.test/a)}', '.a{background:url("//x.test/a")}', String.raw`.a{background:\75rl(//x.test)}`,
      '.a{background:image-set("https://x.test/a" 1x)}', '.a{background:url(ht\ttps://x.test)}', '.a{background:url(/\t/x.test)}',
      '.a{background:url(data:text/html,x)}', '.a{background:url(javascript:x)}', '.a{--x:"/*";background:url(//x.test);--y:"*/"}',
    ]) expect(codeProblem(css), css).toBe('outside')
    expect(codeCss('.a { color: red')).toBe('')
  })

  it('is checked quickly however long the code is', () => {
    const start = performance.now()
    for (const css of [`url(${' '.repeat(MAX_CODE)}`, 'url(data:image/'.repeat(2000), `"${' '.repeat(MAX_CODE)}"`, '/*'.repeat(MAX_CODE / 2)]) codeProblem(css)
    expect(performance.now() - start).toBeLessThan(500)
  })

  it('cannot close the style element', () => {
    expect(codeCss('.a::before{content:"</style><script>"}')).not.toMatch(/<[/a-z!]/i)
  })

  it('is kept per template and cut to the limit', () => {
    const { codes } = normalizeDesign({ codes: { warm: 'x'.repeat(MAX_CODE + 5), nope: '.a{}', classic: ' ', forest: 5 } })
    expect(Object.keys(codes)).toEqual(['warm'])
    expect(codes.warm).toHaveLength(MAX_CODE)
  })
})

describe('blocks of other pages', () => {
  it('keep the page itself exactly once and only where it can be replaced let it go', () => {
    const pages = normalizePages({
      catalog: [{ type: 'text' }, { type: 'content', hidden: true }, { type: 'content' }, { type: 'hero' }],
      cart: [{ type: 'faq' }],
      [infoPage('sale')]: [{ type: 'content', hidden: true }, { type: 'banner' }],
      product: [{ type: 'content' }],
      'p:../x': [{ type: 'text' }],
      constructor: [{ type: 'text' }],
    })
    expect(Object.keys(pages).sort()).toEqual(['cart', 'catalog', 'p:sale'])
    expect(pages.catalog.map((b) => [b.type, b.hidden])).toEqual([['text', false], ['content', false]])
    expect(pages.cart.map((b) => b.type)).toEqual(['content', 'faq'])
    expect(pages['p:sale'][0].hidden).toBe(true)
  })

  it('do not put the page itself on the home page', () => {
    expect(normalizeBlocks([{ type: 'content' }, { type: 'text' }]).map((b) => b.type)).toEqual(['text'])
  })
})

describe('menu, header, footer and phone', () => {
  it('cleans own menu links', () => {
    const { menu } = normalizeDesign({ menu: [{ title: { uk: 'A', ru: '' }, link: 'javascript:alert(1)' }, ...Array.from({ length: 20 }, () => ({ link: '/catalog' }))] })
    expect(menu).toHaveLength(MAX_MENU)
    expect(menu[0].link).toBe('')
  })

  it('every setting of a select or switch changes something', () => {
    const layout = read('app/(shop)/layout.tsx')
    for (const field of [...HEADER, ...FOOTER, ...MOBILE, ...TABLET]) {
      const value = field.kind === 'switch' ? true : field.kind === 'number' ? field.max : field.kind === 'select' ? field.options[1][0] : { uk: 'x', ru: '' }
      const theme = normalizeTheme({ [field.key]: value })
      expect(Object.keys(theme), field.key).toEqual([field.key])
      if (field.key === 'mbTitle' || field.key === 'tbTitle') continue
      expect(themeCss(getTemplate('warm'), theme) !== '' || layout.includes(`'${field.key}'`), field.key).toBe(true)
    }
  })

  it('points only at classes the components have', () => {
    const all = Object.fromEntries([...HEADER, ...FOOTER, ...MOBILE, ...TABLET].map((f) => [f.key, f.kind === 'switch' ? true : f.kind === 'number' ? f.max : f.kind === 'select' ? f.options[1][0] : '']))
    const css = themeCss(getTemplate('warm'), normalizeTheme(all))
    const source = ['site-header', 'styled-header', 'site-footer', 'mobile-bottom-nav', 'contact-widget', 'product-card', 'blocks/parts', 'blocks/media-blocks']
      .map((f) => read(`components/shop/${f}.tsx`)).join('\n')
    for (const [, name] of css.matchAll(/\.((?:hd|mb|ft|tpl)-[a-z-]+)/g)) {
      if (name !== 'tpl-section') expect(source, name).toContain(name)
    }
    const headers = [read('components/shop/site-header.tsx'), read('components/shop/styled-header.tsx')]
    for (const name of ['hd-main', 'hd-top', 'hd-row', 'hd-logo', 'hd-catalog', 'hd-search', 'hd-actions', 'hd-phone', 'hd-hours', 'hd-note', 'hd-lang']) {
      for (const header of headers) expect(header, name).toContain(name)
    }
  })
})

describe('wheel', () => {
  it('is the one of the template until something is chosen', () => {
    for (const { id } of TEMPLATES) expect(themeWheel(WHEEL_LOOKS[id], {})).toEqual(WHEEL_LOOKS[id])
  })

  it('keeps own colours readable and neighbours different', () => {
    for (const theme of [{ whColor1: '#ffee00' }, { whColor1: '#ffee00', whColor2: '#102040' }, { whColor1: '#ffee00', whColor2: '#102040', whColor3: '#aa3344' }]) {
      const look = themeWheel(WHEEL_LOOKS.warm, normalizeTheme(theme))
      for (const tone of look.colors!) expect(contrast(tone.fill, tone.text)).toBeGreaterThanOrEqual(4.5)
      for (const count of [4, 5, 6, 7, 8, 9]) {
        const fills = Array.from({ length: count }, (_, i) => segmentTone(look.paint, i, count, look.colors).fill)
        fills.forEach((fill, i) => expect(fill).not.toBe(fills[(i + 1) % count]))
      }
    }
  })
})
