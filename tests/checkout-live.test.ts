import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { liveDatabase } from './helpers/live-db'

// Real checkout and order edits against Postgres; see helpers/live-db.ts.
const { invoice, locale } = vi.hoisted(() => ({
  invoice: vi.fn(async () => ({ ok: false, message: 'gateway down' })),
  locale: { value: 'uk' },
}))
vi.mock('next/cache', () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn(), unstable_cache: (fn: unknown) => fn }))
vi.mock('next/headers', () => ({
  headers: async () => new Headers(),
  cookies: async () => ({ get: () => undefined, set: () => {} }),
}))
vi.mock('@/lib/server-errors', () => ({ reportError: vi.fn(async () => {}) }))
vi.mock('@/lib/notifications', () => ({ notifyNewOrder: vi.fn(async () => {}) }))
vi.mock('@/lib/i18n/server', () => ({ getLocale: async () => locale.value }))
vi.mock('@/lib/session', () => {
  const admin = async () => ({ id: 'a', name: 'A', email: 'a@example.com', locale: 'uk' })
  return { getShopUser: async () => null, getAdminUser: admin, assertPermission: admin, assertWritePermission: admin }
})
vi.mock('@/lib/api/rate-limit', async (original) => ({
  ...(await original<typeof import('@/lib/api/rate-limit')>()),
  isRateLimited: async () => false,
}))
vi.mock('@/lib/payments/clients', async (original) => ({
  ...(await original<typeof import('@/lib/payments/clients')>()),
  wayforpayCreateInvoice: invoice,
}))

const live = await liveDatabase('checkout_test')

describe.skipIf(!live.available)('checkout on a live database', () => {
  let pool: typeof import('@/lib/db').pool

  beforeAll(async () => {
    pool = await live.create()
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://shop.example.com')
    await pool.query(`INSERT INTO delivery_methods (code, name, is_active) VALUES ('nova_poshta', 'NP', true)`)
    await pool.query(`INSERT INTO payment_methods (code, name, is_active) VALUES ('cod', 'c', true), ('online', 'o', true)`)
    await pool.query(
      `INSERT INTO payment_gateways (code, name, is_active, is_test_mode, config)
       VALUES ('wayforpay', 'W', true, false, '{"merchantAccount":"m","merchantSecretKey":"s","merchantDomainName":"d"}')`,
    )
  }, 30_000)
  afterAll(live.drop)
  beforeEach(() => {
    locale.value = 'uk'
  })

  let seq = 0
  async function product(extra: Record<string, unknown> = {}) {
    const row = {
      name_uk: 'Куртка', name_ru: 'Куртка зимняя', slug: `p-${++seq}`, price: 100, quantity: 5,
      is_visible: true, is_in_stock: true, ...extra,
    }
    const keys = Object.keys(row)
    const { rows } = await pool.query(
      `INSERT INTO products (${keys.join(',')}) VALUES (${keys.map((_, i) => `$${i + 1}`).join(',')}) RETURNING id`,
      Object.values(row),
    )
    return Number(rows[0].id)
  }
  async function buy(productId: number, extra: Record<string, unknown> = {}) {
    const { createStorefrontOrder } = await import('@/app/actions/shop')
    return createStorefrontOrder({
      firstName: 'Іван', lastName: 'П', phone: '+380671112233', deliveryMethod: 'nova_poshta',
      deliveryCity: 'Київ', deliveryBranch: 'Відділення №1', paymentMethod: 'cod',
      items: [{ productId, quantity: 1 }], ...extra,
    })
  }

  // First: the figure covers every order in the table.
  it('counts refunds and cancelled orders out of the revenue tile', async () => {
    await pool.query(
      `INSERT INTO orders (order_number, status, payment_status, total)
       VALUES ('R1', 'done', 'paid', 100), ('R2', 'done', 'paid', 100), ('R3', 'cancelled', 'paid', 100)`,
    )
    await pool.query(
      `INSERT INTO payments (gateway_code, order_reference, amount, status, refunded_amount) VALUES ('liqpay', 'R2', 100, 'paid', 40)`,
    )
    const { getOrderStats } = await import('@/app/actions/orders')
    expect(await getOrderStats()).toMatchObject({ total: 3, revenue: 160 })
  })

  it('names the order lines in the language of the shopper', async () => {
    const id = await product()
    expect(await buy(id)).toMatchObject({ success: true })
    locale.value = 'ru'
    expect(await buy(id)).toMatchObject({ success: true })
    const { rows } = await pool.query('SELECT name FROM order_items WHERE product_id = $1 ORDER BY id', [id])
    expect(rows.map((r) => r.name)).toEqual(['Куртка', 'Куртка зимняя'])
  })

  it('refuses hidden products and products marked out of stock', async () => {
    expect((await buy(await product({ is_visible: false }))).success).toBe(false)
    expect((await buy(await product({ is_in_stock: false }))).success).toBe(false)
  })

  it('asks for a size when the product got sizes after it was added to the cart', async () => {
    const id = await product({
      variants_enabled: true,
      options: JSON.stringify([{ name: 'Розмір', type: 'text', values: ['M', 'L'] }]),
    })
    const { rows } = await pool.query(
      `INSERT INTO product_variants (product_id, options, price, quantity, is_in_stock)
       VALUES ($1, '{"Розмір":"M"}', 100, 2, true), ($1, '{"Розмір":"L"}', 100, 3, true) RETURNING id`,
      [id],
    )
    expect((await buy(id)).success).toBe(false)
    const items = [{ productId: id, quantity: 1, variantId: Number(rows[0].id) }]
    expect(await buy(id, { items })).toMatchObject({ success: true })
    const { createOneClickOrder } = await import('@/app/actions/shop')
    expect((await createOneClickOrder({ productId: id, name: 'І', phone: '+380671112233' })).success).toBe(false)
  })

  it('writes off the only variant when the cart line does not name it', async () => {
    const id = await product({ variants_enabled: true, quantity: 2 })
    await pool.query(
      `INSERT INTO product_variants (product_id, options, price, quantity, is_in_stock) VALUES ($1, '{"Розмір":"M"}', 100, 2, true)`,
      [id],
    )
    expect(await buy(id)).toMatchObject({ success: true })
    const { createOneClickOrder } = await import('@/app/actions/shop')
    expect(await createOneClickOrder({ productId: id, name: 'І', phone: '+380671112233' })).toMatchObject({ success: true })
    const { rows } = await pool.query('SELECT quantity FROM product_variants WHERE product_id = $1', [id])
    expect(rows[0].quantity).toBe(0)
  })

  it('gives a one-time promo code back when the payment page could not be opened', async () => {
    await pool.query(
      `INSERT INTO promotions (name, type, promo_code, discount_type, discount_value, usage_limit, is_active)
       VALUES ('p', 'promocode', 'ONCE', 'percent', 10, 1, true)`,
    )
    const id = await product()
    expect((await buy(id, { paymentMethod: 'online', promoCode: 'ONCE' })).success).toBe(false)
    expect(invoice).toHaveBeenCalled()
    const { rows } = await pool.query(`SELECT used_count FROM promotions WHERE promo_code = 'ONCE'`)
    expect(rows[0].used_count).toBe(0)
    expect(await buy(id, { promoCode: 'ONCE' })).toMatchObject({ success: true })
  })

  it('drops the old Nova Poshta branch when the branch text changes', async () => {
    const id = await product()
    await buy(id, { deliveryCityRef: 'c', deliveryWarehouseRef: 'w' })
    const { rows } = await pool.query('SELECT order_id AS id FROM order_items WHERE product_id = $1', [id])
    const { updateOrderDelivery } = await import('@/app/actions/orders')
    const refs = async () =>
      (await pool.query('SELECT delivery_city_ref AS c, delivery_warehouse_ref AS w FROM orders WHERE id = $1', [rows[0].id]))
        .rows[0]
    await updateOrderDelivery(rows[0].id, { deliveryCity: 'Київ', deliveryBranch: 'Відділення №1' })
    expect(await refs()).toEqual({ c: 'c', w: 'w' })
    await updateOrderDelivery(rows[0].id, { deliveryBranch: 'Відділення №2' })
    expect(await refs()).toEqual({ c: 'c', w: null })
  })
})
