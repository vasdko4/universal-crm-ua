import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { isFileDeleted } from '@/lib/deleted-files'
import { DEMO_IMAGES } from '@/lib/demo-catalog'
import { liveDatabase } from './helpers/live-db'

const live = await liveDatabase('democleanup_test')

describe.skipIf(!live.available)('demo goods leave a working shop', () => {
  let pool: typeof import('@/lib/db').pool
  let cleanup: typeof import('@/lib/demo-cleanup')
  let root: string

  beforeAll(async () => {
    pool = await live.create()
    cleanup = await import('@/lib/demo-cleanup')
  }, 30_000)
  afterAll(live.drop)

  beforeEach(async () => {
    await pool.query('TRUNCATE products, categories, product_category, orders, order_items, customers, articles, "user" CASCADE')
    await pool.query(readFileSync('db/seed.sql', 'utf8'))
    root = mkdtempSync(join(tmpdir(), 'demo-'))
    for (const image of [...DEMO_IMAGES, '/images/hero-sales.jpg']) {
      mkdirSync(dirname(join(root, 'public', image)), { recursive: true })
      writeFileSync(join(root, 'public', image), 'x')
    }
    vi.stubEnv('NODE_ENV', 'production')
    vi.stubEnv('VERCEL', '')
  })
  afterEach(() => {
    rmSync(root, { recursive: true, force: true })
  })

  const has = (image: string) => existsSync(join(root, 'public', image))
  const skus = async () => (await pool.query(`SELECT sku FROM products ORDER BY sku`)).rows.map((r) => r.sku)
  const own = () => pool.query(`INSERT INTO products (name_uk, sku, price, is_visible) VALUES ('Свій товар', 'MY-1', 10, true)`)
  const setUp = () => pool.query(`INSERT INTO "user" (id, name, email) VALUES ('u1', 'Owner', 'owner@example.com')`)
  const auto = () => cleanup.deleteDemoRows({ unusedOnly: true })

  it('keeps the demo while the shop has nothing else, even after an edit', async () => {
    await pool.query(`UPDATE products SET price = 1 WHERE sku = 'KEY-K2'`)
    expect(await auto()).toEqual([])
    expect(await skus()).toHaveLength(6)
  })

  it('removes it after the first own product, with categories and reviews', async () => {
    await own()
    expect(await auto()).toHaveLength(6)
    expect(await skus()).toEqual(['MY-1'])
    expect((await pool.query('SELECT 1 FROM categories')).rowCount).toBe(0)
    expect((await pool.query('SELECT 1 FROM product_reviews')).rowCount).toBe(0)
    expect((await pool.query('SELECT 1 FROM orders')).rowCount).toBe(6)
    expect((await pool.query('SELECT 1 FROM order_items WHERE image IS NOT NULL')).rowCount).toBe(0)
  })

  it('keeps what the owner edited, what was really ordered and a category in use', async () => {
    await own()
    await pool.query(`UPDATE products SET price = 3500 WHERE sku = 'KEY-K2'`)
    await pool.query(`INSERT INTO orders (id, order_number, total) VALUES (900, '777000777', 2299)`)
    await pool.query(`INSERT INTO order_items (order_id, product_id, name, price, quantity, total) SELECT 900, id, name_uk, price, 1, price FROM products WHERE sku = 'LOG-G502'`)
    await pool.query(`INSERT INTO product_category (product_id, category_id) SELECT id, 1 FROM products WHERE sku = 'MY-1'`)
    await auto()
    expect(await skus()).toEqual(['KEY-K2', 'LOG-G502', 'MY-1'])
    const slugs = (await pool.query('SELECT slug FROM categories ORDER BY slug')).rows.map((r) => r.slug)
    expect(slugs).toEqual(['electronics', 'peripherals'])
  })

  it('touches no picture before the shop is set up', async () => {
    expect(await cleanup.deleteUnusedDemoImages(root)).toBe(0)
  })

  it('deletes only pictures nothing refers to', async () => {
    await setUp()
    await pool.query(`UPDATE articles SET content = '<p><img src="/images/articles/keyboard-care.png"></p>' WHERE id = 1`)
    await cleanup.deleteUnusedDemoImages(root)
    expect(has('/products/iphone-15-pro.png')).toBe(true)
    expect(has('/images/articles/keyboard-care.png')).toBe(true)
    expect(has('/products/tablet.png')).toBe(false)
    expect(isFileDeleted('/products/tablet.png')).toBe(true)
    expect(isFileDeleted('/products/iphone-15-pro.png')).toBe(false)
    expect(has('/images/hero-sales.jpg')).toBe(true)

    await own()
    await auto()
    await cleanup.deleteUnusedDemoImages(root)
    expect(has('/products/iphone-15-pro.png')).toBe(false)
    expect(has('/images/articles/keyboard-care.png')).toBe(true)
  })

  it('never deletes files of a git checkout', async () => {
    await setUp()
    mkdirSync(join(root, '.git'))
    expect(await cleanup.deleteUnusedDemoImages(root)).toBe(0)
    expect(has('/products/tablet.png')).toBe(true)
  })
})
