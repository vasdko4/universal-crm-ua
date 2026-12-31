import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { liveDatabase } from './helpers/live-db'

// A repeated Prom import against Postgres; only the network is replaced.
const { fetchProductDetailed, downloadImagesLocally } = vi.hoisted(() => ({
  fetchProductDetailed: vi.fn(),
  downloadImagesLocally: vi.fn(),
}))
vi.mock('next/cache', () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn() }))
vi.mock('@/lib/session', () => {
  const admin = async () => ({ id: 'a', name: 'A', email: 'a@example.com', locale: 'uk' })
  return { assertPermission: admin, assertWritePermission: admin }
})
vi.mock('@/lib/prom-import/scraper', async (original) => ({
  ...(await original<typeof import('@/lib/prom-import/scraper')>()),
  fetchProductDetailed,
}))
vi.mock('@/lib/prom-import/download-images', () => ({ downloadImagesLocally }))

const live = await liveDatabase('prom_import_test')

describe.skipIf(!live.available)('Prom import on a live database', () => {
  let pool: typeof import('@/lib/db').pool

  beforeAll(async () => {
    pool = await live.create()
  }, 30_000)
  afterAll(live.drop)

  const page = (extra: Record<string, unknown> = {}) => ({
    ok: true,
    product: {
      promId: 101, nameUk: 'Куртка', nameRu: 'Куртка зимняя', descriptionUk: '<p>Опис</p>', descriptionRu: '<p>Описание</p>',
      price: 100, oldPrice: null, sku: '', inStock: true, images: ['https://images.prom.ua/1.jpg'],
      breadcrumbsUk: [], breadcrumbsRu: [], attributesUk: [{ group: '', name: 'Розмір', value: 'M, L' }], variationItems: [],
      metaTitleUk: 'Т', metaTitleRu: 'Т ру', metaDescriptionUk: 'Д', metaDescriptionRu: 'Д ру', hasRu: true, ...extra,
    },
  })
  const task = async () => {
    const state = { shopUrl: '', origin: 'https://prom.ua', capped: false, pending: [{ id: 101, urlText: 'kurtka' }] }
    const { rows } = await pool.query(
      `INSERT INTO import_tasks (file_name, source_type, status, total_items, state) VALUES ('x', 'prom', 'processing', 1, $1) RETURNING id`,
      [JSON.stringify(state)],
    )
    return Number(rows[0].id)
  }
  const stored = async () => ({
    product: (await pool.query(`SELECT * FROM products WHERE prom_id = 101`)).rows[0],
    variants: (await pool.query(`SELECT id, options, quantity FROM product_variants ORDER BY sort_order`)).rows,
  })

  it('a repeated import keeps translations, photos, stock and variant ids', async () => {
    const { continuePromImport } = await import('@/app/actions/prom-import')
    fetchProductDetailed.mockResolvedValue(page())
    downloadImagesLocally.mockResolvedValue(['/uploads/products/1.webp'])
    expect(await continuePromImport(await task())).toMatchObject({ done: true, success_count: 1 })
    const before = await stored()
    expect(before.variants).toHaveLength(2)
    expect(before.product.quantity).toBe(2)
    await pool.query(`UPDATE product_variants SET quantity = 7 WHERE id = $1`, [before.variants[0].id])

    // Second run: no Russian page, and the photo download fails.
    fetchProductDetailed.mockResolvedValue(
      page({ nameRu: 'Куртка', descriptionRu: '<p>Опис</p>', metaTitleRu: 'Т', metaDescriptionRu: 'Д', hasRu: false, price: 120 }),
    )
    downloadImagesLocally.mockResolvedValue([])
    expect(await continuePromImport(await task())).toMatchObject({ done: true, success_count: 1 })

    const after = await stored()
    expect(after.product).toMatchObject({
      name_ru: 'Куртка зимняя', description_ru: '<p>Описание</p>', meta_title_ru: 'Т ру', meta_description_ru: 'Д ру',
      image: '/uploads/products/1.webp', images: ['/uploads/products/1.webp'], quantity: 8,
    })
    expect(Number(after.product.price)).toBe(120)
    expect(after.variants.map((v) => v.id)).toEqual(before.variants.map((v) => v.id))
    expect(after.variants.map((v) => v.quantity)).toEqual([7, 1])
  })

  it('a second tab waits instead of importing the same batch again', async () => {
    const { continuePromImport } = await import('@/app/actions/prom-import')
    fetchProductDetailed.mockClear()
    fetchProductDetailed.mockImplementation(async () => {
      await new Promise((r) => setTimeout(r, 300))
      return page()
    })
    downloadImagesLocally.mockResolvedValue(['/uploads/products/1.webp'])
    const id = await task()
    const results = await Promise.all([continuePromImport(id), continuePromImport(id)])
    expect(results.every((r) => r.success)).toBe(true)
    expect(fetchProductDetailed).toHaveBeenCalledTimes(1)
    const { rows } = await pool.query(`SELECT status, processed_items FROM import_tasks WHERE id = $1`, [id])
    expect(rows[0]).toEqual({ status: 'completed', processed_items: 1 })
  })

  describe('one listing per size', () => {
    type Listing = { id: number; size: string; price?: number; inStock?: boolean }
    const run = async (listings: Listing[], skipExisting: boolean) => {
      const { continuePromImport } = await import('@/app/actions/prom-import')
      downloadImagesLocally.mockResolvedValue([])
      fetchProductDetailed.mockImplementation(async (_origin: string, item: { id: number }) => {
        const l = listings.find((x) => x.id === item.id)!
        return page({
          promId: l.id, nameUk: `Ролики дитячі ${l.size}`, nameRu: `Ролики детские ${l.size}`, attributesUk: [], images: [],
          price: l.price ?? 100, inStock: l.inStock ?? true,
        })
      })
      const pending = listings.map((l) => ({ id: l.id, urlText: `roliki-${l.size}` }))
      const state = { shopUrl: '', origin: 'https://prom.ua', capped: false, skipExisting, sizeFamilies: {}, pending }
      const { rows } = await pool.query(
        `INSERT INTO import_tasks (file_name, source_type, status, total_items, state) VALUES ('x', 'prom', 'processing', $2, $1) RETURNING id`,
        [JSON.stringify(state), listings.length],
      )
      const result = await continuePromImport(Number(rows[0].id))
      expect(result).toMatchObject({ done: true, failed_count: 0 })
    }
    const cards = async () =>
      (await pool.query(`SELECT id, quantity, is_in_stock, options FROM products WHERE name_uk LIKE 'Ролики%' AND deleted_at IS NULL`)).rows
    const sizes = async (productId: number) => {
      const { rows } = await pool.query(
        `SELECT id, options->>'Розмір' AS size, quantity, price::float, is_in_stock FROM product_variants WHERE product_id = $1`,
        [productId],
      )
      return Object.fromEntries(rows.map((r) => [r.size, r]))
    }
    const small = { id: 201, size: '29-33' }
    const big = { id: 202, size: '34-37' }

    it('stays one product with the same size ids on repeated imports', async () => {
      await run([small, big], true)
      const [card, ...rest] = await cards()
      expect(rest).toEqual([])
      const before = await sizes(card.id)
      expect(Object.keys(before).sort()).toEqual(['29-33', '34-37'])
      await pool.query(`UPDATE product_variants SET quantity = 5 WHERE id = $1`, [before['34-37'].id])

      // Default mode: the first listing is skipped, the second must find it.
      await run([small, big], true)
      expect((await cards()).map((c) => c.id)).toEqual([card.id])
      expect((await sizes(card.id))['34-37']).toMatchObject({ id: before['34-37'].id, quantity: 5 })

      // Full refresh, listings in the opposite order.
      for (const order of [[small, { ...big, price: 150 }], [{ ...big, price: 150 }, small]]) {
        await run(order, false)
        const [only, ...others] = await cards()
        expect(others).toEqual([])
        expect(only).toMatchObject({ id: card.id, quantity: 6, is_in_stock: true })
        expect([...only.options[0].values].sort()).toEqual(['29-33', '34-37'])
        const after = await sizes(card.id)
        expect(after['29-33']).toMatchObject({ id: before['29-33'].id, quantity: 1, price: 100 })
        expect(after['34-37']).toMatchObject({ id: before['34-37'].id, quantity: 5, price: 150 })
      }
    })

    it('adds a new size, and takes a removed listing out of stock', async () => {
      const [card] = await cards()
      await run([small, big, { id: 203, size: '38-41' }], true)
      expect(Object.keys(await sizes(card.id)).sort()).toEqual(['29-33', '34-37', '38-41'])
      await run([small, { id: 203, size: '38-41' }], false)
      expect((await sizes(card.id))['34-37']).toMatchObject({ is_in_stock: false, quantity: 0 })
      expect(await cards()).toMatchObject([{ id: card.id, quantity: 2, is_in_stock: true }])
    })
  })
})
