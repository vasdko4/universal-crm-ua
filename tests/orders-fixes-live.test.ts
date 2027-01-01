import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { liveDatabase } from './helpers/live-db'

// Orders, stock and payments on a real Postgres; skipped without a server.
const { fetchMock } = vi.hoisted(() => ({ fetchMock: vi.fn() }))
const user = { id: 'u1', name: 'Admin', email: 'a@example.com', locale: 'uk', permissions: ['*'] }

vi.mock('server-only', () => ({}))
vi.mock('next/cache', () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn(), unstable_cache: (fn: unknown) => fn }))
vi.mock('next/headers', () => ({ headers: async () => new Headers(), cookies: async () => ({ get: () => undefined }) }))
vi.mock('@/lib/session', () => ({
  getAdminUser: async () => user,
  assertPermission: async () => user,
  assertWritePermission: async () => user,
  requirePermission: async () => user,
}))
vi.mock('@/lib/api/rate-limit', () => ({ isRateLimited: async () => false, clientIpFromHeaders: () => 'unknown' }))
vi.mock('@/lib/http', async (original) => ({ ...(await original<object>()), fetchWithTimeout: fetchMock }))
vi.mock('@/lib/checkbox-queue', () => ({ queueRefundReceipts: async () => {}, queueFiscalReceipt: async () => {} }))
vi.mock('@/lib/notifications', () => ({
  notifyNewOrder: async () => {},
  notifyShippedOrder: async () => {},
  enqueueNotification: async () => true,
}))

const live = await liveDatabase('orders_fixes')

describe.skipIf(!live.available)('orders on a live database', () => {
  let pool: typeof import('@/lib/db').pool
  let n = 0

  beforeAll(async () => {
    pool = await live.create()
    await pool.query(
      `INSERT INTO payment_gateways (code, name, is_active, is_test_mode, config)
       VALUES ('wayforpay', 'W', true, false, '{"merchantAccount":"m","merchantSecretKey":"s","merchantDomainName":"d"}'),
              ('monobank', 'M', true, false, '{"token":"t"}')
       ON CONFLICT (code) DO UPDATE SET is_active = true, is_test_mode = false, config = EXCLUDED.config`,
    )
  }, 30_000)
  afterAll(live.drop)
  beforeEach(() => void fetchMock.mockReset())

  const one = async (sql: string, args: unknown[]) => (await pool.query(sql, args)).rows[0]

  async function seed(o: { status?: string; payment?: string; variant?: number | null; gateway?: string; paid?: string }) {
    const ref = `F${++n}`
    const product = await one(
      `INSERT INTO products (name_uk, slug, price, quantity, is_in_stock) VALUES ('p', $1, 100, 10, true) RETURNING id`,
      [`p-${ref}`],
    )
    const order = await one(
      `INSERT INTO orders (order_number, status, payment_status, payment_method, items_total, total)
       VALUES ($1, $2, $3, 'online', 100, 100) RETURNING id`,
      [ref, o.status ?? 'new', o.payment ?? 'paid'],
    )
    await pool.query(
      `INSERT INTO order_items (order_id, product_id, variant_id, name, price, quantity, total) VALUES ($1, $2, $3, 'p', 100, 2, 200)`,
      [order.id, product.id, o.variant ?? null],
    )
    const payment = await one(
      `INSERT INTO payments (gateway_code, order_reference, invoice_id, amount, status) VALUES ($2, $1, 'inv', 100, $3) RETURNING id`,
      [ref, o.gateway ?? 'wayforpay', o.paid ?? 'paid'],
    )
    return { ref, orderId: Number(order.id), productId: Number(product.id), paymentId: Number(payment.id) }
  }
  const pay = (id: number) =>
    one('SELECT status, refunded_amount::float AS refunded, pending_refund_amount::float AS pending FROM payments WHERE id = $1', [id])
  const stock = (id: number) => one('SELECT quantity, is_in_stock FROM products WHERE id = $1', [id])
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })

  it('does not send a refund twice after a timeout', async () => {
    const { refundPayment } = await import('@/app/actions/payments')
    const s = await seed({})
    fetchMock.mockRejectedValueOnce(new Error('timeout'))
    expect(await refundPayment(s.paymentId, 50)).toMatchObject({ ok: false, ambiguous: true })
    expect(await pay(s.paymentId)).toEqual({ status: 'paid', refunded: 0, pending: 50 })

    fetchMock.mockImplementation(async () => json({ transactionStatus: 'Approved', amount: 100, currency: 'UAH', reasonCode: 1100 }))
    expect(await refundPayment(s.paymentId, 50)).toMatchObject({ ok: false, ambiguous: true })
    const sent = fetchMock.mock.calls.filter(([, init]) => String(init?.body).includes('"REFUND"'))
    expect(sent).toHaveLength(1)
  })

  it('releases the reserve when the gateway refused or was never reached', async () => {
    const { refundPayment } = await import('@/app/actions/payments')
    const s = await seed({})
    fetchMock.mockRejectedValueOnce(Object.assign(new Error('fetch failed'), { cause: { code: 'ECONNREFUSED' } }))
    expect((await refundPayment(s.paymentId, 50)).ambiguous).toBeFalsy()
    fetchMock.mockResolvedValueOnce(json({ transactionStatus: 'Declined', reason: 'no', reasonCode: 1101 }))
    expect((await refundPayment(s.paymentId, 50)).ambiguous).toBeFalsy()
    expect(await pay(s.paymentId)).toMatchObject({ refunded: 0, pending: 0 })
  })

  it('keeps the reserve on a Monobank 5xx', async () => {
    const { refundPayment } = await import('@/app/actions/payments')
    const s = await seed({ gateway: 'monobank' })
    fetchMock.mockResolvedValueOnce(new Response('<html>', { status: 502 }))
    expect(await refundPayment(s.paymentId, 50)).toMatchObject({ ok: false, ambiguous: true })
    expect(await pay(s.paymentId)).toMatchObject({ pending: 50 })
  })

  it('closes an expired invoice when its status is checked', async () => {
    const { refreshPaymentStatus } = await import('@/app/actions/payments')
    const s = await seed({ payment: 'unpaid', paid: 'pending' })
    fetchMock.mockResolvedValueOnce(json({ transactionStatus: 'Expired', amount: 100, currency: 'UAH' }))
    await refreshPaymentStatus(s.paymentId)
    expect(await pay(s.paymentId)).toMatchObject({ status: 'expired' })
  })

  it('a late callback about a part does not reopen a full refund', async () => {
    const { settlePayment } = await import('@/lib/payments/settle')
    const s = await seed({ payment: 'refunded', paid: 'refunded' })
    await pool.query('UPDATE payments SET refunded_amount = 100 WHERE id = $1', [s.paymentId])
    await settlePayment(s.ref, 'refunded', { amount: 100, refundedAmount: 30 })
    expect((await one('SELECT payment_status FROM orders WHERE id = $1', [s.orderId])).payment_status).toBe('refunded')
    expect(await pay(s.paymentId)).toMatchObject({ status: 'refunded', refunded: 100 })
  })

  it('writes off stock for a paid order confirmed by hand', async () => {
    const { updateOrderStatus } = await import('@/app/actions/orders')
    const s = await seed({ status: 'pending_payment' })
    await updateOrderStatus(s.orderId, 'new')
    expect(await stock(s.productId)).toMatchObject({ quantity: 8 })
  })

  it('returns pieces to the product after its variants were removed', async () => {
    const { adjustStockForOrder } = await import('@/lib/shop/order-fulfillment')
    const s = await seed({ variant: 987654 })
    await pool.query(
      `INSERT INTO stock_movements (product_id, variant_id, delta, quantity_after, reason, order_id) VALUES ($1, 987654, -2, 10, 'sale', $2)`,
      [s.productId, s.orderId],
    )
    await adjustStockForOrder(s.orderId, 1, pool)
    expect(await stock(s.productId)).toEqual({ quantity: 12, is_in_stock: true })
    // The ledger of the order is closed: a second restore gives nothing.
    await adjustStockForOrder(s.orderId, 1, pool)
    expect(await stock(s.productId)).toMatchObject({ quantity: 12 })
  })

  it('asks for the whole order again after a reopening that found only a part', async () => {
    const { adjustStockForOrder } = await import('@/lib/shop/order-fulfillment')
    const s = await seed({})
    const set = (n: number) => pool.query('UPDATE products SET quantity = $2 WHERE id = $1', [s.productId, n])
    await pool.query(
      `INSERT INTO stock_movements (product_id, delta, quantity_after, reason, order_id) VALUES ($1, -2, 8, 'sale', $2)`,
      [s.productId, s.orderId],
    )
    await set(0)
    await adjustStockForOrder(s.orderId, 1, pool)
    await set(1)
    await adjustStockForOrder(s.orderId, -1, pool)
    await adjustStockForOrder(s.orderId, 1, pool)
    expect(await stock(s.productId)).toMatchObject({ quantity: 1 })
    await set(5)
    await adjustStockForOrder(s.orderId, -1, pool)
    expect(await stock(s.productId)).toMatchObject({ quantity: 3 })
  })

  it('does not zero the product when a paid order has a removed variant', async () => {
    const { finalizePaidOrder } = await import('@/lib/shop/order-fulfillment')
    const s = await seed({ status: 'pending_payment', variant: 987654 })
    await finalizePaidOrder(s.ref)
    expect(await stock(s.productId)).toEqual({ quantity: 8, is_in_stock: true })
  })

  it('lets the admin close a refund whose answer never came', async () => {
    const { resolvePendingRefund } = await import('@/app/actions/payments')
    const pending = async (amount: number) => {
      const s = await seed({})
      await pool.query('UPDATE payments SET pending_refund_amount = $2 WHERE id = $1', [s.paymentId, amount])
      return s
    }
    // The gateway knows of no refund, or does not answer: the admin decides.
    fetchMock.mockRejectedValue(new Error('timeout'))
    const none = await pending(40)
    expect(await resolvePendingRefund(none.paymentId, false)).toMatchObject({ ok: true })
    expect(await pay(none.paymentId)).toEqual({ status: 'paid', refunded: 0, pending: 0 })
    expect(await resolvePendingRefund(none.paymentId, true)).toMatchObject({ ok: false })

    const done = await pending(40)
    expect(await resolvePendingRefund(done.paymentId, true)).toMatchObject({ ok: true })
    expect(await pay(done.paymentId)).toEqual({ status: 'partially_refunded', refunded: 40, pending: 0 })
    expect((await one('SELECT payment_status FROM orders WHERE id = $1', [done.orderId])).payment_status).toBe('partially_refunded')

    // The gateway confirms the refund: it cannot be marked as not made.
    fetchMock.mockImplementation(async () => json({ transactionStatus: 'Refunded', amount: 100, currency: 'UAH', reasonCode: 1100 }))
    const full = await pending(100)
    expect(await resolvePendingRefund(full.paymentId, false)).toMatchObject({ ok: false })
    expect(await pay(full.paymentId)).toMatchObject({ pending: 100 })
  })

  it('stores a TTN pasted in groups as digits', async () => {
    const { updateOrderDelivery } = await import('@/app/actions/orders')
    const s = await seed({})
    await updateOrderDelivery(s.orderId, { trackingNumber: ' 20 4500 1234 5678 ' })
    expect((await one('SELECT tracking_number FROM orders WHERE id = $1', [s.orderId])).tracking_number).toBe('20450012345678')
  })
})
