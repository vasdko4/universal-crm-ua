import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { liveDatabase } from './helpers/live-db'

const { shopper } = vi.hoisted(() => ({ shopper: { value: null as { id: string } | null } }))
vi.mock('next/cache', () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn(), unstable_cache: (fn: unknown) => fn }))
vi.mock('next/headers', () => ({
  headers: async () => new Headers(),
  cookies: async () => ({ get: () => undefined, set: () => {} }),
}))
vi.mock('@/lib/server-errors', () => ({ reportError: vi.fn(async () => {}) }))
vi.mock('@/lib/notifications', () => ({ notifyNewOrder: vi.fn(async () => {}) }))
vi.mock('@/lib/i18n/server', () => ({ getLocale: async () => 'uk' }))
vi.mock('@/lib/session', () => ({ getShopUser: async () => shopper.value, getAdminUser: async () => null }))
vi.mock('@/lib/api/rate-limit', async (original) => ({
  ...(await original<typeof import('@/lib/api/rate-limit')>()),
  isRateLimited: async () => false,
}))

const live = await liveDatabase('exact_sums_test')

describe.skipIf(!live.available)('checkout at the exact limit', () => {
  let pool: typeof import('@/lib/db').pool
  const customer = {
    firstName: 'Іван', lastName: 'П', phone: '+380671112233', deliveryMethod: 'nova_poshta',
    deliveryCity: 'Київ', deliveryBranch: 'Відділення №1', paymentMethod: 'cod',
  }
  let seq = 0
  async function product(price: number, axis?: string, values: string[] = []) {
    const { rows } = await pool.query(
      `INSERT INTO products (name_uk, slug, price, quantity, is_visible, is_in_stock, variants_enabled, options)
       VALUES ('Товар', $1, $2, 5, true, true, $3, $4) RETURNING id`,
      [`p-${++seq}`, price, Boolean(axis), JSON.stringify(axis ? [{ name: axis, values }] : [])],
    )
    const id = Number(rows[0].id)
    for (const value of values) {
      await pool.query(
        `INSERT INTO product_variants (product_id, options, price, quantity, is_in_stock) VALUES ($1, $2, $3, 5, true)`,
        [id, { [axis as string]: value }, price],
      )
    }
    return id
  }

  beforeAll(async () => {
    pool = await live.create()
    await pool.query(
      `INSERT INTO delivery_methods (code, name, is_active, config) VALUES ('nova_poshta', 'NP', true, '{"price":"80","freeFrom":"300"}')`,
    )
    await pool.query(`INSERT INTO payment_methods (code, name, is_active) VALUES ('cod', 'c', true)`)
    await pool.query(
      `INSERT INTO store_settings (id, min_order) VALUES (1, '{"enabled":true,"amount":300}')
       ON CONFLICT (id) DO UPDATE SET min_order = EXCLUDED.min_order`,
    )
  }, 30_000)
  afterAll(live.drop)

  it('accepts prices that add up to the minimum, with free delivery and the promo code', async () => {
    const prices = [148.77, 73.55, 24.69, 26.09, 26.9]
    expect(prices.reduce((s, p) => s + p, 0)).toBeLessThan(300)
    const items: { productId: number; quantity: number }[] = []
    for (const price of prices) items.push({ productId: await product(price), quantity: 1 })
    const { createStorefrontOrder } = await import('@/app/actions/shop')
    expect(await createStorefrontOrder({ ...customer, items })).toMatchObject({ success: true, total: 300 })

    await pool.query(
      `INSERT INTO promotions (type, name, discount_type, discount_value, promo_code, target_type, min_order_amount, starts_at, is_active)
       VALUES ('promocode', 'P', 'fixed', 50, 'FROM300', 'all', 300, NOW() - interval '1 day', true)`,
    )
    expect(await createStorefrontOrder({ ...customer, items, promoCode: 'FROM300' })).toMatchObject({
      success: true, discount: 50, total: 330,
    })
  })

  it('sells a product whose only option is not a choice: the page shows no selector for it', async () => {
    const id = await product(400, 'Типорозмір акумулятора', ['AA', 'AAA'])
    const { createStorefrontOrder, createOneClickOrder } = await import('@/app/actions/shop')
    expect(await createStorefrontOrder({ ...customer, items: [{ productId: id, quantity: 1 }] })).toMatchObject({ success: true })
    expect(await createOneClickOrder({ productId: id, name: 'Іван', phone: '+380671112233' })).toMatchObject({ success: true })
  })

  it('still asks for a real choice', async () => {
    const id = await product(400, 'Розмір', ['S', 'M'])
    const { createStorefrontOrder } = await import('@/app/actions/shop')
    expect(await createStorefrontOrder({ ...customer, items: [{ productId: id, quantity: 1 }] })).toMatchObject({ success: false })
  })

  it('gives the account page the delivery price that is part of the total', async () => {
    await pool.query(`INSERT INTO "user" (id, name, email, "emailVerified") VALUES ('u1', 'U', 'u@example.com', true)`)
    await pool.query(`UPDATE delivery_methods SET config = '{"price":"80"}'`)
    shopper.value = { id: 'u1' }
    const { createStorefrontOrder, getMyOrderDetail } = await import('@/app/actions/shop')
    const res = await createStorefrontOrder({ ...customer, items: [{ productId: await product(400), quantity: 1 }] })
    if (!res.success) throw new Error('order failed')
    const order = (await getMyOrderDetail(res.orderId))?.order
    expect([Number(order?.deliveryCost), Number(order?.total)]).toEqual([80, 480])
    shopper.value = null
  })

  it('places an online order covered by the promo code without an invoice', async () => {
    await pool.query(`INSERT INTO payment_methods (code, name, is_active) VALUES ('online', 'o', true)`)
    await pool.query(
      `INSERT INTO payment_gateways (code, name, is_active, is_test_mode, config)
       VALUES ('monobank', 'M', true, false, '{"token":"t"}')
       ON CONFLICT (code) DO UPDATE SET is_active = true, is_test_mode = false, config = EXCLUDED.config`,
    )
    await pool.query(`UPDATE delivery_methods SET config = '{}'`)
    await pool.query(
      `INSERT INTO promotions (type, name, discount_type, discount_value, promo_code, target_type, starts_at, is_active)
       VALUES ('promocode', 'F', 'percentage', 100, 'FREE', 'all', NOW() - interval '1 day', true)`,
    )
    const id = await product(400)
    const { createStorefrontOrder } = await import('@/app/actions/shop')
    const order = { ...customer, paymentMethod: 'online', promoCode: 'FREE', items: [{ productId: id, quantity: 1 }], idempotencyKey: '6f1c2a34-8a11-4d0e-9a51-0c8f0f5f7a10' }
    const first = await createStorefrontOrder(order)
    expect(first).toMatchObject({ success: true, total: 0 })
    expect(first).not.toHaveProperty('paymentUrl', expect.any(String))
    expect((await pool.query('SELECT quantity FROM products WHERE id = $1', [id])).rows[0].quantity).toBe(4)
    expect((await pool.query('SELECT status FROM orders ORDER BY id DESC LIMIT 1')).rows[0].status).toBe('new')
    // The same submit again answers with the same order at once.
    expect(await createStorefrontOrder(order)).toMatchObject({ success: true })
  })

  it('answers for every line of a cart longer than one order may be', async () => {
    const id = await product(100)
    const { getFreshCartLines } = await import('@/app/actions/cart')
    expect(await getFreshCartLines(Array.from({ length: 51 }, () => ({ id })))).toHaveLength(51)
  })
})
