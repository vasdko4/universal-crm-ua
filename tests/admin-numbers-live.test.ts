import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { Client } from 'pg'

// Statistics compared with numbers counted by hand, and a few admin actions, on
// a real Postgres. Same convention as settle-payment-live.test.ts: skipped
// without a server, runs in a throwaway database.
const ADMIN_URL = process.env.TEST_DATABASE_URL ?? 'postgresql://postgres:postgres@localhost:5432/postgres'
const DB_NAME = `admin_numbers_${process.pid}_${Date.now()}`

const { user, telegram, sendTelegramMessage } = vi.hoisted(() => ({
  user: { id: 'u1', name: 'Admin', email: 'a@example.com', locale: 'uk', permissions: ['*'] },
  telegram: { telegramBotToken: `1:${'a'.repeat(35)}`, telegramChatId: '' },
  sendTelegramMessage: vi.fn(async () => true),
}))
vi.mock('server-only', () => ({}))
vi.mock('next/cache', () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn(), unstable_cache: (fn: unknown) => fn }))
vi.mock('next/headers', () => ({ headers: async () => new Headers(), cookies: async () => ({ get: () => undefined }) }))
vi.mock('@/lib/session', () => ({
  getAdminUser: async () => user,
  getAdminUserWithPermission: async () => user,
  getAdminUserWithWritePermission: async () => user,
  staffTwoFactorSatisfied: async () => true,
  mustEnrollTwoFactor: async () => false,
  assertPermission: async () => user,
  assertWritePermission: async () => user,
}))
vi.mock('@/lib/api/rate-limit', () => ({ isRateLimited: async () => false, clientIpFromHeaders: () => 'unknown' }))
vi.mock('@/lib/store-settings', () => ({
  STORE_SETTINGS_TAG: 'settings',
  getStoreSettingsInternal: async () => ({ storeName: 'Shop', notifications: telegram }),
}))
vi.mock('@/lib/notifications', () => ({ sendTelegramMessage, notifyShippedOrder: vi.fn(), notifyNewOrder: vi.fn() }))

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

describe.skipIf(!available)('admin numbers on a live database', () => {
  let pool: typeof import('@/lib/db').pool
  const one = async (sql: string, params: unknown[] = []) => (await pool.query(sql, params)).rows[0]

  beforeAll(async () => {
    await onServer(`CREATE DATABASE ${DB_NAME}`)
    const url = new URL(ADMIN_URL)
    url.pathname = `/${DB_NAME}`
    vi.stubEnv('DATABASE_URL', url.toString())
    ;({ pool } = await import('@/lib/db'))
    for (const file of ['db/schema.sql', 'db/migrate.sql']) {
      await pool.query(readFileSync(resolve(import.meta.dirname, '..', file), 'utf8'))
    }
    // First minute of a seven-day window in Kyiv.
    const start = `((date_trunc('day', NOW() AT TIME ZONE 'Europe/Kyiv') - INTERVAL '6 days') AT TIME ZONE 'Europe/Kyiv')`
    await pool.query(`
      INSERT INTO products (id, name_uk, slug, price, quantity) VALUES (1, 'Один', 'one', 100, 50), (2, 'Два', 'two', 300, 50);
      INSERT INTO categories (id, name_uk, name_ru, slug) VALUES (1, 'Усе', 'Всё', 'all'), (2, 'Дороге', 'Дорогое', 'dear');
      INSERT INTO product_category (product_id, category_id) VALUES (1, 1), (2, 1), (2, 2);
      INSERT INTO orders (id, order_number, status, payment_status, payment_method, items_total, discount_total, delivery_cost, total, created_at) VALUES
        (1, 'A', 'done', 'unpaid', 'cod', 500, 50, 0, 450, NOW()),
        (2, 'B', 'accepted', 'partially_refunded', 'online', 400, 0, 0, 400, NOW()),
        (3, 'C', 'cancelled', 'paid', 'online', 1000, 0, 0, 1000, NOW()),
        (4, 'D', 'pending_payment', 'unpaid', 'online', 1000, 0, 0, 1000, NOW()),
        (5, 'E', 'done', 'refunded', 'online', 1000, 0, 0, 1000, NOW()),
        (6, 'F', 'done', 'paid', 'online', 100, 0, 0, 100, ${start} - INTERVAL '1 minute'),
        (7, 'G', 'shipped', 'unpaid', 'requisites', 300, 0, 80, 380, ${start}),
        (8, 'H', 'new', 'partially_refunded', 'online', 300, 0, 0, 300, NOW());
      INSERT INTO payments (order_reference, gateway_code, amount, refunded_amount, status) VALUES
        ('B', 'liqpay', 400, 100, 'partially_refunded'), ('E', 'liqpay', 1000, 1000, 'refunded'),
        ('H', 'liqpay', 300, 100, 'partially_refunded');
      INSERT INTO order_items (order_id, product_id, name, price, cost_price, quantity, total) VALUES
        (1, 1, 'Один', 100, 60, 2, 200), (1, 2, 'Два', 300, NULL, 1, 300),
        (2, 1, 'Один', 100, 60, 4, 400), (3, 1, 'Один', 100, 60, 10, 1000), (4, 1, 'Один', 100, 60, 10, 1000),
        (5, 1, 'Один', 100, 60, 10, 1000), (6, 1, 'Один', 100, 60, 1, 100),
        (7, 2, 'Два', 300, NULL, 1, 300), (8, 2, 'Два', 300, NULL, 1, 300);
      INSERT INTO analytics_events (type, path, session_id, product_id, is_bot) VALUES
        ('product_view', '/product/one', 's1', 1, false), ('add_to_cart', '/product/one', 's1', 1, false),
        ('pageview', '/checkout', 's1', NULL, false),
        ('product_view', '/product/one', 'b1', 1, true), ('add_to_cart', '/product/one', 'b1', 1, true),
        ('pageview', '/checkout', 'b2', NULL, true);
      SELECT setval('products_id_seq', 100); SELECT setval('orders_id_seq', 100);
    `)
  }, 30_000)

  afterAll(async () => {
    await pool?.end()
    await onServer(`DROP DATABASE IF EXISTS ${DB_NAME} WITH (FORCE)`)
    vi.unstubAllEnvs()
  })

  it('the summary: money, profit and margin', async () => {
    const { getStatsSummary, getRevenueTimeseries } = await import('@/app/actions/analytics')
    const s = await getStatsSummary(7)
    expect(s).toMatchObject({
      orders: 4, // A B G H
      revenue: 1330, // 450 + (400 - 100) + 380 + (300 - 100)
      receivedRevenue: 950, // without G
      costTotal: 360, // 6 x 60
      costUnknownItems: 3,
      // A: 200 less 10 % less 120 = 60; B: 400 - 240 - 100 = 60. The refund of H
      // is not taken from it: the profit of H is unknown and was never added.
      profit: 120,
      profitMargin: 25, // of 180 + 300
      trends: { orders: 300, revenue: 1230, profit: 200 }, // F: 1 order, 100, 40
    })
    const days = await getRevenueTimeseries(7)
    expect(days).toHaveLength(7)
    expect(days.reduce((sum, d) => sum + d.revenue, 0)).toBe(1330)
    expect(days.reduce((sum, d) => sum + d.profit, 0)).toBe(120)
  })

  it('bestsellers, top products and categories', async () => {
    const { getBestsellers, getCategorySales, getTopProductsPeriod } = await import('@/app/actions/analytics')
    expect((await getBestsellers()).map((r) => [r.productId, r.unitsSold, r.revenue, r.ordersCount])).toEqual([
      [1, 7, 680, 3],
      [2, 3, 870, 3],
    ])
    expect((await getTopProductsPeriod(7)).map((r) => [r.productId, r.unitsSold, r.revenue, r.profit])).toEqual([
      [2, 3, 870, 0],
      [1, 6, 580, 220],
    ])
    expect(await getCategorySales(7)).toEqual([
      { name: 'Усе', unitsSold: 9, revenue: 1450 },
      { name: 'Дороге', unitsSold: 3, revenue: 870 },
    ])
  })

  it('bots are not shoppers', async () => {
    const { getCheckoutFunnel, getProductAnalytics } = await import('@/app/actions/analytics')
    expect((await getCheckoutFunnel()).stages.slice(0, 2).map((s) => s.value)).toEqual([1, 1])
    expect(await getProductAnalytics(1)).toMatchObject({ views: 1, addToCarts: 1, cartRate: 100 })
  })

  it('a reopened order that finds too little stock says so', async () => {
    const { createOrder, updateOrderStatus } = await import('@/app/actions/orders')
    const { id: productId } = await one(`INSERT INTO products (name_uk, slug, price, quantity) VALUES ('Чашка', 'cup', 10, 5) RETURNING id`)
    const notes = async (orderId: number) =>
      (await pool.query(`SELECT message FROM order_history WHERE order_id = $1 AND message LIKE '%остатка%'`, [orderId])).rows.map((r) => r.message)
    const res = await createOrder({ items: [{ productId, name: 'Чашка', price: 10, quantity: 5 }] })
    const orderId = res.id as number

    await updateOrderStatus(orderId, 'cancelled')
    await updateOrderStatus(orderId, 'new')
    expect(await notes(orderId)).toEqual([])

    await updateOrderStatus(orderId, 'cancelled')
    await pool.query('UPDATE products SET quantity = 2 WHERE id = $1', [productId])
    expect((await updateOrderStatus(orderId, 'new')).success).toBe(true)
    expect((await one('SELECT quantity FROM products WHERE id = $1', [productId])).quantity).toBe(0)
    expect(await notes(orderId)).toEqual([expect.stringContaining('«Чашка»: нужно 5, списано 2')])
  })

  it('an import updates a product whose variants are switched on but not created', async () => {
    const { runImport } = await import('@/app/actions/import')
    await pool.query(`INSERT INTO products (name_uk, slug, sku, price, quantity, variants_enabled) VALUES ('Без розмірів', 'nosize', 'NS', 10, 1, true)`)
    const sized = await one(`INSERT INTO products (name_uk, slug, sku, price, quantity, variants_enabled) VALUES ('З розмірами', 'sized', 'SZ', 10, 1, true) RETURNING id`)
    await pool.query(`INSERT INTO product_variants (product_id, options, price, quantity) VALUES ($1, '{"Розмір":"M"}', 10, 1)`, [sized.id])
    await runImport('a.csv', 'csv', [
      { sku: 'NS', price: '25', quantity: '7' },
      { sku: 'SZ', price: '25', quantity: '7' },
    ])
    const { rows } = await pool.query(`SELECT sku, price::float, quantity FROM products WHERE sku IN ('NS', 'SZ') ORDER BY sku`)
    expect(rows).toEqual([
      { sku: 'NS', price: 25, quantity: 7 },
      { sku: 'SZ', price: 10, quantity: 1 },
    ])
  })

  it('the Telegram test takes every chat id that real messages take', async () => {
    const { sendTestTelegram } = await import('@/app/actions/notifications')
    for (const [id, ok] of [['@my_shop', true], ['-1001234567890', true], ['42', true], ['my shop', false], ['@', false]] as const) {
      telegram.telegramChatId = id
      expect([id, (await sendTestTelegram()).success]).toEqual([id, ok])
    }
  })

  it('POST /api/orders does not answer "success" to an order that was not created', async () => {
    const { POST } = await import('@/app/api/orders/route')
    const { NextRequest } = await import('next/server')
    const res = await POST(
      new NextRequest('https://shop.test/api/orders', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ items: [{ productId: 1, name: 'Один', price: 100, quantity: 900 }] }),
      }),
    )
    expect(res.status).toBe(400)
    expect(await res.json()).toMatchObject({ success: false, error: expect.stringContaining('Недостатньо') })
  })
})
