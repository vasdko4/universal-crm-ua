import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { isPreviewValue, previewUrl } from '@/lib/design/preview'

const read = (p: string) => readFileSync(p, 'utf8')

// Shops run behind Cloudflare with "cache everything": the page made for one
// visitor is given to all. Whatever depends on the visitor is decided in the browser.
describe('pages a CDN may keep for everybody', () => {
  it('are made without reading the cookies of the visitor', () => {
    for (const file of ['components/shop/auth/phone-guard.tsx', 'app/(shop)/layout.tsx', 'app/(shop)/page.tsx', 'app/(shop)/catalog/page.tsx', 'app/(shop)/category/[slug]/page.tsx',
      'app/(shop)/product/[slug]/page.tsx', 'components/shop/catalog-view.tsx']) {
      expect(read(file), file).not.toMatch(/cookies\(\)|hasLocaleCookie|getSession\(/)
    }
  })

  it('the preview of the draft has a new address every time', () => {
    const value = () => new URL(previewUrl('/ru/catalog'), 'https://shop.test').searchParams.get('design-preview')
    const [a, b] = [value(), value()]
    expect(a).not.toBe(b)
    expect(isPreviewValue(a)).toBe(true)
    // Without https the browser has no crypto.randomUUID, and the constructor did not open.
    expect(read('lib/design/preview.ts')).not.toContain('crypto.randomUUID()')
    expect([null, '', 'a b', 'x'.repeat(41)].some(isPreviewValue)).toBe(false)
  })
})
