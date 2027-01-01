import { describe, it, expect } from 'vitest'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import {
  DEMO_CATEGORIES, DEMO_IMAGES, DEMO_PRODUCTS, SEED_CATEGORIES, SEED_ORDER_NUMBERS, SEED_PRODUCTS, demoProductSlug,
} from '@/lib/demo-catalog'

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

describe('demo version of the setup wizard', () => {
  const seed = readFileSync('db/seed.sql', 'utf8')
  const line = (table: string, text: string) =>
    seed.split('\n').find((l) => l.startsWith(`INSERT INTO "${table}"`) && l.includes(`'${text}'`)) ?? ''

  it('the cleanup list matches db/seed.sql', () => {
    for (const p of SEED_PRODUCTS) {
      const row = line('products', p.sku)
      expect(row, p.sku).toContain(`'${p.nameUk}'`)
      expect(row, p.sku).toContain(`'${p.price}.00'`)
    }
    for (const c of SEED_CATEGORIES) expect(line('categories', c.slug), c.slug).toContain(`'${c.nameUk}'`)
    for (const n of SEED_ORDER_NUMBERS) expect(line('orders', n), n).not.toBe('')
    expect(seed.match(/INSERT INTO "(products|categories|orders)"/g)).toHaveLength(
      SEED_PRODUCTS.length + SEED_CATEGORIES.length + SEED_ORDER_NUMBERS.length,
    )
  })

  it('every demo picture exists and no page of the shop needs it', () => {
    const code = (dir: string): string[] =>
      readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
        e.isDirectory() ? code(`${dir}/${e.name}`) : /\.(tsx?|css)$/.test(e.name) ? [`${dir}/${e.name}`] : [],
      )
    const text = ['app', 'components', 'lib'].flatMap(code)
      .filter((f) => f !== 'lib/demo-catalog.ts')
      .map((f) => readFileSync(f, 'utf8')).join('\n')
    for (const image of DEMO_IMAGES) {
      expect(existsSync(`public${image}`), image).toBe(true)
      expect(text.includes(image), image).toBe(false)
    }
  })
})
