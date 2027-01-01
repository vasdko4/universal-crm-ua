import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { liveDatabase } from './helpers/live-db'
import { isImportActive, parseCSV } from '@/lib/import-csv'
import { csvCell } from '@/lib/csv'
import { normalizePromProduct } from '@/lib/prom/client'

const { session, fetchProductDetailed, promList } = vi.hoisted(() => ({
  session: { permissions: ['*'] as string[] },
  fetchProductDetailed: vi.fn(),
  promList: vi.fn(async () => ({ items: [] as unknown[], truncated: false })),
}))
vi.mock('next/cache', () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn(), unstable_cache: (fn: unknown) => fn }))
vi.mock('@/lib/session', async () => {
  const { hasPermission } = await import('@/lib/permissions')
  const guard = async (key: string) => {
    if (!hasPermission(session.permissions, key as never)) throw new Error('forbidden: ' + key)
    return { id: 'a', name: 'A', email: 'a@example.com', locale: 'uk', permissions: session.permissions }
  }
  return { assertPermission: guard, assertWritePermission: guard }
})
vi.mock('@/lib/store-settings', () => ({
  getStoreSettingsInternal: async () => ({
    prom: { enabled: true, apiToken: 't', syncPrices: true, syncStock: true, syncCharacteristics: false },
  }),
}))
vi.mock('@/lib/prom/client', async (original) => ({
  ...(await original<typeof import('@/lib/prom/client')>()),
  fetchAllPromProducts: promList,
}))
vi.mock('@/lib/prom-import/scraper', async (original) => ({
  ...(await original<typeof import('@/lib/prom-import/scraper')>()),
  fetchProductDetailed,
}))
vi.mock('@/lib/prom-import/download-images', () => ({ downloadImagesLocally: async () => [] }))

const live = await liveDatabase('products_fixes_test')

it('only our own export gives the product ID', () => {
  const own = '\uFEFF' + [['ID', 'Название (укр)', 'Статус наличия'], ['7', 'Лампа', 'В наявності']].map((r) => r.map(csvCell).join(';')).join('\r\n')
  expect(parseCSV(own)[0].shop_id).toBe('7')
  expect(parseCSV('id,name_uk,price\n7,Лампа,5')[0].shop_id).toBeUndefined()
})

it('an import that has been silent for a while is not running', () => {
  const now = Date.now()
  expect(isImportActive({ status: 'processing', updatedAt: new Date(now - 60_000) }, now)).toBe(true)
  expect(isImportActive({ status: 'processing', updatedAt: new Date(now - 3_600_000) }, now)).toBe(false)
  expect(isImportActive({ status: 'completed', updatedAt: new Date(now) }, now)).toBe(false)
})

describe.skipIf(!live.available)('products on a live database', () => {
  let pool: typeof import('@/lib/db').pool
  let seq = 0

  beforeAll(async () => {
    pool = await live.create()
  }, 30_000)
  afterAll(live.drop)
  beforeEach(async () => {
    session.permissions = ['*']
    await pool.query('TRUNCATE products, product_variants, product_category, categories, import_tasks CASCADE')
  })

  const one = async (sql: string, params: unknown[] = []) => (await pool.query(sql, params)).rows[0]
  const product = async (extra: Record<string, unknown> = {}) => {
    const row = { name_uk: 'Товар', slug: `p-${++seq}`, price: 100, quantity: 3, ...extra }
    const keys = Object.keys(row)
    return Number(
      (await one(
        `INSERT INTO products (${keys.join(',')}) VALUES (${keys.map((_, i) => `$${i + 1}`).join(',')}) RETURNING id`,
        Object.values(row),
      )).id,
    )
  }
  const category = async (name: string, slug: string, parent: number | null = null) =>
    Number((await one(`INSERT INTO categories (name_uk, name_ru, slug, parent_id) VALUES ($1, $1, $2, $3) RETURNING id`, [name, slug, parent])).id)
  const categoriesOf = async (productId: number) =>
    (await pool.query(`SELECT category_id FROM product_category WHERE product_id = $1 ORDER BY 1`, [productId])).rows.map((r) => r.category_id)

  it('the "Manager" role opens the product list and form', async () => {
    session.permissions = ['dashboard', 'orders', 'products', 'customers', 'reviews']
    const { getCategories } = await import('@/app/actions/categories')
    const { getGroups, getSiteGroups, getMarketplaceCategories } = await import('@/app/actions/groups')
    await Promise.all([getCategories(), getGroups(), getSiteGroups(), getMarketplaceCategories()])
    session.permissions = ['orders']
    await expect(getCategories()).rejects.toThrow('forbidden')
    await expect(getGroups()).rejects.toThrow('forbidden')
  })

  it('a bulk discount does not put a product without a price on sale', async () => {
    const { bulkSetProductDiscount } = await import('@/app/actions/products')
    const free = await product({ price: 0 })
    const paid = await product({ price: 100 })
    await bulkSetProductDiscount([free, paid], 10)
    expect(await one('SELECT price::float, old_price FROM products WHERE id = $1', [free])).toEqual({ price: 0, old_price: null })
    expect((await one('SELECT price::float FROM products WHERE id = $1', [paid])).price).toBe(90)
  })

  it('saves the old price of a variant typed with a comma', async () => {
    const { createProduct } = await import('@/app/actions/products')
    const res = await createProduct({
      nameUk: 'Сорочка', price: '', quantity: 0, variantsEnabled: true,
      options: [{ name: 'Розмір', type: 'text', values: ['M'] }],
      variants: [{ options: { Розмір: 'M' }, price: '150', oldPrice: '199,50', quantity: 1 }],
    })
    expect(res.success).toBe(true)
    expect((await one('SELECT old_price::float FROM product_variants')).old_price).toBe(199.5)
  })

  it('products follow a category moved to another parent', async () => {
    const { updateCategory } = await import('@/app/actions/categories')
    const root = await category('Техніка', 'a')
    const middle = await category('Аудіо', 'b', root)
    const moved = await category('Навушники', 'c', middle)
    const other = await category('Телефони', 'd', root)
    const target = await category('Гаджети', 'e')
    const plain = await product()
    const alsoElsewhere = await product()
    const direct = await product()
    const link = (p: number, ids: number[]) =>
      pool.query('INSERT INTO product_category (product_id, category_id) SELECT $1, unnest($2::int[])', [p, ids])
    await link(plain, [root, middle, moved])
    await link(alsoElsewhere, [root, moved, other])
    await link(direct, [root])
    expect(await updateCategory(moved, { nameUk: 'Навушники', nameRu: 'Наушники', parentId: target })).toEqual({ success: true })
    expect(await categoriesOf(plain)).toEqual([moved])
    expect(await categoriesOf(alsoElsewhere)).toEqual([root, moved, other])
    expect(await categoriesOf(direct)).toEqual([root])
  })

  describe('file import', () => {
    const run = async (rows: Record<string, string>[]) => {
      const { runImport } = await import('@/app/actions/import')
      return runImport('x.csv', 'csv', rows)
    }

    it('updates a product without a SKU from our own export', async () => {
      const id = await product({ name_uk: 'Лампа' })
      expect(await run([{ shop_id: String(id), name_uk: 'Лампа', price: '150' }])).toMatchObject({ imported: 1 })
      expect((await pool.query('SELECT id, price::float FROM products')).rows).toEqual([{ id, price: 150 }])
      // Another shop's file: the number is the same, the product is not.
      await run([{ shop_id: String(id), name_uk: 'Стіл', price: '900' }])
      expect((await one('SELECT price::float FROM products WHERE id = $1', [id])).price).toBe(150)
    })

    it('does not add a second product with the SKU of a size', async () => {
      const id = await product({ name_uk: 'Футболка', variants_enabled: true })
      await pool.query(`INSERT INTO product_variants (product_id, options, sku, price) VALUES ($1, '{"Розмір":"M"}', 'T-M', 100)`, [id])
      expect(await run([{ name_uk: 'Футболка M', sku: 'T-M', price: '120' }])).toMatchObject({ imported: 0, failed: 1 })
      expect((await one('SELECT count(*)::int AS n FROM products')).n).toBe(1)
      expect((await one('SELECT error_log FROM import_tasks')).error_log).toContain('Футболка')
    })

    it('lets the record of an interrupted import be deleted', async () => {
      const { deleteImportTask } = await import('@/app/actions/import')
      const task = async (age: string) =>
        Number((await one(`INSERT INTO import_tasks (file_name, status, updated_at) VALUES ('x', 'processing', NOW() - $1::interval) RETURNING id`, [age])).id)
      expect((await deleteImportTask(await task('1 minute'))).success).toBe(false)
      expect((await deleteImportTask(await task('1 hour'))).success).toBe(true)
    })
  })

  describe('Prom', () => {
    const importOne = async (crumb: { alias: string; caption: string }, promId: number) => {
      const { continuePromImport } = await import('@/app/actions/prom-import')
      fetchProductDetailed.mockResolvedValue({
        ok: true,
        product: {
          promId, nameUk: `Товар ${promId}`, nameRu: `Товар ${promId}`, descriptionUk: '', descriptionRu: '', price: 10, oldPrice: null,
          sku: '', inStock: true, images: [], breadcrumbsUk: [{ alias: 'Sport', caption: 'Спорт' }, crumb], breadcrumbsRu: [],
          attributesUk: [], variationItems: [], metaTitleUk: '', metaTitleRu: '', metaDescriptionUk: '', metaDescriptionRu: '', hasRu: true,
        },
      })
      const state = { shopUrl: '', origin: 'https://prom.ua', capped: false, pending: [{ id: promId, urlText: 'x' }] }
      const { id } = await one(
        `INSERT INTO import_tasks (file_name, source_type, status, total_items, state) VALUES ('x', 'prom', 'processing', 1, $1) RETURNING id`,
        [JSON.stringify(state)],
      )
      const res = await continuePromImport(Number(id))
      const row = await one('SELECT id FROM products WHERE prom_id = $1', [promId])
      return { res, categories: row ? await categoriesOf(row.id) : [] }
    }

    it('imports into a category the admin moved elsewhere in the tree', async () => {
      const crumb = { alias: 'Roliki', caption: 'Ролики' }
      const [imported] = (await importOne(crumb, 1)).categories
      await pool.query('UPDATE categories SET parent_id = $1 WHERE id = $2', [await category('Дітям', 'kids'), imported])
      const again = await importOne(crumb, 2)
      expect(again.res).toMatchObject({ success_count: 1, failed_count: 0 })
      expect(again.categories).toEqual([imported])
    })

    it('creates a category whose address is taken by another one', async () => {
      await category('Інша', 'vzuttia')
      const { res, categories } = await importOne({ alias: 'vzuttia', caption: 'Взуття' }, 3)
      expect(res).toMatchObject({ success_count: 1, failed_count: 0 })
      expect((await one('SELECT slug FROM categories WHERE id = $1', [categories[0]])).slug).toBe('vzuttia-1')
    })

    it('a price in dollars does not become the same number of hryvnias', async () => {
      const { syncPromProducts } = await import('@/lib/prom/sync')
      const id = await product({ sku: 'X1', price: 1000 })
      const row = (currency: string, price: number) => normalizePromProduct({ id: 5, name: 'X', sku: 'X1', price, currency, quantity_in_stock: 3 })
      promList.mockResolvedValue({ items: [row('USD', 25)], truncated: false })
      expect((await syncPromProducts()).summary).toContain('іншій валюті')
      expect((await one('SELECT price::float FROM products WHERE id = $1', [id])).price).toBe(1000)
      promList.mockResolvedValue({ items: [row('UAH', 1100)], truncated: false })
      await syncPromProducts()
      expect((await one('SELECT price::float FROM products WHERE id = $1', [id])).price).toBe(1100)
    })
  })
})
