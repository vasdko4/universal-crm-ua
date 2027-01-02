import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { Client } from 'pg'

// Runs admin server actions against a real Postgres. Same convention as
// settle-payment-live.test.ts: skipped when no server answers, everything
// happens in a throwaway database that is dropped afterwards.
const ADMIN_URL = process.env.TEST_DATABASE_URL ?? 'postgresql://postgres:postgres@localhost:5432/postgres'
const DB_NAME = `admin_actions_test_${process.pid}_${Date.now()}`

const { session, revalidateTag, sendMail, deleteImage, settings } = vi.hoisted(() => ({
  session: {
    user: { id: 'u1', name: 'Admin', email: 'a@example.com', locale: 'uk', permissions: ['*'] as string[] },
  },
  revalidateTag: vi.fn(),
  sendMail: vi.fn(async () => ({ sent: true, fallback: false })),
  deleteImage: vi.fn(async () => {}),
  settings: {
    storeName: 'Shop',
    defaultLocale: 'uk',
    storage: { driver: 's3' },
  } as Record<string, unknown>,
}))

vi.mock('server-only', () => ({}))
vi.mock('next/cache', () => ({ revalidatePath: vi.fn(), revalidateTag, unstable_cache: (fn: unknown) => fn }))
vi.mock('next/headers', () => ({
  headers: async () => new Headers(),
  cookies: async () => ({ get: () => undefined }),
}))
vi.mock('@/lib/session', async () => {
  const { hasPermission } = await import('@/lib/permissions')
  const guard = async (key: string) => {
    if (!hasPermission(session.user.permissions, key as never)) throw new Error('forbidden: ' + key)
    return session.user
  }
  return {
    getAdminUser: async () => session.user,
    getAdminUserWithPermission: guard,
    staffTwoFactorSatisfied: async () => true,
    mustEnrollTwoFactor: async () => false,
    assertPermission: guard,
    assertWritePermission: guard,
    requirePermission: guard,
    assertOwner: async () => {
      if (!session.user.permissions.includes('*')) throw new Error('owner only')
      return session.user
    },
  }
})
vi.mock('@/lib/api/rate-limit', () => ({ isRateLimited: async () => false, clientIpFromHeaders: () => 'unknown' }))
vi.mock('@/lib/mailer', () => ({ sendMail }))
vi.mock('@/lib/store-settings', () => ({
  STORE_SETTINGS_TAG: 'settings',
  getStoreSettingsInternal: async () => settings,
}))
vi.mock('@/lib/storage', () => ({
  deleteImage,
  copyLocalPhotoToS3: async () => {},
  isS3Configured: () => true,
  listLocalPhotos: async () => [],
  storagePublicBase: () => 'https://cdn.example.com',
  testS3Connection: async () => ({ ok: true }),
}))

async function onServer(sql: string) {
  const client = new Client({ connectionString: ADMIN_URL, connectionTimeoutMillis: 2000 })
  await client.connect()
  try {
    await client.query(sql)
  } finally {
    await client.end()
  }
}
const available = await onServer('SELECT 1').then(
  () => true,
  () => false,
)

describe.skipIf(!available)('admin actions on a live database', () => {
  let pool: typeof import('@/lib/db').pool
  let seq = 0

  beforeAll(async () => {
    vi.stubEnv('BETTER_AUTH_SECRET', 'test-secret') // signs the unsubscribe link of a letter
    await onServer(`CREATE DATABASE ${DB_NAME}`)
    const url = new URL(ADMIN_URL)
    url.pathname = `/${DB_NAME}`
    vi.stubEnv('DATABASE_URL', url.toString())
    ;({ pool } = await import('@/lib/db'))
    for (const file of ['db/schema.sql', 'db/migrate.sql']) {
      await pool.query(readFileSync(resolve(import.meta.dirname, '..', file), 'utf8'))
    }
  }, 30_000)

  afterAll(async () => {
    await pool?.end()
    await onServer(`DROP DATABASE IF EXISTS ${DB_NAME} WITH (FORCE)`)
    vi.unstubAllEnvs()
  })

  beforeEach(() => {
    vi.clearAllMocks()
    session.user.permissions = ['*']
  })

  const one = async (sql: string, params: unknown[] = []) => (await pool.query(sql, params)).rows[0]
  const product = async (extra: Record<string, unknown> = {}) => {
    const row = { name_uk: 'Товар', slug: `p-${++seq}`, price: 100, quantity: 10, ...extra }
    const keys = Object.keys(row)
    return (
      await one(
        `INSERT INTO products (${keys.join(',')}) VALUES (${keys.map((_, i) => `$${i + 1}`).join(',')}) RETURNING id`,
        Object.values(row),
      )
    ).id as number
  }
  const order = async (extra: Record<string, unknown> = {}) => {
    const row = { order_number: `N${++seq}`, status: 'new', payment_status: 'unpaid', items_total: 100, total: 100, ...extra }
    const keys = Object.keys(row)
    return (await one(
      `INSERT INTO orders (${keys.join(',')}) VALUES (${keys.map((_, i) => `$${i + 1}`).join(',')}) RETURNING id, order_number`,
      Object.values(row),
    )) as { id: number; order_number: string }
  }

  describe('modal ads', () => {
    const base = {
      name: 'n', title: 't', targetPages: ['all' as const], triggerType: 'delay' as const, triggerValue: 5,
      frequency: 'session' as const, size: 'medium' as const, isActive: true,
    }
    it('accepts the date and time the form sends, and a link inside the shop', async () => {
      const { createModalAd } = await import('@/app/actions/modal-ads')
      const res = await createModalAd({
        ...base, name: 'timed', buttonText: 'Go', buttonUrl: '/catalog',
        startsAt: '2026-10-05T07:30:00.000Z', endsAt: '2026-10-06T07:30:00.000Z',
      })
      expect(res).toEqual({ success: true })
      const row = await one(`SELECT starts_at, button_url FROM modal_ads WHERE name = 'timed'`)
      expect(row.starts_at.toISOString()).toBe('2026-10-05T07:30:00.000Z')
      expect(row.button_url).toBe('/catalog')
    })
    it('shows a campaign with a plain end date until the end of that day', async () => {
      const { createModalAd } = await import('@/app/actions/modal-ads')
      await createModalAd({ ...base, name: 'day', startsAt: '2026-10-05', endsAt: '2026-10-05' })
      const row = await one(`SELECT starts_at, ends_at FROM modal_ads WHERE name = 'day'`)
      expect(row.starts_at.toISOString()).toBe('2026-10-04T21:00:00.000Z')
      expect(row.ends_at.toISOString()).toBe('2026-10-05T20:59:59.000Z')
    })
    it('rejects broken dates, a reversed range and links to other hosts without a scheme', async () => {
      const { createModalAd } = await import('@/app/actions/modal-ads')
      const link = { buttonText: 'Go', startsAt: '2026-10-05' }
      expect((await createModalAd({ ...base, startsAt: 'soon' })).success).toBe(false)
      expect((await createModalAd({ ...base, startsAt: '2026-10-05T10:00:00Z', endsAt: '2026-10-05T09:00:00Z' })).success).toBe(false)
      for (const buttonUrl of ['//evil.example', '/\\evil.example', 'javascript:alert(1)']) {
        expect((await createModalAd({ ...base, ...link, buttonUrl })).success).toBe(false)
      }
    })
  })

  describe('trash', () => {
    it('empties more than 200 products and leaves live products alone', async () => {
      const { emptyTrash, permanentlyDeleteProducts } = await import('@/app/actions/products')
      await pool.query(
        `INSERT INTO products (name_uk, slug, price, quantity, deleted_at)
         SELECT 't', 'trash-' || g, 1, 0, NOW() FROM generate_series(1, 250) g`,
      )
      await emptyTrash()
      expect((await one(`SELECT COUNT(*)::int c FROM products WHERE deleted_at IS NOT NULL`)).c).toBe(0)

      const live = await product()
      await pool.query(`INSERT INTO product_characteristics (product_id, name, value) VALUES ($1, 'a', 'b')`, [live])
      await permanentlyDeleteProducts([live])
      expect((await one(`SELECT COUNT(*)::int c FROM product_characteristics WHERE product_id = $1`, [live])).c).toBe(1)
    })
  })

  describe('product edit', () => {
    const input = { nameUk: 'Товар', price: '100' }
    it('keeps units sold while the form was open, and journals a manual change', async () => {
      const { updateProduct } = await import('@/app/actions/products')
      const id = await product({ quantity: 10 })
      await pool.query(`UPDATE products SET quantity = 7 WHERE id = $1`, [id])
      await updateProduct(id, { ...input, quantity: 10, initialQuantity: 10 })
      expect((await one(`SELECT quantity FROM products WHERE id = $1`, [id])).quantity).toBe(7)
      expect((await one(`SELECT COUNT(*)::int c FROM stock_movements WHERE product_id = $1`, [id])).c).toBe(0)

      await updateProduct(id, { ...input, quantity: 20, initialQuantity: 7 })
      expect((await one(`SELECT quantity FROM products WHERE id = $1`, [id])).quantity).toBe(20)
      const move = await one(`SELECT delta, quantity_after, reason FROM stock_movements WHERE product_id = $1`, [id])
      expect(move).toEqual({ delta: 13, quantity_after: 20, reason: 'adjust' })
    })
    it('does not call goods made to order "running low"', async () => {
      const { getLowStockProducts, getProducts } = await import('@/app/actions/products')
      const low = await product({ quantity: 1 })
      const made = await product({ quantity: 0, availability_mode: 'preorder' })
      for (const found of [await getLowStockProducts(3, 100), (await getProducts({ status: 'low_stock', perPage: 100 })).items]) {
        const ids = found.map((p) => p.id)
        expect(ids).toContain(low)
        expect(ids).not.toContain(made)
      }
    })

    it('does the same per variant', async () => {
      const { updateProduct } = await import('@/app/actions/products')
      const id = await product({ quantity: 7, variants_enabled: true })
      await pool.query(
        `INSERT INTO product_variants (product_id, options, price, quantity) VALUES ($1, '{"Розмір":"S"}', 100, 2), ($1, '{"Розмір":"M"}', 100, 5)`,
        [id],
      )
      await updateProduct(id, {
        ...input, quantity: 7, initialQuantity: 7, variantsEnabled: true,
        options: [{ name: 'Розмір', type: 'text', values: ['S', 'M'] }],
        variants: [
          { options: { Розмір: 'S' }, price: '100', quantity: 5, initialQuantity: 5 },
          { options: { Розмір: 'M' }, price: '100', quantity: 9, initialQuantity: 5 },
        ],
      })
      const { rows } = await pool.query(`SELECT quantity FROM product_variants WHERE product_id = $1 ORDER BY sort_order`, [id])
      expect(rows.map((r) => r.quantity)).toEqual([2, 9])
      expect((await one(`SELECT quantity FROM products WHERE id = $1`, [id])).quantity).toBe(11)
      expect((await one(`SELECT SUM(delta)::int d FROM stock_movements WHERE product_id = $1`, [id])).d).toBe(4)
    })
    it('creates a product whose price comes only from its variants', async () => {
      const { createProduct } = await import('@/app/actions/products')
      const matrix = {
        nameUk: 'Футболка', price: '', quantity: 0, variantsEnabled: true,
        options: [{ name: 'Розмір', type: 'text' as const, values: ['S', 'M'] }],
      }
      const res = await createProduct({
        ...matrix,
        variants: [
          { options: { Розмір: 'S' }, price: '250', quantity: 1 },
          { options: { Розмір: 'M' }, price: '200', quantity: 2 },
        ],
      })
      expect(res).toMatchObject({ success: true })
      const row = await one(`SELECT price::float, quantity FROM products WHERE id = $1`, [res.id])
      expect(row).toEqual({ price: 200, quantity: 3 })
      // Without a single usable variant the price is still required.
      expect((await createProduct({ ...matrix, variants: [] })).success).toBe(false)
    })
    it('keeps a custom stock status the form does not know about', async () => {
      const { updateProduct } = await import('@/app/actions/products')
      const id = await product({ stock_status: 'Під замовлення' })
      await updateProduct(id, { nameUk: 'Т', nameRu: 'Т', price: '100', quantity: 10, initialQuantity: 10 } as never)
      expect((await one(`SELECT stock_status s FROM products WHERE id = $1`, [id])).s).toBe('Під замовлення')
    })
    it('duplicates a product with the longest allowed name and SKU', async () => {
      const { duplicateProduct } = await import('@/app/actions/products')
      const id = await product({ name_uk: 'я'.repeat(255), sku: 's'.repeat(100) })
      expect((await duplicateProduct(id)).success).toBe(true)
    })
    it('makes the copy a hidden draft without stock', async () => {
      const { duplicateProduct } = await import('@/app/actions/products')
      const id = await product({
        quantity: 7, variants_enabled: true, options: '[{"name":"a","type":"text","values":["b"]}]',
      })
      await pool.query(`INSERT INTO product_variants (product_id, options, price, quantity) VALUES ($1, '{"a":"b"}', 1, 7)`, [id])
      const copy = await duplicateProduct(id)
      const row = await one(
        `SELECT p.is_visible, p.quantity, p.is_in_stock, (SELECT SUM(quantity)::int FROM product_variants WHERE product_id = p.id) v
           FROM products p WHERE id = $1`,
        ['id' in copy ? copy.id : 0],
      )
      expect(row).toEqual({ is_visible: false, quantity: 0, is_in_stock: false, v: 0 })
    })
  })

  describe('categories, import and refunds', () => {
    it('keeps a promotion that orders already used', async () => {
      const { deletePromotion, togglePromotionActive } = await import('@/app/actions/promotions')
      const promo = async () =>
        Number((await one(
          `INSERT INTO promotions (type, name, discount_type, discount_value, target_type) VALUES ('promocode', 'П', 'percentage', 10, 'all') RETURNING id`,
        )).id)
      const [used, fresh] = [await promo(), await promo()]
      await pool.query(`INSERT INTO promotion_usages (promotion_id, order_reference) VALUES ($1, 'U-1')`, [used])
      expect((await deletePromotion(used)).success).toBe(false)
      expect((await deletePromotion(fresh)).success).toBe(true)
      expect((await togglePromotionActive(fresh, true)).success).toBe(false)
    })
    const category = async (parent: number | null = null) =>
      Number((await one(`INSERT INTO categories (name_uk, name_ru, slug, parent_id) VALUES ('К', 'К', $1, $2) RETURNING id`, [`c-${++seq}`, parent])).id)

    it('never builds a cycle from two parallel moves, nor orphans a child', async () => {
      const { updateCategory, deleteCategory, createCategory } = await import('@/app/actions/categories')
      const [a, b] = [await category(), await category()]
      const names = { nameUk: 'К', nameRu: 'К' }
      const moves = await Promise.all([
        updateCategory(a, { ...names, parentId: b }),
        updateCategory(b, { ...names, parentId: a }),
      ])
      expect(moves.filter((m) => m.success)).toHaveLength(1)
      const p = await category()
      const [child, removed] = await Promise.all([createCategory({ ...names, parentId: p }), deleteCategory(p)])
      expect([child.success, removed.success].filter(Boolean)).toHaveLength(1)
      expect((await deleteCategory(999_999)).success).toBe(false)
    })
    it('does not count trashed products', async () => {
      const { getCategories } = await import('@/app/actions/categories')
      const c = await category()
      const [live, trashed] = [await product({}), await product({ deleted_at: new Date() })]
      await pool.query(`INSERT INTO product_category (product_id, category_id) VALUES ($1, $3), ($2, $3)`, [live, trashed, c])
      expect((await getCategories()).find((x) => x.id === c)?.productCount).toBe(1)
    })
    it('imports one file at a time and reports a skipped old price', async () => {
      const { runImport } = await import('@/app/actions/import')
      const rows = [{ name_uk: 'Імпорт', sku: 'IMP-1', price: '1 299,50', old_price: 'abc', quantity: '3' }]
      const runs = await Promise.all([runImport('a.csv', 'csv', rows), runImport('a.csv', 'csv', rows)])
      expect(runs.filter((r) => r.success)).toHaveLength(1)
      const { rows: found } = await pool.query(`SELECT price FROM products WHERE sku = 'IMP-1'`)
      expect(found).toEqual([{ price: '1299.50' }])
      expect((await one(`SELECT error_log FROM import_tasks ORDER BY id DESC LIMIT 1`)).error_log).toContain('стару ціну')
    })
    it('does not simulate a refund of real money, nor mark an online partial refund without an amount', async () => {
      const { refundPayment } = await import('@/app/actions/payments')
      const { updateOrderPayment } = await import('@/app/actions/orders')
      await pool.query(`INSERT INTO payment_gateways (code, name, is_active, is_test_mode) VALUES ('liqpay', 'L', true, true)
                        ON CONFLICT (code) DO UPDATE SET is_test_mode = true`)
      const pay = async (ref: string, invoice: string | null) =>
        Number((await one(
          `INSERT INTO payments (gateway_code, order_reference, invoice_id, amount, status) VALUES ('liqpay', $1, $2, 50, 'paid') RETURNING id`,
          [ref, invoice],
        )).id)
      expect((await refundPayment(await pay('REAL-1', null))).ok).toBe(false)
      expect((await one(`SELECT status, refunded_amount::int r FROM payments WHERE order_reference = 'REAL-1'`))).toEqual({ status: 'paid', r: 0 })
      expect((await refundPayment(await pay('FAKE-1', 'TEST-1'))).ok).toBe(true)
      const order = await one(`INSERT INTO orders (order_number, status, payment_status, total) VALUES ('REAL-1', 'new', 'paid', 50) RETURNING id`)
      expect((await updateOrderPayment(Number(order.id), 'partially_refunded')).success).toBe(false)
    })
  })

  describe('orders', () => {
    it('refuses an empty order and offers no variants of a product that has them switched off', async () => {
      const { createOrder, searchProductsForOrder } = await import('@/app/actions/orders')
      expect((await createOrder({ items: [] })).success).toBe(false)
      const id = await product({ name_uk: 'Унікальна 50%', quantity: 8 })
      await pool.query(`INSERT INTO product_variants (product_id, options, price, quantity) VALUES ($1, '{"a":"b"}', 1, 1)`, [id])
      const found = await searchProductsForOrder('альна 50%')
      expect(found.map((r) => [r.id, r.variantId])).toEqual([[id, null]])
      await product({ name_uk: 'Унікальна 50 штук' })
      expect(await searchProductsForOrder('альна 50%')).toHaveLength(1)
    })
    it('links the order to the customer with that phone, creating one when needed', async () => {
      const { createOrder } = await import('@/app/actions/orders')
      const items = [{ productId: await product(), name: 'x', price: 50, quantity: 2 }]
      const a = await createOrder({ customerName: 'Іван Франко', customerPhone: '067 111-22-33', items })
      const b = await createOrder({ customerName: 'Іван', customerPhone: '+380671112233', items })
      expect([a.success, b.success]).toEqual([true, true])
      const { rows } = await pool.query(`SELECT id, first_name, last_name, orders_count FROM customers WHERE phone = '+380671112233'`)
      expect(rows).toHaveLength(1)
      expect(rows[0]).toMatchObject({ first_name: 'Іван', last_name: 'Франко', orders_count: 2 })
      expect((await one(`SELECT customer_phone FROM orders WHERE id = $1`, [a.id])).customer_phone).toBe('+380671112233')
    })
    it('counts only real sales in the customer card', async () => {
      const { getCustomers } = await import('@/app/actions/customers')
      const c = await one(`INSERT INTO customers (first_name, phone, orders_count, total_turnover) VALUES ('Стат', '+380500000001', 2, 500) RETURNING id`)
      const old = await one(`INSERT INTO customers (first_name, phone, orders_count, total_turnover) VALUES ('Старий', '+380500000002', 9, 900) RETURNING id`)
      await order({ customer_id: c.id, total: 200 })
      await order({ customer_id: c.id, total: 300, status: 'cancelled' })
      const { items } = await getCustomers({ search: '38050000000' })
      const by = new Map(items.map((i) => [i.id, i]))
      expect([by.get(c.id)?.ordersCount, Number(by.get(c.id)?.totalTurnover)]).toEqual([1, 200])
      // No linked orders at all (imported base): keep the stored numbers.
      expect([by.get(old.id)?.ordersCount, Number(by.get(old.id)?.totalTurnover)]).toEqual([9, 900])
    })
    it('lists the same orders the "no TTN" counter counts', async () => {
      const { listOrders, getOpsQueue } = await import('@/app/actions/orders')
      await order({ delivery_method: 'nova_poshta' })
      await order({ delivery_method: 'nova_poshta', status: 'cancelled' })
      expect((await listOrders({ missingTtn: true })).total).toBe((await getOpsQueue()).missingTtn)
    })
  })

  describe('import', () => {
    it('updates a product by Prom id on the second run instead of duplicating it', async () => {
      const { runImport } = await import('@/app/actions/import')
      await runImport('f.csv', 'csv', [{ name_uk: 'Пром', prom_id: '777', price: '10' }])
      await runImport('f.csv', 'csv', [{ name_uk: 'Пром', prom_id: '777', price: '12' }])
      const { rows } = await pool.query(`SELECT price::float FROM products WHERE name_uk = 'Пром'`)
      expect(rows).toEqual([{ price: 12 }])
    })
    it('keeps one history record for a file sent in batches, with the row numbers of the file', async () => {
      const { runImport } = await import('@/app/actions/import')
      const first = await runImport('batch.csv', 'csv', [{ name_uk: 'B1', sku: 'B-1', price: '10' }, { name_uk: 'B2', sku: 'B-2', price: '' }])
      const next = { taskId: first.taskId!, offset: 2 }
      await runImport('batch.csv', 'csv', [{ name_uk: 'B3', sku: 'B-3', price: 'abc' }], next)
      const { rows } = await pool.query(`SELECT * FROM import_tasks WHERE file_name = 'batch.csv'`)
      expect(rows).toHaveLength(1)
      expect(rows[0]).toMatchObject({ status: 'completed', total_items: 3, processed_items: 3, success_items: 1, failed_items: 2 })
      expect(rows[0].error_log).toMatch(/Строка 2: .*\nСтрока 3: /)
      // Somebody else's record is not continued.
      await runImport('other.csv', 'csv', [{ name_uk: 'B4', sku: 'B-4', price: '10' }], next)
      expect((await one(`SELECT total_items FROM import_tasks WHERE file_name = 'other.csv'`)).total_items).toBe(1)
    })
    it('puts one piece in stock when the feed only says "available"', async () => {
      const { runImport } = await import('@/app/actions/import')
      const row = (sku: string) => one(`SELECT quantity, is_in_stock FROM products WHERE sku = $1`, [sku])
      await product({ sku: 'YML-0', quantity: 0 })
      await product({ sku: 'YML-7', quantity: 7 })
      await runImport('f.xml', 'xml', ['YML-0', 'YML-7', 'YML-N'].map((sku) => ({ sku, name_uk: sku, price: '10', available: 'true' })))
      expect(await row('YML-0')).toEqual({ quantity: 1, is_in_stock: true })
      expect((await row('YML-7')).quantity).toBe(7)
      expect(await row('YML-N')).toEqual({ quantity: 1, is_in_stock: true })
    })
    it('leaves price and stock of a product with variants to its variants', async () => {
      const { runImport } = await import('@/app/actions/import')
      const id = await product({ sku: 'VAR-1', quantity: 3, variants_enabled: true })
      await pool.query(`INSERT INTO product_variants (product_id, options, price, quantity) VALUES ($1, '{"a":"b"}', 100, 3)`, [id])
      await runImport('f.csv', 'csv', [{ sku: 'VAR-1', price: '1', quantity: '99' }])
      expect(await one(`SELECT price::float, quantity FROM products WHERE id = $1`, [id])).toEqual({ price: 100, quantity: 3 })
    })
  })

  describe('orders by hand', () => {
    const line = (orderId: number, productId: number, quantity: number, total = 100) =>
      pool.query(
        `INSERT INTO order_items (order_id, product_id, name, price, cost_price, quantity, total) VALUES ($1, $2, 'X', 100, 40, $3, $4)`,
        [orderId, productId, quantity, total],
      )
    const stock = (id: number) => one(`SELECT quantity, is_in_stock FROM products WHERE id = $1`, [id])

    it('writes off stock when an unpaid online order is confirmed or reopened by hand, once', async () => {
      const { updateOrderStatus } = await import('@/app/actions/orders')
      const id = await product({ quantity: 5 })
      const a = await order({ status: 'pending_payment', payment_method: 'online' })
      await line(a.id, id, 2)
      expect(await updateOrderStatus(a.id, 'new')).toMatchObject({ success: true })
      expect((await stock(id)).quantity).toBe(3)
      await updateOrderStatus(a.id, 'cancelled')
      expect((await stock(id)).quantity).toBe(5)
      await updateOrderStatus(a.id, 'new')
      expect((await stock(id)).quantity).toBe(3)
      const b = await order({ status: 'pending_payment', payment_method: 'online' })
      await line(b.id, id, 1)
      await updateOrderStatus(b.id, 'cancelled')
      expect((await stock(id)).quantity).toBe(3)
      await updateOrderStatus(b.id, 'new')
      expect((await stock(id)).quantity).toBe(2)
    })

    it('a preorder product loses the pieces it has and gives back only those', async () => {
      const { createOrder, updateOrderStatus } = await import('@/app/actions/orders')
      const id = await product({ quantity: 2, availability_mode: 'preorder' })
      const res = await createOrder({ items: [{ productId: id, name: 'X', price: 10, quantity: 3 }] })
      if (!res.success || !('id' in res)) throw new Error('order must go through')
      expect(await stock(id)).toEqual({ quantity: 0, is_in_stock: false })
      await updateOrderStatus(Number(res.id), 'cancelled')
      expect(await stock(id)).toEqual({ quantity: 2, is_in_stock: true })
    })

    it('finds an order by a phone typed with spaces and by its number with №', async () => {
      const { listOrders } = await import('@/app/actions/orders')
      const o = await order({ customer_phone: '+380509998877' })
      const found = async (search: string) => (await listOrders({ search })).items.map((r) => r.id)
      expect(await found(' 050 999-88-77 ')).toEqual([o.id])
      const { n } = await one(`SELECT order_number AS n FROM orders WHERE id = $1`, [o.id])
      expect(await found(`№${n}`)).toContain(o.id)
      const { adminSearch } = await import('@/app/actions/admin-search')
      expect((await adminSearch('(050) 999 88 77')).orders.map((r) => r.id)).toEqual([o.id])
      await order({ customer_phone: 'немає' })
      expect((await adminSearch('такого не існує')).orders).toEqual([])
    })

    it('counts profit from the money received, after the discount', async () => {
      const { getTopProductsPeriod } = await import('@/app/actions/analytics')
      const id = await product({ name_uk: 'Знижка' })
      const o = await order({ status: 'done', items_total: 100, discount_total: 20, total: 80 })
      await line(o.id, id, 1)
      expect((await getTopProductsPeriod(30, 100)).find((r) => r.productId === id)?.profit).toBe(40)
    })

    it('a promotion can be edited after one of its products was deleted', async () => {
      const { createPromotion, updatePromotion } = await import('@/app/actions/promotions')
      const [live, gone] = [await product(), await product()]
      const input = {
        type: 'discount' as const, name: 'Ціль', discountType: 'percentage' as const, discountValue: 5,
        targetType: 'products' as const, targetProductIds: [live, gone], startsAt: '2026-01-01',
      }
      expect((await createPromotion(input)).success).toBe(true)
      await pool.query('UPDATE products SET deleted_at = NOW() WHERE id = $1', [gone])
      const saved = await one(`SELECT id FROM promotions WHERE name = 'Ціль'`)
      expect((await updatePromotion(saved.id, { ...input, targetProductIds: [live, gone] })).success).toBe(true)
      expect((await one(`SELECT target_product_ids AS t FROM promotions WHERE id = $1`, [saved.id])).t).toEqual([live])
      expect((await updatePromotion(saved.id, { ...input, targetProductIds: [gone] })).success).toBe(false)
    })
  })

  describe('reports', () => {
    it('shows one bestseller row per product even when it sold at different prices', async () => {
      const { getBestsellers, getTopProductsPeriod } = await import('@/app/actions/analytics')
      const id = await product({ name_uk: 'Хіт' })
      const o = await order({ status: 'done' })
      await pool.query(
        `INSERT INTO order_items (order_id, product_id, name, price, quantity, total) VALUES ($1, $2, 'Хіт', 100, 1, 100), ($1, $2, 'Хіт (S)', 80, 2, 160)`,
        [o.id, id],
      )
      const rows = (await getBestsellers(100)).filter((r) => r.productId === id)
      expect(rows.map((r) => [r.unitsSold, r.revenue])).toEqual([[3, 260]])
      expect((await getTopProductsPeriod(30, 100)).filter((r) => r.productId === id)).toHaveLength(1)
    })
    it('refreshes the storefront when a product is marked as a top sale', async () => {
      const { toggleProductPopular } = await import('@/app/actions/analytics')
      await toggleProductPopular(await product(), true)
      expect(revalidateTag).toHaveBeenCalled()
    })
  })

  describe('promotions, reviews and search', () => {
    it('finds products beyond the first 200 and names them in either language', async () => {
      const { getTargetOptions, searchTargetProducts } = await import('@/app/actions/promotions')
      const { getReviews } = await import('@/app/actions/feedback')
      await pool.query(`INSERT INTO products (name_uk, name_ru, slug, price, quantity) SELECT 'А', 'А', 'many-' || g, 1, 1 FROM generate_series(1, 220) g`)
      const id = await product({ name_uk: 'Яяя-остання' })
      expect((await getTargetOptions([id])).products).toContainEqual({ id, name: 'Яяя-остання' })
      expect(await searchTargetProducts('яя-ост')).toEqual([{ id, name: 'Яяя-остання' }])
      await pool.query(`INSERT INTO product_reviews (product_id, author_name, rating, body) VALUES ($1, 'a', 5, 'b')`, [id])
      expect((await getReviews()).items[0].productName).toBe('Яяя-остання')
    })
    it('returns only sections the employee may open', async () => {
      const { adminSearch } = await import('@/app/actions/admin-search')
      const id = await product({ name_uk: null, name_ru: 'Только русское' })
      await order({ customer_name: 'Только клиент' })
      expect(await adminSearch('Только')).toMatchObject({ products: [{ id, name: 'Только русское' }], orders: [{ customerName: 'Только клиент' }] })
      session.user.permissions = ['dashboard']
      expect(await adminSearch('Только')).toEqual({ products: [], orders: [] })
    })
  })

  describe('files and mail', () => {
    it('refuses to delete a photo that is still used', async () => {
      const { deleteMedia } = await import('@/app/actions/media')
      await product({ images: JSON.stringify(['/uploads/products/used.webp']) })
      const used = await one(`INSERT INTO media_library (url) VALUES ('/uploads/products/used.webp') RETURNING id`)
      const free = await one(`INSERT INTO media_library (url) VALUES ('/uploads/products/free.webp') RETURNING id`)
      expect((await deleteMedia(used.id)).success).toBe(false)
      expect(deleteImage).not.toHaveBeenCalled()
      expect((await deleteMedia(free.id)).success).toBe(true)
      expect(deleteImage).toHaveBeenCalledWith('/uploads/products/free.webp')
    })
    it('moves gallery photos to S3 addresses too', async () => {
      const { migrateLocalPhotosToS3 } = await import('@/app/actions/storage')
      const id = await product({ images: JSON.stringify(['/uploads/products/a.webp', '/uploads/products/b.webp']) })
      expect((await migrateLocalPhotosToS3()).ok).toBe(true)
      expect((await one(`SELECT images FROM products WHERE id = $1`, [id])).images).toEqual([
        'https://cdn.example.com/products/a.webp',
        'https://cdn.example.com/products/b.webp',
      ])
    })
    it('moves photos inside texts and old orders, but not full addresses', async () => {
      const { migrateLocalPhotosToS3 } = await import('@/app/actions/storage')
      const id = await product({
        description_uk: '<img src="/uploads/products/c.webp"><img src="https://old.example/uploads/products/d.webp">',
      })
      const order = await one(`INSERT INTO orders (order_number, total) VALUES ('S3-1', 1) RETURNING id`)
      await one(
        `INSERT INTO order_items (order_id, name, price, quantity, total, image) VALUES ($1, 'T', 1, 1, 1, '/uploads/products/e.webp') RETURNING id`,
        [order.id],
      )
      expect((await migrateLocalPhotosToS3()).ok).toBe(true)
      expect((await one(`SELECT description_uk AS d FROM products WHERE id = $1`, [id])).d).toBe(
        '<img src="https://cdn.example.com/products/c.webp"><img src="https://old.example/uploads/products/d.webp">',
      )
      expect((await one(`SELECT image FROM order_items WHERE order_id = $1`, [order.id])).image).toBe(
        'https://cdn.example.com/products/e.webp',
      )
    })
    it('reports a mail server failure instead of crashing', async () => {
      const { sendCartReminder } = await import('@/app/actions/abandoned-carts')
      const cart = await one(
        `INSERT INTO abandoned_carts (token, customer_email, items, items_total, items_count, status) VALUES ('tok-1234567890123456', 'b@example.com', '[]', 1, 1, 'open') RETURNING id`,
      )
      sendMail.mockRejectedValueOnce(new Error('535 auth failed'))
      expect((await sendCartReminder(cart.id)).success).toBe(false)
      expect((await one(`SELECT status FROM abandoned_carts WHERE id = $1`, [cart.id])).status).toBe('open')
    })
  })

  describe('fixes of the fourth map check', () => {
    it('does not remind a shopper who has already bought', async () => {
      const { sendCartReminder } = await import('@/app/actions/abandoned-carts')
      sendMail.mockClear()
      const cart = await one(
        `INSERT INTO abandoned_carts (token, customer_email, status) VALUES ('tok-recovered-0000001', 'b@example.com', 'recovered') RETURNING id`,
      )
      expect((await sendCartReminder(cart.id)).success).toBe(false)
      expect(sendMail).not.toHaveBeenCalled()
    })
    it('starts a new cart when the token is used again after an order', async () => {
      const { saveAbandonedCart } = await import('@/app/actions/abandoned-carts')
      const token = 'tok-reopened-00000001'
      await one(
        `INSERT INTO abandoned_carts (token, status, recovered_order_number, reminded_at, created_at)
         VALUES ('${token}', 'recovered', 'OLD-1', NOW(), NOW() - INTERVAL '9 days') RETURNING id`,
      )
      const items = [{ productId: 1, name: 'T', price: 5, quantity: 1, image: null }]
      expect((await saveAbandonedCart({ token, phone: '+380671112233', items })).ok).toBe(true)
      expect(
        await one(
          `SELECT status, recovered_order_number AS num, reminded_at AS reminded, created_at > NOW() - INTERVAL '1 minute' AS fresh
             FROM abandoned_carts WHERE token = $1`,
          [token],
        ),
      ).toEqual({ status: 'open', num: null, reminded: null, fresh: true })
    })
    it('keeps the publication date of an article put back to draft', async () => {
      const { toggleArticleStatus } = await import('@/app/actions/articles')
      const a = await one(
        `INSERT INTO articles (title, slug, status, published_at) VALUES ('T', 'keep-date', 'published', '2026-01-05T00:00:00Z') RETURNING id`,
      )
      await toggleArticleStatus(a.id, 'draft')
      await toggleArticleStatus(a.id, 'published')
      const row = await one(`SELECT status, published_at FROM articles WHERE id = $1`, [a.id])
      expect(row.status).toBe('published')
      expect(new Date(row.published_at as string).toISOString()).toBe('2026-01-05T00:00:00.000Z')
    })
    it('import keeps a custom stock label while there is stock', async () => {
      const { runImport } = await import('@/app/actions/import')
      const id = await product({ sku: 'LABEL-1', stock_status: 'Під замовлення', quantity: 2 })
      const status = async () => (await one(`SELECT stock_status FROM products WHERE id = $1`, [id])).stock_status
      await runImport('a.csv', 'csv', [{ sku: 'LABEL-1', price: '10', quantity: '5' }])
      expect(await status()).toBe('Під замовлення')
      await runImport('a.csv', 'csv', [{ sku: 'LABEL-1', price: '10', quantity: '0' }])
      expect(await status()).toBe('Немає в наявності')
    })
    it('refuses a role without a name and a code that is taken', async () => {
      const { saveRole } = await import('@/app/actions/users')
      expect((await saveRole({ code: 'x1', name: ' ', permissions: [] })).success).toBe(false)
      expect((await saveRole({ code: 'x1', name: 'X', permissions: [] })).success).toBe(true)
      expect((await saveRole({ code: 'x1', name: 'Y', permissions: [] })).success).toBe(false)
    })
    it('deletes the small copy together with the photo', async () => {
      const { deleteMedia } = await import('@/app/actions/media')
      deleteImage.mockClear()
      const m = await one(`INSERT INTO media_library (url) VALUES ('/uploads/products/p1.webp') RETURNING id`)
      await deleteMedia(m.id)
      expect(deleteImage.mock.calls).toEqual([['/uploads/products/p1.webp'], ['/uploads/products/p1-thumb.webp']])
    })
    it('counts a delivered cash-on-delivery order as paid in the funnel', async () => {
      const { getCheckoutFunnel } = await import('@/app/actions/analytics')
      const paid = async () => (await getCheckoutFunnel()).stages.find((s) => s.key === 'paidOrders')!.value
      const before = await paid()
      await one(
        `INSERT INTO orders (order_number, status, payment_method, payment_status, total) VALUES ('COD-F1', 'done', 'cod', 'unpaid', 10) RETURNING id`,
      )
      expect(await paid()).toBe(before + 1)
    })
  })

  describe('payments and replies', () => {
    it('does not add dollars to the hryvnia totals', async () => {
      const { getPayments } = await import('@/app/actions/payments')
      const before = (await getPayments()).stats
      await pool.query(
        `INSERT INTO payments (gateway_code, order_reference, amount, refunded_amount, currency, status)
         VALUES ('liqpay', 'CUR-1', 100, 0, 'UAH', 'paid'), ('liqpay', 'CUR-2', 7, 3, 'USD', 'partially_refunded')`,
      )
      const after = (await getPayments()).stats
      expect([after.paid - before.paid, after.refunded - before.refunded]).toEqual([100, 0])
    })
    it('shows every product exactly once across the pages of a list with equal prices', async () => {
      const { getProducts } = await import('@/app/actions/products')
      const ids: number[] = []
      for (let i = 0; i < 25; i++) ids.push(await product({ sku: `TIE-${i}`, price: 5 }))
      await pool.query(`UPDATE products SET name_uk = name_uk WHERE sku IN ('TIE-3', 'TIE-9', 'TIE-20')`)
      const seen: number[] = []
      for (const page of [1, 2, 3]) {
        seen.push(...(await getProducts({ search: 'TIE-', sort: 'price_asc', page, perPage: 10 })).items.map((p) => p.id))
        await pool.query(`UPDATE products SET name_uk = name_uk WHERE sku = 'TIE-${page * 5}'`)
      }
      expect(seen).toEqual([...ids].sort((a, b) => b - a))
    })
    it('takes a published reply down', async () => {
      const { replyToReview } = await import('@/app/actions/feedback')
      const p = await product({})
      const { id } = await one(
        `INSERT INTO product_reviews (product_id, author_name, rating, body, status) VALUES ($1, 'A', 5, 'ok', 'approved') RETURNING id`,
        [p],
      )
      const reply = async () => (await one(`SELECT admin_reply FROM product_reviews WHERE id = $1`, [id])).admin_reply
      await replyToReview(Number(id), ' Дякуємо ')
      expect(await reply()).toBe('Дякуємо')
      await replyToReview(Number(id), '')
      expect(await reply()).toBeNull()
    })
  })

  describe('demo catalog', () => {
    it('removes its own products and leaves a shop product with a DEMO- SKU', async () => {
      const { loadDemoCatalog, removeDemoCatalog, countDemoProducts } = await import('@/app/actions/demo-catalog')
      const own = await product({ sku: 'DEMO-777' })
      revalidateTag.mockClear()
      await loadDemoCatalog()
      expect(revalidateTag).toHaveBeenCalled()
      expect(await countDemoProducts()).toBeGreaterThan(0)
      expect((await removeDemoCatalog()).ok).toBe(true)
      expect(await countDemoProducts()).toBe(0)
      expect((await pool.query('SELECT 1 FROM products WHERE id = $1', [own])).rowCount).toBe(1)
    })
  })

  describe('order money', () => {
    const order = async (ref: string, status: string, paymentStatus: string) =>
      Number((await one(
        `INSERT INTO orders (order_number, status, payment_method, payment_status, total) VALUES ($1, $2, 'online', $3, 50) RETURNING id`,
        [ref, status, paymentStatus],
      )).id)
    it('warns that a cancelled paid order still holds the money', async () => {
      const { updateOrderStatus } = await import('@/app/actions/orders')
      expect(await updateOrderStatus(await order('RD-1', 'new', 'paid'), 'cancelled')).toMatchObject({ success: true, refundDue: true })
      expect(await updateOrderStatus(await order('RD-2', 'new', 'unpaid'), 'cancelled')).toMatchObject({ success: true, refundDue: false })
    })
    it('closes an unshipped order after a full refund', async () => {
      const { refundOrder } = await import('@/app/actions/orders')
      await pool.query(`INSERT INTO payment_gateways (code, name, is_active, is_test_mode) VALUES ('liqpay', 'L', true, true)
                        ON CONFLICT (code) DO UPDATE SET is_test_mode = true`)
      const id = await order('RD-3', 'new', 'paid')
      await pool.query(`INSERT INTO payments (gateway_code, order_reference, invoice_id, amount, status) VALUES ('liqpay', 'RD-3', 'TEST-a', 50, 'paid')`)
      expect((await refundOrder(id)).ok).toBe(true)
      expect(await one('SELECT status, payment_status FROM orders WHERE id = $1', [id])).toEqual({ status: 'cancelled', payment_status: 'refunded' })
    })
    it('does not mark a real invoice paid in test mode', async () => {
      const { markPaymentPaid } = await import('@/app/actions/payments')
      const { id } = await one(`INSERT INTO payments (gateway_code, order_reference, invoice_id, amount, status) VALUES ('liqpay', 'RD-4', 'real-1', 50, 'pending') RETURNING id`)
      expect((await markPaymentPaid(Number(id))).ok).toBe(false)
      expect((await one('SELECT status FROM payments WHERE id = $1', [id])).status).toBe('pending')
    })
    it('keeps at least one way to pay', async () => {
      const { updatePaymentMethod } = await import('@/app/actions/settings')
      await pool.query(`INSERT INTO payment_methods (code, name, is_active) VALUES ('cod', 'C', true), ('requisites', 'R', true) ON CONFLICT (code) DO UPDATE SET is_active = true`)
      await pool.query(`UPDATE payment_methods SET is_active = false WHERE code NOT IN ('cod', 'requisites')`)
      expect((await updatePaymentMethod('cod', { isActive: false, config: {} })).ok).toBe(true)
      expect((await updatePaymentMethod('requisites', { isActive: false, config: {} })).ok).toBe(false)
    })
  })

  describe('fixes of the map audit', () => {
    it('counts only received money as campaign and dashboard revenue', async () => {
      await pool.query('TRUNCATE orders, payments CASCADE')
      await pool.query(
        `INSERT INTO orders (order_number, status, payment_status, payment_method, total, utm_source, customer_phone) VALUES
         ('M1', 'new', 'paid', 'online', 100, 'ads', '1'), ('M2', 'new', 'unpaid', 'requisites', 1000, 'ads', '2'),
         ('M3', 'done', 'unpaid', 'cod', 30, 'ads', '3')`,
      )
      const { getCampaignReport, getStatsSummary, getCustomerInsights } = await import('@/app/actions/analytics')
      const { getOrderStats } = await import('@/app/actions/orders')
      expect((await getCampaignReport()).totals).toMatchObject({ orders: 3, revenue: 130 })
      expect(await getStatsSummary(30)).toMatchObject({ revenue: 1130, receivedRevenue: 130 })
      expect((await getOrderStats()).revenue).toBe(130)

      expect((await getCustomerInsights(30)).topCustomers[0].phone).toBe('2')
      session.user.permissions = ['statistics']
      expect((await getCustomerInsights(30)).topCustomers.map((c) => c.phone)).toEqual(['', '', ''])
      session.user.permissions = ['*']
    })

    it('a role gets only the permissions the editor offers', async () => {
      const { saveRole } = await import('@/app/actions/users')
      expect(await saveRole({ code: 'sneaky', name: 'S', permissions: ['*', 'users', 'orders:read', 'nonsense'] })).toMatchObject({ success: true })
      const { rows } = await pool.query(`SELECT permissions FROM roles WHERE code = 'sneaky'`)
      expect(rows[0].permissions).toEqual(['orders:read'])
    })

    it('refuses an order for a deleted product or without any price', async () => {
      const { createOrder } = await import('@/app/actions/orders')
      const base = { customerName: 'A', customerPhone: '0671112233' }
      const item = { name: 'X', price: 10, quantity: 1 }
      expect((await createOrder({ ...base, items: [{ ...item, productId: 999999 }] } as never)).success).toBe(false)
      expect((await createOrder({ ...base, items: [{ ...item, productId: null, price: 0 }] } as never)).success).toBe(false)
    })
  })

  describe('search, copies and the new-order sound', () => {
    it('finds a product by the SKU of its variant', async () => {
      const id = await product({ name_uk: 'Футболка', sku: 'TS', variants_enabled: true })
      await pool.query(
        `INSERT INTO product_variants (product_id, options, sku, price, quantity) VALUES
         ($1, '{"Розмір":"S"}', 'TS_9-S', 10, 1), ($1, '{"Розмір":"M"}', 'TS_9-M', 10, 1)`,
        [id],
      )
      const { getProducts } = await import('@/app/actions/products')
      const { searchTargetProducts } = await import('@/app/actions/promotions')
      const { searchProductsForOrder } = await import('@/app/actions/orders')
      const { adminSearch } = await import('@/app/actions/admin-search')
      expect((await getProducts({ search: 'ts_9-m' })).items.map((p) => p.id)).toEqual([id])
      expect((await searchTargetProducts('TS_9-M')).map((p) => p.id)).toEqual([id])
      expect((await adminSearch('TS_9-M')).products.map((p) => p.id)).toEqual([id])
      expect((await searchProductsForOrder('ts_9-m')).map((p) => p.variantLabel)).toEqual(['M'])
      expect(await searchProductsForOrder('TS_9')).toHaveLength(2)
      // "_" is a character of the SKU, not a wildcard.
      expect(await searchProductsForOrder('TS-9')).toHaveLength(0)
    })

    it('opens the list past the hundredth page', async () => {
      await pool.query(`INSERT INTO products (name_uk, slug, price) SELECT 'Довгий список', 'long-' || g, 1 FROM generate_series(1, 105) g`)
      const { getProducts } = await import('@/app/actions/products')
      const page = (n: number) => getProducts({ search: 'Довгий список', page: n, perPage: 1 })
      expect((await page(101)).items[0].id).not.toBe((await page(100)).items[0].id)
    })

    it('a copy does not take the barcode', async () => {
      const id = await product({ name_uk: 'Зі штрихкодом', barcode: '4820000000017' })
      const { duplicateProduct } = await import('@/app/actions/products')
      const res = await duplicateProduct(id)
      expect((await one('SELECT barcode FROM products WHERE id = $1', [res.id])).barcode).toBeNull()
    })

    it('finds a customer by the full name in any order, recent ones first', async () => {
      await pool.query(
        `INSERT INTO customers (first_name, last_name, phone, created_at, last_order_date) VALUES
         ('Олена', 'Коваль', '+380670000901', NOW() - INTERVAL '3 years', NULL),
         ('Олена', 'Коваль', '+380670000902', NOW() - INTERVAL '4 years', NOW())`,
      )
      const { getCustomers } = await import('@/app/actions/customers')
      const phones = async (search: string) => (await getCustomers({ search })).items.map((c) => c.phone)
      expect(await phones('Олена Коваль')).toEqual(['+380670000902', '+380670000901'])
      expect(await phones('коваль ол')).toHaveLength(2)
    })

    it('an online order counts for the sound once it is paid', async () => {
      const { activeOrdersState } = await import('@/app/actions/admin-search')
      const before = await activeOrdersState()
      const { id } = await order({ status: 'pending_payment' })
      expect(await activeOrdersState()).toEqual(before)
      await pool.query(`UPDATE orders SET status = 'new', payment_status = 'paid' WHERE id = $1`, [id])
      expect(await activeOrdersState()).toEqual({ count: before.count + 1, newestId: id })
      // A cancellation in the same half minute must not hide a new order.
      await pool.query(`UPDATE orders SET status = 'cancelled' WHERE id = $1`, [id])
      const next = await order({})
      expect(await activeOrdersState()).toEqual({ count: before.count + 1, newestId: next.id })
    })
  })

  describe('Nova Poshta labels', () => {
    it('leaves parcels of other carriers out of the file', async () => {
      process.env.NOVA_POSHTA_API_KEY = 'np-key'
      const [{ GET }, { printTtnForOrder }, { NextRequest }] = await Promise.all([
        import('@/app/api/admin/np-label/route'), import('@/app/actions/ttn'), import('next/server'),
      ])
      const nova = await order({ delivery_method: 'nova_poshta', tracking_number: '20450000000001' })
      const ukr = await order({ delivery_method: 'ukrposhta', tracking_number: '0500000000001' })
      const upstream = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('%PDF'))
      try {
        const get = (ids: unknown[]) => GET(new NextRequest(`http://shop/api/admin/np-label?orderIds=${ids.join(',')}`))
        expect((await get([ukr.id])).status).toBe(404)
        expect(upstream).not.toHaveBeenCalled()
        expect((await get([ukr.id, nova.id])).status).toBe(200)
        expect(String(upstream.mock.calls[0][0])).toContain('20450000000001')
        expect(String(upstream.mock.calls[0][0])).not.toContain('0500000000001')
        upstream.mockResolvedValue(new Response('<html>Document not found</html>'))
        const refused = await get([nova.id])
        expect([refused.status, refused.headers.get('content-type')]).toEqual([502, 'text/plain; charset=utf-8'])
        expect((await printTtnForOrder(Number(ukr.id))).ok).toBe(false)
        expect((await printTtnForOrder(Number(nova.id))).ok).toBe(true)
      } finally {
        upstream.mockRestore()
        delete process.env.NOVA_POSHTA_API_KEY
      }
    })
  })

  describe('owner-only actions', () => {
    it('refuses staff even when their role has the technical permissions', async () => {
      session.user.permissions = ['logs', 'system_cron', 'system_updates']
      const [{ clearAdminLogs }, { runCronJobNow }, { applyDbMigrations }, { triggerSelfUpdate }, { clearResolvedErrorLogs }] =
        await Promise.all([
          import('@/app/actions/admin-logs'), import('@/app/actions/cron'), import('@/app/actions/db-migrate'),
          import('@/app/actions/system-update'), import('@/app/actions/error-logs'),
        ])
      await expect(clearAdminLogs(0)).rejects.toThrow('owner only')
      await expect(applyDbMigrations()).rejects.toThrow('owner only')
      await expect(triggerSelfUpdate()).rejects.toThrow('owner only')
      await expect(clearResolvedErrorLogs()).rejects.toThrow('owner only')
      expect((await runCronJobNow('expire-pending')).ok).toBe(false)
    })
  })

  it('never gives a page the address of a shop section', async () => {
    const { createPage, updatePage } = await import('@/app/actions/pages')
    expect(await createPage({ title: 'Catalog', slug: 'catalog' })).toEqual({ success: true })
    const { id, slug } = (await pool.query("SELECT id, slug FROM pages WHERE title = 'Catalog'")).rows[0]
    expect(slug).toBe('catalog-1')
    // A page that already has such an address keeps it until it is edited.
    await pool.query("UPDATE pages SET slug = 'cart' WHERE id = $1", [id])
    const slugAfter = async (wanted: string) => {
      await updatePage(id, { title: 'Catalog', slug: wanted })
      return (await pool.query('SELECT slug FROM pages WHERE id = $1', [id])).rows[0].slug
    }
    expect(await slugAfter('cart')).toBe('cart')
    expect(await slugAfter('admin')).toBe('admin-1')
    expect(await slugAfter('about-us')).toBe('about-us')
  })
})
