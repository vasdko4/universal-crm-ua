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
})
