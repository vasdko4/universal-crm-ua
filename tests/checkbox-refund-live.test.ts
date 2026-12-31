import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { Client } from 'pg'

// Return receipts on a real Postgres against a stand-in for the Checkbox API.
// Same convention as settle-payment-live.test.ts: skipped without a server,
// runs in a throwaway database.
const ADMIN_URL = process.env.TEST_DATABASE_URL ?? 'postgresql://postgres:postgres@localhost:5432/postgres'
const DB_NAME = `checkbox_refund_${process.pid}_${Date.now()}`

const { report, checkbox, jobs } = vi.hoisted(() => ({
  report: vi.fn(async () => {}),
  checkbox: { enabled: true, testMode: true, licenseKey: 'k', pinCode: '1', autoOpenShift: false, paymentLabel: 'Картка' },
  jobs: [] as (() => Promise<unknown>)[],
}))
vi.mock('next/cache', () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn(), unstable_cache: (f: unknown) => f }))
vi.mock('next/server', () => ({ after: (job: () => Promise<unknown>) => void jobs.push(job) }))
vi.mock('@/lib/server-errors', () => ({ reportError: report }))
vi.mock('@/lib/store-settings', () => ({
  STORE_SETTINGS_TAG: 'settings',
  getStoreSettingsInternal: async () => ({ checkbox }),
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
const sqlFile = (f: string) => readFileSync(resolve(import.meta.dirname, '..', f), 'utf8')

type Sent = Record<string, unknown> & { id: string }

describe.skipIf(!available)('Checkbox return receipts', () => {
  let pool: typeof import('@/lib/db').pool
  let queue: typeof import('@/lib/checkbox-queue')
  let sent: Sent[] = []
  const receipts = new Map<string, string>()
  let nextStatus = 'DONE'
  let down = false
  let n = 0

  const flush = async () => {
    while (jobs.length) await jobs.shift()!()
  }
  const rows = async (orderId: number) =>
    (
      await pool.query(
        `SELECT id, amount::float, status, fiscal_code, attempts, retry_at IS NOT NULL AS queued
           FROM fiscal_refunds WHERE order_id = $1 ORDER BY id`,
        [orderId],
      )
    ).rows

  /** 2 × 100 − 20 discount + 50 delivery = 230. */
  async function order(over: { sale?: string | null; payment?: string; method?: string; refunded?: number } = {}) {
    const number = `R${++n}`
    const saleId = over.sale === null ? null : `sale-${n}`
    if (saleId) receipts.set(saleId, 'DONE')
    const { rows: o } = await pool.query(
      `INSERT INTO orders (order_number, status, payment_status, payment_method, items_total, delivery_cost,
                           discount_total, total, fiscal_receipt_id, fiscal_status)
       VALUES ($1, 'new', $2, $3, 200, 50, 20, 230, $4, $5) RETURNING id`,
      [number, over.payment ?? 'paid', over.method ?? 'online', saleId, saleId ? (over.sale ?? 'done') : null],
    )
    await pool.query(`INSERT INTO order_items (order_id, name, sku, price, quantity) VALUES ($1, 'Кабель', 'CB', 100, 2)`, [
      o[0].id,
    ])
    if (over.method !== 'cod') {
      await pool.query(
        `INSERT INTO payments (gateway_code, order_reference, amount, status, refunded_amount) VALUES ('liqpay', $1, 230, 'paid', $2)`,
        [number, over.refunded ?? 0],
      )
    }
    return { id: o[0].id as number, number, saleId }
  }
  const refund = async (number: string, total: number) => {
    await pool.query('UPDATE payments SET refunded_amount = $2 WHERE order_reference = $1', [number, total])
    await pool.query('UPDATE orders SET payment_status = $2 WHERE order_number = $1', [
      number,
      total >= 230 ? 'refunded' : 'partially_refunded',
    ])
  }

  beforeAll(async () => {
    await onServer(`CREATE DATABASE ${DB_NAME}`)
    const url = new URL(ADMIN_URL)
    url.pathname = `/${DB_NAME}`
    vi.stubEnv('DATABASE_URL', url.toString())
    ;({ pool } = await import('@/lib/db'))
    for (const file of ['db/schema.sql', 'db/migrate.sql']) await pool.query(sqlFile(file))
    queue = await import('@/lib/checkbox-queue')
    vi.stubGlobal('fetch', async (input: string, init: RequestInit) => {
      const path = new URL(input).pathname.replace('/api/v1', '')
      const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })
      if (down) throw new Error('network down')
      if (path === '/cashier/signinPinCode') return json({ access_token: 't' })
      if (path === '/receipts/sell') {
        const body = JSON.parse(String(init.body)) as Sent
        if (receipts.has(body.id)) return json({ message: 'duplicate' }, 400)
        receipts.set(body.id, nextStatus)
        sent.push(body)
        return json({ id: body.id })
      }
      const id = path.replace('/receipts/', '')
      const status = receipts.get(id)
      return status ? json({ status, fiscal_code: `FN-${id.slice(0, 6)}`, tax_url: 'https://tax/x' }) : json({}, 404)
    })
  }, 30_000)

  afterAll(async () => {
    await pool?.end()
    await onServer(`DROP DATABASE IF EXISTS ${DB_NAME} WITH (FORCE)`)
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  })

  beforeEach(async () => {
    vi.clearAllMocks()
    vi.spyOn(console, 'error').mockImplementation(() => {})
    sent = []
    jobs.length = 0
    nextStatus = 'DONE'
    down = false
    checkbox.enabled = true
    await pool.query('UPDATE fiscal_refunds SET retry_at = NULL')
  })

  it('a full refund returns every line of the sell receipt', async () => {
    const o = await order()
    await refund(o.number, 230)
    await queue.queueRefundReceipts(o.id)
    expect(sent).toHaveLength(0) // after the response
    await flush()
    expect(sent).toHaveLength(1)
    expect(sent[0]).toMatchObject({
      related_receipt_id: o.saleId,
      goods: [
        {
          good: { code: 'CB', price: 10000 },
          quantity: 2000,
          is_return: true,
          discounts: [{ type: 'DISCOUNT', mode: 'VALUE', value: 2000 }],
        },
        { good: { code: 'delivery', price: 5000 }, quantity: 1000, is_return: true },
      ],
      payments: [{ type: 'CASHLESS', value: 23000, label: 'Картка' }],
    })
    expect(await rows(o.id)).toMatchObject([{ amount: 230, status: 'done', queued: false }])
    const { rows: history } = await pool.query('SELECT message FROM order_history WHERE order_id = $1', [o.id])
    expect(history.map((h) => h.message).join()).toContain('Чек повернення на 230.00')
  })

  it('the admin refund and the webhook about it give one receipt, also in parallel', async () => {
    const o = await order()
    await refund(o.number, 60)
    await Promise.all([1, 2, 3].map(() => queue.queueRefundReceipts(o.id)))
    await flush()
    await queue.queueRefundReceipts(o.id)
    await flush()
    expect(sent.map((s) => s.payments)).toEqual([[{ type: 'CASHLESS', value: 6000, label: 'Картка' }]])
    expect(sent[0].goods).toMatchObject([{ good: { price: 6000 }, quantity: 1000, is_return: true }])

    await refund(o.number, 230)
    await queue.queueRefundReceipts(o.id)
    await flush()
    expect((await rows(o.id)).map((r) => r.amount)).toEqual([60, 170])
  })

  it('cash on delivery is returned in cash', async () => {
    const o = await order({ method: 'cod', payment: 'refunded' })
    await queue.queueRefundReceipts(o.id)
    await flush()
    expect(sent[0].payments).toEqual([{ type: 'CASH', value: 23000 }])
  })

  it('issues nothing without a sell receipt or with Checkbox off', async () => {
    const plain = await order({ sale: null })
    await refund(plain.number, 230)
    await queue.queueRefundReceipts(plain.id)
    checkbox.enabled = false
    const off = await order()
    await refund(off.number, 230)
    await queue.queueRefundReceipts(off.id)
    expect([...(await rows(plain.id)), ...(await rows(off.id))]).toEqual([])
  })

  it('repeats after an outage with the same receipt, then gives up and alerts', async () => {
    const o = await order()
    await refund(o.number, 230)
    down = true
    await queue.queueRefundReceipts(o.id)
    await flush()
    expect(await rows(o.id)).toMatchObject([{ status: 'error', attempts: 1, queued: true }])
    for (let i = 2; i <= 8; i++) {
      await pool.query(`UPDATE fiscal_refunds SET retry_at = NOW() - INTERVAL '1 second' WHERE order_id = $1`, [o.id])
      expect(await queue.retryDueFiscalReceipts()).toEqual({ receiptsRetried: 1 })
    }
    expect(await rows(o.id)).toMatchObject([{ attempts: 8, queued: false }])
    expect(report).toHaveBeenCalledTimes(1)
    expect(report).toHaveBeenCalledWith('checkbox.refund-gave-up', expect.any(Error), {
      alertAdmin: true,
      context: { orderId: o.id },
    })
    down = false
    expect(await queue.runRefundReceipt((await rows(o.id))[0].id)).toMatchObject({ status: 'done' })
  })

  it('picks up a receipt whose answer was lost on the way', async () => {
    const o = await order()
    await refund(o.number, 230)
    await queue.queueRefundReceipts(o.id)
    const { rows: r } = await pool.query('SELECT id, receipt_id FROM fiscal_refunds WHERE order_id = $1', [o.id])
    receipts.set(r[0].receipt_id, 'DONE')
    expect(await queue.runRefundReceipt(r[0].id)).toMatchObject({ status: 'done' })
    expect(sent).toHaveLength(0)
  })

  it('a rejected receipt alerts, and a manual retry sends a new one', async () => {
    const o = await order()
    await refund(o.number, 230)
    nextStatus = 'ERROR'
    await queue.queueRefundReceipts(o.id)
    await flush()
    expect(await rows(o.id)).toMatchObject([{ status: 'error', queued: false }])
    expect(report).toHaveBeenCalledWith('checkbox.refund-rejected', expect.any(Error), expect.anything())
    nextStatus = 'DONE'
    expect(await queue.runRefundReceipt((await rows(o.id))[0].id)).toMatchObject({ status: 'done' })
    expect(new Set(sent.map((s) => s.id)).size).toBe(2)
  })

  it('a rejected sell receipt can be issued again by hand', async () => {
    const { fiscalizeOrder } = await import('@/lib/checkbox')
    const o = await order({ sale: null })
    nextStatus = 'ERROR'
    expect(await fiscalizeOrder(o.id)).toMatchObject({ status: 'error', final: true })
    nextStatus = 'DONE'
    expect(await fiscalizeOrder(o.id)).toMatchObject({ status: 'done' })
    expect(new Set(sent.map((s) => s.id)).size).toBe(2)
  })

  it('finds out whether the sell receipt went through before returning it', async () => {
    const signed = await order({ sale: 'pending' })
    await refund(signed.number, 230)
    await queue.queueRefundReceipts(signed.id)
    await flush()
    expect(await rows(signed.id)).toMatchObject([{ status: 'done' }])
    expect((await pool.query('SELECT fiscal_status FROM orders WHERE id = $1', [signed.id])).rows[0].fiscal_status).toBe('done')

    const lost = await order({ sale: 'pending' })
    receipts.delete(lost.saleId!)
    await refund(lost.number, 230)
    await queue.queueRefundReceipts(lost.id)
    await flush()
    expect(await rows(lost.id)).toMatchObject([{ status: 'pending', queued: true }])
    await queue.runRefundReceipt((await rows(lost.id))[0].id)
    expect(await rows(lost.id)).toMatchObject([{ status: 'not_needed', queued: false }])
    expect(sent).toHaveLength(1)
    expect(report).not.toHaveBeenCalled()
  })

  it('a partial refund made before the sale was signed gets its receipt after it', async () => {
    const o = await order({ sale: null, payment: 'partially_refunded', refunded: 30 })
    await queue.runFiscalReceipt(o.id)
    await flush()
    expect(sent.map((s) => [Boolean(s.related_receipt_id), (s.payments as { value: number }[])[0].value])).toEqual([
      [false, 23000],
      [true, 3000],
    ])
  })

  it('a refund through the gateway cabinet is receipted too', async () => {
    const { settlePayment } = await import('@/lib/payments/settle')
    const o = await order()
    for (let i = 0; i < 2; i++) await settlePayment(o.number, 'refunded', { amount: 230, refundedAmount: 40 })
    await flush()
    expect(await rows(o.id)).toMatchObject([{ amount: 40, status: 'done' }])
    await settlePayment(o.number, 'refunded', { amount: 230 })
    await flush()
    expect((await rows(o.id)).map((r) => r.amount)).toEqual([40, 190])
  })

  it('the migration parks old refunds once and never issues them itself', async () => {
    const o = await order({ payment: 'partially_refunded', refunded: 80 })
    const none = await order()
    await pool.query('DROP TABLE fiscal_refunds')
    await pool.query(sqlFile('migrations/029_fiscal_refunds.sql'))
    await pool.query(sqlFile('db/migrate.sql'))
    expect(await rows(o.id)).toMatchObject([{ amount: 80, status: 'skipped', queued: false }])
    expect(await rows(none.id)).toEqual([])
    await queue.queueRefundReceipts(o.id)
    expect(jobs).toHaveLength(0)
    expect(await queue.runRefundReceipt((await rows(o.id))[0].id)).toMatchObject({ status: 'done' })
  })
})
