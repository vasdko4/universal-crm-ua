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

  it('adds the delivery price set by the shop, and drops it from the free amount up', async () => {
    const price = (config: object) =>
      pool.query(`UPDATE delivery_methods SET config = $1 WHERE code = 'nova_poshta'`, [config])
    const id = await product()
    const order = async (quantity: number) => {
      const res = await buy(id, { items: [{ productId: id, quantity }] })
      if (!res.success) throw new Error('order failed')
      const { rows } = await pool.query(
        `SELECT total::float, delivery_cost::float AS cost, delivery_free AS free FROM orders WHERE id = $1`, [res.orderId],
      )
      await pool.query(`DELETE FROM orders WHERE id = $1`, [res.orderId])
      return { ...rows[0], shown: res.total }
    }
    await price({ price: '80.5', freeFrom: '200' })
    expect(await order(1)).toEqual({ total: 180.5, cost: 80.5, free: false, shown: 180.5 })
    expect(await order(2)).toEqual({ total: 200, cost: 0, free: true, shown: 200 })
    await price({})
    expect(await order(1)).toEqual({ total: 100, cost: 0, free: false, shown: 100 })
  })

  it('refuses the courier outside of the zone even when the form is skipped', async () => {
    await pool.query(
      `INSERT INTO delivery_methods (code, name, is_active, config) VALUES ('courier', 'C', true, $1), ('np_courier', 'N', true, '{"price":"150"}')`,
      [{ cash: '1', zone: '{"center":[50.45,30.52],"km":20}' }],
    )
    let at = { lat: 49.84, lon: 24.03 }
    vi.stubGlobal('fetch', async () => Response.json({ data: [{ Addresses: [{ Present: 'вул. Садова', Location: at }] }] }))
    const id = await product()
    const send = (street: string, deliveryMethod = 'courier') =>
      buy(id, {
        deliveryMethod, deliveryBranch: undefined, deliveryCityRef: 'e718a680-4b33-11e4-ab6d-005056801329',
        deliveryAddress: `${street}, буд. 3`, deliveryFlat: 'кв. 5',
      })
    const saved = async (res: Awaited<ReturnType<typeof send>>) => {
      if (!res.success) throw new Error('order failed')
      const { rows } = await pool.query(
        `SELECT delivery_method AS method, delivery_address AS address, delivery_cost::float AS cost,
                (SELECT COUNT(*)::int FROM order_history WHERE order_id = o.id AND message LIKE '%в зоні%') AS notes
           FROM orders o WHERE id = $1`, [res.orderId],
      )
      await pool.query('DELETE FROM orders WHERE id = $1', [res.orderId])
      return rows[0]
    }
    expect(await send('вул. Садова')).toMatchObject({ success: false, error: expect.stringContaining('не доставляє') })
    expect(await saved(await send('вул. Садова', 'np_courier'))).toEqual({ method: 'np_courier', address: 'вул. Садова, буд. 3, кв. 5', cost: 150, notes: 0 })
    at = { lat: 50.46, lon: 30.5 }
    expect(await saved(await send('вул. Садова'))).toMatchObject({ method: 'courier', notes: 0 })
    // Nobody knows such a street: the order is taken, the staff are told.
    expect(await saved(await send('вул. Вигадана'))).toMatchObject({ method: 'courier', notes: 1 })
    vi.unstubAllGlobals()
  })

  // Before other orders are added: the figure covers every order in the table.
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

  it('calls a cart recovered only when it had really been left behind', async () => {
    const id = await product()
    const status = async (token: string, age: string) => {
      await pool.query(
        `INSERT INTO abandoned_carts (token, customer_phone, status, created_at) VALUES ($1, '+380671112233', 'open', NOW() - $2::interval)`,
        [token, age],
      )
      expect((await buy(id, { cartToken: token })).success).toBe(true)
      return (await pool.query('SELECT status FROM abandoned_carts WHERE token = $1', [token])).rows[0].status
    }
    expect(await status('cart-token-ordinary-01', '3 minutes')).toBe('dismissed')
    expect(await status('cart-token-returned-01', '1 day')).toBe('recovered')
  })

  it('closes the cart that the form saved again when the same order is sent twice', async () => {
    const id = await product()
    const token = 'cart-token-back-000001'
    const send = { cartToken: token, idempotencyKey: '5f0c1f6e-5a3c-4c55-9d0e-0f4e2f1f7a11' }
    await pool.query(`INSERT INTO abandoned_carts (token, status) VALUES ($1, 'open')`, [token])
    const first = await buy(id, send)
    await pool.query(`UPDATE abandoned_carts SET status = 'open', recovered_order_number = NULL WHERE token = $1`, [token])
    const again = await buy(id, send)
    expect(again).toMatchObject({ success: true, orderNumber: (first as { orderNumber: string }).orderNumber })
    const { rows } = await pool.query('SELECT status, recovered_order_number AS n FROM abandoned_carts WHERE token = $1', [token])
    expect(rows[0]).toEqual({ status: 'dismissed', n: (first as { orderNumber: string }).orderNumber })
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
    // The same customer, saved by an import in another phone format.
    await pool.query(`DELETE FROM customers WHERE phone LIKE '%671112233'`)
    const old = (await pool.query(`INSERT INTO customers (first_name, phone) VALUES ('Старий', '380671112233') RETURNING id`)).rows[0].id
    expect(await createOneClickOrder({ productId: id, name: 'І', phone: '+380671112233' })).toMatchObject({ success: true })
    const linked = await pool.query('SELECT customer_id FROM orders ORDER BY id DESC LIMIT 1')
    expect(linked.rows[0].customer_id).toBe(old)
    const { rows } = await pool.query('SELECT quantity FROM product_variants WHERE product_id = $1', [id])
    expect(rows[0].quantity).toBe(0)
  })

  it('refuses a product or a variant without a price', async () => {
    expect((await buy(await product({ price: 0 }))).success).toBe(false)
    const id = await product({ variants_enabled: true })
    await pool.query(
      `INSERT INTO product_variants (product_id, options, price, quantity, is_in_stock) VALUES ($1, '{"Розмір":"M"}', 0, 2, true)`,
      [id],
    )
    expect((await buy(id)).success).toBe(false)
  })

  it('does not hand an order over to another phone with the same idempotency key', async () => {
    const id = await product()
    const idempotencyKey = '3f0e7a54-5a0f-4b39-9f61-0c3a6f1d2b11'
    const first = await buy(id, { idempotencyKey, phone: '067 111 22 33' })
    const token = async () =>
      (await pool.query('SELECT guest_access_token_hash h FROM orders WHERE idempotency_key = $1', [idempotencyKey])).rows[0].h
    const before = await token()
    const other = await buy(id, { idempotencyKey, phone: '+380501112233' })
    if (!first.success || !other.success) throw new Error('both orders must go through')
    expect(other.orderNumber).not.toBe(first.orderNumber)
    expect(await token()).toBe(before)
    // The shopper's own repeat still gets the same order, however the phone is typed.
    expect(await buy(id, { idempotencyKey, phone: '+380671112233' })).toMatchObject({ orderNumber: first.orderNumber })
  })

  it('shows switched-off variants nowhere and sells preorder variants', async () => {
    const { getProductById } = await import('@/lib/shop/queries')
    const options = JSON.stringify([{ name: 'Розмір', type: 'text', values: ['M', 'L'] }])
    const variants = (id: number, qty: number) =>
      pool.query(
        `INSERT INTO product_variants (product_id, options, price, quantity, is_in_stock)
         VALUES ($1, '{"Розмір":"M"}', 70, $2, true), ($1, '{"Розмір":"L"}', 80, $2, true)`,
        [id, qty],
      )
    const off = await product({ options, variants_enabled: false })
    await variants(off, 3)
    expect((await getProductById(off))?.product).toMatchObject({ variantsEnabled: false, variants: [], price: 100 })
    const pre = await product({ options, variants_enabled: true, quantity: 0, availability_mode: 'preorder' })
    await variants(pre, 0)
    expect((await getProductById(pre))?.product.variants.map((v) => v.inStock)).toEqual([true, true])
    // Neither a restart nor a repeated migration switches them back on.
    const { applyMigrations } = await import('@/lib/db/migrate-runner')
    expect(await applyMigrations()).toMatchObject({ ok: true })
    const { rows } = await pool.query('SELECT variants_enabled v FROM products WHERE id = $1', [off])
    expect(rows[0].v).toBe(false)
  })

  it('filters by the exact facet value and by real availability', async () => {
    const { getCatalogProducts } = await import('@/lib/shop/queries')
    const [a, b] = [await product({ is_in_stock: false }), await product()]
    await pool.query(
      `INSERT INTO product_characteristics (product_id, name, value) VALUES ($1, 'Розмір', '42'), ($2, 'Розмір', '420')`,
      [a, b],
    )
    const ids = async (value: string, inStockOnly = false) =>
      (await getCatalogProducts({ charFilters: [{ name: 'Розмір', value }], inStockOnly })).items.map((p) => p.id)
    expect(await ids('42')).toEqual([a])
    expect(await ids('42', true)).toEqual([])
    expect(await ids('420', true)).toEqual([b])
  })

  it('says "from" when sizes cost differently or the admin asked for it', async () => {
    const { getProductById } = await import('@/lib/shop/queries')
    const { formatProductPrice } = await import('@/lib/shop/format')
    const shown = async (id: number, lang: 'uk' | 'ru' = 'uk') => formatProductPrice((await getProductById(id, lang))!.product, lang)
    expect(await shown(await product({ price: 150 }))).toBe('150 ₴')
    expect(await shown(await product({ price: 150, price_from: true }), 'ru')).toBe('от 150 ₴')
    expect(await shown(await product({ price: 150, unit: 'м²' }))).toBe('150 ₴ / м²')
    expect(await shown(await product({ price: 150, unit: 'Шт.' }))).toBe('150 ₴')
    const sizes = async (...prices: number[]) => {
      const id = await product({ price: prices[0], price_from: true, variants_enabled: true, options: JSON.stringify([{ name: 'Розмір', type: 'text', values: ['M', 'L'] }]) })
      for (const [i, price] of prices.entries()) {
        await pool.query(`INSERT INTO product_variants (product_id, options, price, quantity, is_in_stock) VALUES ($1, $2, $3, 2, true)`, [id, JSON.stringify({ Розмір: 'ML'[i] }), price])
      }
      return id
    }
    expect(await shown(await sizes(100, 130))).toBe('від 100 ₴')
    expect(await shown(await sizes(100, 100))).toBe('100 ₴')
  })

  it('refreshes the price and stock of a saved cart', async () => {
    const { getFreshCartLines } = await import('@/app/actions/cart')
    const { withFreshPrices } = await import('@/lib/shop/cart-context')
    const id = await product({ price: 150, quantity: 2 })
    const hidden = await product({ is_visible: false })
    const fresh = await getFreshCartLines([{ id }, { id: hidden }])
    expect(fresh).toEqual([{ id, variantId: null, name: 'Куртка', price: 150, maxQuantity: 2 }])
    expect((await getFreshCartLines([{ id }], 'ru'))?.[0].name).toBe('Куртка зимняя')
    const line = { key: `${id}::`, id, name: 'x', price: 100, image: null, quantity: 5, maxQuantity: 9 }
    expect(withFreshPrices([line], fresh)[0]).toMatchObject({ price: 150, quantity: 2 })
  })

  it('applies the automatic promotion to a one-click order', async () => {
    const id = await product({ price: 200 })
    const { rows } = await pool.query(
      `INSERT INTO promotions (name, type, discount_type, discount_value, target_type, target_product_ids, usage_limit, is_active)
       VALUES ('auto', 'discount', 'percentage', 10, 'products', $1, 1, true) RETURNING id`,
      [JSON.stringify([id])],
    )
    const { createOneClickOrder } = await import('@/app/actions/shop')
    const click = () => createOneClickOrder({ productId: id, name: 'І', phone: '+380671112233' })
    expect(await click()).toMatchObject({ success: true, total: 180 })
    const used = await pool.query('SELECT used_count FROM promotions WHERE id = $1', [rows[0].id])
    expect(used.rows[0].used_count).toBe(1)
    // The limit is reached: the full price, and no badge on the storefront.
    expect(await click()).toMatchObject({ success: true, total: 200 })
    const { getActivePromotions } = await import('@/lib/shop/queries')
    expect((await getActivePromotions()).map((p) => p.id)).not.toContain(rows[0].id)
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
    const { rows: history } = await pool.query(`SELECT message FROM order_history WHERE order_id = $1 AND type = 'delivery' ORDER BY id`, [rows[0].id])
    expect(history.map((h) => h.message)).toEqual([expect.stringContaining('Київ, Відділення №1'), expect.stringContaining('Відділення №2')])
  })
})
