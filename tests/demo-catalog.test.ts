import { describe, it, expect } from 'vitest'
import { DEMO_CATEGORIES, DEMO_PRODUCTS, demoProductSlug } from '@/lib/demo-catalog'

describe('demo catalog', () => {
  it('every product has a DEMO- sku and a known category', () => {
    const slugs = new Set(DEMO_CATEGORIES.map((c) => c.slug))
    for (const product of DEMO_PRODUCTS) {
      expect(product.sku).toMatch(/^DEMO-/)
      expect(slugs.has(product.categorySlug)).toBe(true)
      expect(product.price).toBeGreaterThan(0)
      if (product.oldPrice != null) expect(product.oldPrice).toBeGreaterThan(product.price)
    }
  })

  it('slugs are stable and unique', () => {
    const slugs = DEMO_PRODUCTS.map((p) => demoProductSlug(p.sku))
    expect(new Set(slugs).size).toBe(slugs.length)
    expect(demoProductSlug('DEMO-001')).toBe('demo-001')
  })
})
