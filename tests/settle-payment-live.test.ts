import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { Client } from 'pg'

// Runs settlePayment against a real Postgres. Same convention as
// stock-ledger-race.test.ts: TEST_DATABASE_URL or postgres:postgres on
// localhost:5432, skipped when no server answers. Everything happens in a
// throwaway database that is dropped afterwards.
const ADMIN_URL = process.env.TEST_DATABASE_URL ?? 'postgresql://postgres:postgres@localhost:5432/postgres'
const DB_NAME = `settle_test_${process.pid}_${Date.now()}`

const { ga4, fiscal, ads, report, state } = vi.hoisted(() => ({
  ga4: vi.fn(async () => {}),
  fiscal: vi.fn(async () => ({})),
  ads: vi.fn(async () => {}),
  report: vi.fn(async () => {}),
  state: { failFinalize: false },
}))
vi.mock('next/cache', () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn() }))
vi.mock('@/lib/analytics/ga4', () => ({ reportGa4Purchase: ga4 }))
vi.mock('@/lib/checkbox-queue', () => ({ queueRefundReceipts: async () => {}, queueFiscalReceipt: fiscal }))
vi.mock('@/lib/ads/offline-conversions', () => ({ uploadOfflineConversion: ads }))
vi.mock('@/lib/server-errors', () => ({ reportError: report }))
vi.mock('@/lib/notifications', () => ({ notifyNewOrder: vi.fn(async () => {}) }))
vi.mock('@/lib/shop/order-fulfillment', async (original) => {
  const actual = await original<typeof import('@/lib/shop/order-fulfillment')>()
  return {
    ...actual,
    finalizePaidOrder: async (ref: string) => {
      if (state.failFinalize) throw new Error('finalize failed')
      return actual.finalizePaidOrder(ref)
    },
  }
})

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

describe.skipIf(!available)('settlePayment on a live database', () => {
  let pool: typeof import('@/lib/db').pool
  let settlePayment: typeof import('@/lib/payments/settle').settlePayment
  let seq = 0

  beforeAll(async () => {
    await onServer(`CREATE DATABASE ${DB_NAME}`)
    const url = new URL(ADMIN_URL)
    url.pathname = `/${DB_NAME}`
    vi.stubEnv('DATABASE_URL', url.toString())
    ;({ pool } = await import('@/lib/db'))
    for (const file of ['db/schema.sql', 'db/migrate.sql']) {
      await pool.query(readFileSync(resolve(import.meta.dirname, '..', file), 'utf8'))
    }
    ;({ settlePayment } = await import('@/lib/payments/settle'))
  }, 30_000)

  afterAll(async () => {
    await pool?.end()
    await onServer(`DROP DATABASE IF EXISTS ${DB_NAME} WITH (FORCE)`)
    vi.unstubAllEnvs()
  })

  beforeEach(() => {
    vi.clearAllMocks()
    state.failFinalize = false
  })

  /** One product (stock 5), one order for 1 unit at 100, one payment. */
  async function seed(status: string, orderPayment: string, paymentStatus: string) {
    const ref = `T${++seq}`
    const product = await pool.query(
      `INSERT INTO products (name_uk, slug, price, quantity) VALUES ('p', $1, 100, 5) RETURNING id`,
      [`p-${ref}`],
    )
    const order = await pool.query(
      `INSERT INTO orders (order_number, status, payment_status, items_total, total)
       VALUES ($1, $2, $3, 100, 100) RETURNING id`,
      [ref, status, orderPayment],
    )
    await pool.query(
      `INSERT INTO order_items (order_id, product_id, name, price, quantity, total) VALUES ($1, $2, 'p', 100, 1, 100)`,
      [order.rows[0].id, product.rows[0].id],
    )
    await pool.query(
      `INSERT INTO payments (gateway_code, order_reference, amount, status) VALUES ('liqpay', $1, 100, $2)`,
      [ref, paymentStatus],
    )
    return { ref, orderId: Number(order.rows[0].id), productId: Number(product.rows[0].id) }
  }
  async function read({ ref, productId }: { ref: string; productId: number }) {
    const { rows } = await pool.query(
      `SELECT o.status, o.payment_status, p.status AS payment, p.refunded_amount::float AS refunded,
              (SELECT quantity FROM products WHERE id = $2) AS stock
         FROM orders o JOIN payments p ON p.order_reference = o.order_number WHERE o.order_number = $1`,
      [ref, productId],
    )
    return rows[0]
  }
  const historyCount = async (orderId: number) =>
    (await pool.query('SELECT count(*)::int AS n FROM order_history WHERE order_id = $1', [orderId])).rows[0].n

  it('alerts once when money arrives for a cancelled order', async () => {
    const o = await seed('cancelled', 'unpaid', 'expired')
    await settlePayment(o.ref, 'paid', { amount: 100 })
    await settlePayment(o.ref, 'paid', { amount: 100 })

    expect(report).toHaveBeenCalledTimes(1)
    expect(report).toHaveBeenCalledWith('payments.paid-after-cancel', expect.any(Error), {
      alertAdmin: true,
      context: { orderId: o.orderId },
    })
    expect(await historyCount(o.orderId)).toBe(1)
    expect(await read(o)).toMatchObject({ status: 'cancelled', payment_status: 'unpaid', stock: 5 })
    expect(fiscal).not.toHaveBeenCalled()
  })

  it('stays quiet when the order was already paid before the cancel', async () => {
    const o = await seed('cancelled', 'paid', 'paid')
    await settlePayment(o.ref, 'paid', { amount: 100 })
    expect(report).not.toHaveBeenCalled()
    expect(await historyCount(o.orderId)).toBe(0)
  })

  it('records a full refund of a cancelled order without touching stock', async () => {
    const o = await seed('cancelled', 'paid', 'paid')
    await settlePayment(o.ref, 'refunded', { amount: 100 })
    expect(await read(o)).toEqual({
      status: 'cancelled',
      payment_status: 'refunded',
      payment: 'refunded',
      refunded: 100,
      stock: 5,
    })
  })

  it('records a partial refund of a cancelled order', async () => {
    const o = await seed('cancelled', 'paid', 'paid')
    await settlePayment(o.ref, 'refunded', { amount: 40 })
    expect(await read(o)).toMatchObject({ payment: 'partially_refunded', refunded: 40, stock: 5 })
  })

  it('still restores stock on a full refund of a live order', async () => {
    const o = await seed('pending_payment', 'unpaid', 'created')
    await settlePayment(o.ref, 'paid', { amount: 100 })
    expect(await read(o)).toMatchObject({ stock: 4 })
    await settlePayment(o.ref, 'refunded', { amount: 100 })
    expect(await read(o)).toMatchObject({ payment: 'refunded', refunded: 100, stock: 5 })
  })

  const effects = () => [ga4, fiscal, ads].map((f) => f.mock.calls.length)

  it('sends the receipt and conversions on the retry after a failed finalize', async () => {
    const o = await seed('pending_payment', 'unpaid', 'created')
    state.failFinalize = true
    await expect(settlePayment(o.ref, 'paid', { amount: 100 })).rejects.toThrow('finalize failed')
    expect(effects()).toEqual([0, 0, 0])

    state.failFinalize = false
    await settlePayment(o.ref, 'paid', { amount: 100 })
    expect(effects()).toEqual([1, 1, 1])
    expect(await read(o)).toMatchObject({ status: 'new', payment_status: 'paid', stock: 4 })

    await settlePayment(o.ref, 'paid', { amount: 100 })
    expect(effects()).toEqual([1, 1, 1])
  })

  it('sends them exactly once for overlapping callbacks', async () => {
    const o = await seed('pending_payment', 'unpaid', 'created')
    await Promise.all(Array.from({ length: 5 }, () => settlePayment(o.ref, 'paid', { amount: 100 })))
    expect(effects()).toEqual([1, 1, 1])
    expect(await read(o)).toMatchObject({ status: 'new', stock: 4 })
  })

  it('sends them once for an order that was never pending', async () => {
    const o = await seed('processing', 'unpaid', 'created')
    await settlePayment(o.ref, 'paid', { amount: 100 })
    await settlePayment(o.ref, 'paid', { amount: 100 })
    expect(effects()).toEqual([1, 1, 1])
  })
})
