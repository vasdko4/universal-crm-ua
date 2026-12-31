import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { liveDatabase } from './helpers/live-db'

// Background jobs against a real Postgres (same convention as
// settle-payment-live.test.ts): skipped when no server answers.
const { probe, track, promList, saveTtn } = vi.hoisted(() => ({
  saveTtn: vi.fn(async (_key: string, _props: Record<string, unknown>) => ({ ok: true, ttn: '20450000000001' })),
  probe: vi.fn(async (_cfg: unknown, _ref: string) => ({ ok: false, message: 'Order Not Found' }) as Record<string, unknown>),
  track: vi.fn(async (_key: string, _ttns: string[]) => [] as unknown[]),
  promList: vi.fn(async (_token: string) => ({ items: [] as unknown[], truncated: false })),
}))
vi.mock('next/cache', () => ({
  revalidatePath: vi.fn(),
  revalidateTag: vi.fn(),
  unstable_cache: (fn: unknown) => fn,
}))
vi.mock('@/lib/server-errors', () => ({ reportError: vi.fn(async () => {}) }))
vi.mock('@/lib/payments/clients', async (original) => ({
  ...(await original<typeof import('@/lib/payments/clients')>()),
  wayforpayCheckStatus: probe,
}))
vi.mock('@/lib/delivery/nova-poshta', async (original) => ({
  ...(await original<typeof import('@/lib/delivery/nova-poshta')>()),
  trackDocuments: track,
  saveInternetDocument: saveTtn,
}))
vi.mock('@/lib/prom/client', async (original) => ({
  ...(await original<typeof import('@/lib/prom/client')>()),
  fetchAllPromProducts: promList,
}))
vi.mock('@/lib/session', () => ({
  assertPermission: async () => ({ id: 'a', name: 'A' }), assertWritePermission: async () => ({ id: 'a', name: 'A', email: 'a@example.com', locale: 'uk' }),
  getAdminUser: async () => ({ id: 'a', name: 'A', email: 'a@example.com', locale: 'uk' }),
}))
vi.mock('@/lib/api/rate-limit', async (original) => ({
  ...(await original<typeof import('@/lib/api/rate-limit')>()),
  isRateLimited: async () => false,
}))
vi.mock('@/lib/store-settings', () => ({
  getStoreSettingsInternal: async () => ({
    prom: { enabled: true, apiToken: 't', syncPrices: true, syncStock: true, syncCharacteristics: false },
  }),
}))

const live = await liveDatabase('bgsync_test')

describe.skipIf(!live.available)('background jobs on a live database', () => {
  let pool: typeof import('@/lib/db').pool

  beforeAll(async () => {
    pool = await live.create()
  }, 30_000)

  afterAll(live.drop)

  beforeEach(async () => {
    vi.clearAllMocks()
    await pool.query('TRUNCATE orders, payments, products, product_variants, delivery_methods CASCADE')
  })

  async function pendingOrder(ref: string, hoursAgo: number, gateway: string) {
    await pool.query(
      `INSERT INTO orders (order_number, status, payment_status, total, created_at)
       VALUES ($1, 'pending_payment', 'unpaid', 100, NOW() - $2 * INTERVAL '1 hour')`,
      [ref, hoursAgo],
    )
    await pool.query(
      `INSERT INTO payments (gateway_code, order_reference, amount, status, created_at, updated_at)
       VALUES ($1, $2, 100, 'pending', NOW() - $3 * INTERVAL '1 hour', NOW() - $3 * INTERVAL '1 hour')`,
      [gateway, ref, hoursAgo],
    )
  }
  const orderStatus = async (ref: string) =>
    (await pool.query('SELECT status FROM orders WHERE order_number = $1', [ref])).rows[0].status

  it('orders the gateway cannot answer for do not block newer ones', async () => {
    const { expirePendingPayments } = await import('@/lib/payments/expire-pending')
    await pendingOrder('STUCK1', 50, 'wayforpay')
    await pendingOrder('STUCK2', 49, 'wayforpay')
    await pendingOrder('FRESH', 2, 'wayforpay')
    probe.mockImplementation(async (_cfg, ref) =>
      ref === 'FRESH' ? { ok: true, status: 'expired' } : { ok: false, message: 'Order Not Found' },
    )

    await expirePendingPayments({ limit: 2 })
    await expirePendingPayments({ limit: 2 })

    expect(await orderStatus('FRESH')).toBe('cancelled')
    // Still never cancelled on an unknown answer.
    expect(await orderStatus('STUCK1')).toBe('pending_payment')
  })

  it('tracks parcels with the API key from the environment', async () => {
    const { syncNovaPoshtaTracking } = await import('@/lib/delivery/sync-tracking')
    vi.stubEnv('NOVA_POSHTA_API_KEY', 'env-key')
    await pool.query(
      `INSERT INTO orders (order_number, status, delivery_method, tracking_number, total)
       VALUES ('NP1', 'shipped', 'nova_poshta', '2045', 100)`,
    )
    track.mockResolvedValue([{ ttn: '2045', status: 'Отримано', statusCode: '9', delivered: true, returned: false }])

    expect(await syncNovaPoshtaTracking()).toMatchObject({ ok: true, updated: 1 })
    expect(track).toHaveBeenCalledWith('env-key', ['2045'])
    expect(await orderStatus('NP1')).toBe('done')
  })

  it('closes an order whose parcel was delivered, but not one still waiting for payment', async () => {
    const { syncNovaPoshtaTracking } = await import('@/lib/delivery/sync-tracking')
    vi.stubEnv('NOVA_POSHTA_API_KEY', 'env-key')
    await pool.query(
      `INSERT INTO orders (order_number, status, delivery_method, tracking_number, delivery_status, customer_email, total)
       VALUES ('NP2', 'pending_payment', 'nova_poshta', '2046', 'Отримано', 'b@example.com', 100)`,
    )
    track.mockResolvedValue([{ ttn: '2046', status: 'Отримано', statusCode: '9', delivered: true, returned: false }])
    await syncNovaPoshtaTracking()
    expect(await orderStatus('NP2')).toBe('pending_payment')

    await pool.query(`UPDATE orders SET status = 'processing' WHERE order_number = 'NP2'`)
    await syncNovaPoshtaTracking()
    expect(await orderStatus('NP2')).toBe('done')
    const { rows } = await pool.query(
      `SELECT h.actor FROM order_history h JOIN orders o ON o.id = h.order_id WHERE o.order_number = 'NP2'`,
    )
    expect(rows).toEqual([{ actor: 'System' }])
  })

  it('marks cash on delivery as paid once the parcel is taken', async () => {
    const { syncNovaPoshtaTracking } = await import('@/lib/delivery/sync-tracking')
    await pool.query(`INSERT INTO delivery_methods (code, name, config) VALUES ('nova_poshta', 'NP', '{"apiKey":"k","codMode":"transfer"}')`)
    await pool.query(
      `INSERT INTO orders (order_number, status, delivery_method, payment_method, tracking_number, total)
       VALUES ('C1', 'shipped', 'nova_poshta', 'cod', '1', 100), ('C2', 'shipped', 'nova_poshta', 'requisites', '2', 100)`,
    )
    track.mockResolvedValue(['1', '2'].map((ttn) => ({ ttn, status: 'Отримано', statusCode: '9', delivered: true, returned: false })))
    await syncNovaPoshtaTracking()
    const { rows } = await pool.query('SELECT status, payment_status FROM orders ORDER BY order_number')
    expect(rows).toEqual([
      { status: 'done', payment_status: 'paid' },
      { status: 'done', payment_status: 'unpaid' },
    ])
  })

  it('notes a refused parcel once', async () => {
    const { syncNovaPoshtaTracking } = await import('@/lib/delivery/sync-tracking')
    vi.stubEnv('NOVA_POSHTA_API_KEY', 'env-key')
    await pool.query(
      `INSERT INTO orders (order_number, status, delivery_method, tracking_number, total) VALUES ('R1', 'shipped', 'nova_poshta', '3', 100)`,
    )
    for (const status of ['Відмова', 'Повертається']) {
      track.mockResolvedValue([{ ttn: '3', status, statusCode: '103', delivered: false, returned: true }])
      await syncNovaPoshtaTracking()
    }
    const { rows } = await pool.query(`SELECT message FROM order_history WHERE type = 'delivery'`)
    expect(rows).toEqual([{ message: 'Посилка повертається (ТТН 3): Відмова' }])
    expect(await orderStatus('R1')).toBe('shipped')
  })

  it('cancels the unpaid order the shopper replaced, whatever its age', async () => {
    const { expirePendingPayments } = await import('@/lib/payments/expire-pending')
    await pendingOrder('OLD', 0, 'wayforpay')
    await pendingOrder('OTHER', 0, 'wayforpay')
    probe.mockResolvedValue({ ok: true, status: 'pending' })
    await expirePendingPayments({ orderNumber: 'OLD' })
    expect(await orderStatus('OLD')).toBe('cancelled')
    expect(await orderStatus('OTHER')).toBe('pending_payment')
  })

  describe('TTN for cash on delivery', () => {
    async function codOrder(codMode: string | undefined, order: { status?: string; payer?: 'Sender' | 'Recipient'; paid?: boolean } = {}) {
      const config = {
        apiKey: 'k', senderCityRef: 'c', senderRef: 's', senderAddressRef: 'a', contactSenderRef: 'p',
        senderPhone: '0670000000', ...(codMode ? { codMode } : {}),
      }
      await pool.query(`INSERT INTO delivery_methods (code, name, config) VALUES ('nova_poshta', 'NP', $1)`, [config])
      const { rows } = await pool.query(
        `INSERT INTO orders (order_number, status, delivery_method, payment_method, payment_status, total,
                             customer_phone, delivery_warehouse_ref)
         VALUES ('COD1', $1, 'nova_poshta', 'cod', $2, 1500.50, '0671112233', 'w') RETURNING id`,
        [order.status ?? 'new', order.paid ? 'paid' : 'unpaid'],
      )
      const { createTtnForOrder } = await import('@/app/actions/ttn')
      return createTtnForOrder(Number(rows[0].id), { payerType: order.payer })
    }

    it('is refused until the owner chooses how the money is collected', async () => {
      const res = await codOrder(undefined)
      expect(res.ok).toBe(false)
      expect(res.error).toContain('післяплат')
      expect(saveTtn).not.toHaveBeenCalled()
    })

    it('carries the amount to collect', async () => {
      expect(await codOrder('transfer')).toMatchObject({ ok: true, ttn: '20450000000001' })
      expect(saveTtn.mock.calls[0][1].BackwardDeliveryData).toEqual([
        { PayerType: 'Recipient', CargoType: 'Money', RedeliveryString: '1501' },
      ])
    })

    it('collects nothing when the order is already paid', async () => {
      expect((await codOrder('transfer', { paid: true })).ok).toBe(true)
      expect(saveTtn.mock.calls[0][1].BackwardDeliveryData).toBeUndefined()
    })

    it('is paid for by the side chosen in the order, or by the one in the settings', async () => {
      expect((await codOrder('transfer', { payer: 'Recipient' })).ok).toBe(true)
      expect(saveTtn.mock.calls[0][1].PayerType).toBe('Recipient')
    })

    it('is on the shop when the buyer has already paid for delivery', async () => {
      const { getDefaultTtnPayer } = await import('@/app/actions/ttn')
      await pool.query(`INSERT INTO delivery_methods (code, name, config) VALUES ('nova_poshta', 'NP', '{"payerType":"Recipient"}')`)
      expect(await getDefaultTtnPayer({ deliveryCost: '80.00', deliveryFree: false })).toBe('Sender')
      expect(await getDefaultTtnPayer({ deliveryCost: '0.00', deliveryFree: true })).toBe('Sender')
      expect(await getDefaultTtnPayer({ deliveryCost: '0.00', deliveryFree: false })).toBe('Recipient')
    })

    it('is not created for a cancelled order', async () => {
      expect((await codOrder('transfer', { status: 'cancelled' })).ok).toBe(false)
      expect(saveTtn).not.toHaveBeenCalled()
    })
  })

  async function promProduct(sku: string, price: number, variantPrices: number[]) {
    const { rows } = await pool.query(
      `INSERT INTO products (name_uk, slug, sku, price, quantity, is_in_stock, variants_enabled)
       VALUES ($1, $1, $1, $2, 3, true, $3) RETURNING id`,
      [sku, price, variantPrices.length > 0],
    )
    for (const [i, p] of variantPrices.entries()) {
      await pool.query(
        `INSERT INTO product_variants (product_id, options, price, quantity, is_in_stock, sort_order)
         VALUES ($1, '{}'::jsonb, $2, 1, true, $3)`,
        [rows[0].id, p, i],
      )
    }
    return Number(rows[0].id)
  }
  const promRow = (id: number, sku: string, price: number, quantity: number) => ({
    id, name: sku, sku, price, oldPrice: null, quantity, presence: null,
    isVariation: false, variationGroupId: null, variationBaseId: null, characteristics: [],
  })

  it('Prom price reaches the sizes, except the ones priced by hand', async () => {
    const { syncPromProducts } = await import('@/lib/prom/sync')
    const id = await promProduct('SHIRT', 100, [100, 100, 150])
    promList.mockResolvedValue({ items: [promRow(1, 'SHIRT', 120, 3)], truncated: false })
    expect((await syncPromProducts()).ok).toBe(true)
    const { rows } = await pool.query(
      'SELECT price::float AS price FROM product_variants WHERE product_id = $1 ORDER BY sort_order',
      [id],
    )
    expect(rows.map((r) => r.price)).toEqual([120, 120, 150])
  })

  it('Prom stock of the base row does not hide a product whose sizes are in stock', async () => {
    const { syncPromProducts } = await import('@/lib/prom/sync')
    const sized = await promProduct('BOOTS', 100, [100, 100])
    const plain = await promProduct('LAMP', 100, [])
    promList.mockResolvedValue({ items: [promRow(1, 'BOOTS', 100, 0), promRow(2, 'LAMP', 100, 0)], truncated: false })
    await syncPromProducts()
    const { rows } = await pool.query('SELECT id, is_in_stock FROM products')
    const inStock = new Map(rows.map((r) => [Number(r.id), r.is_in_stock]))
    expect(inStock.get(sized)).toBe(true)
    expect(inStock.get(plain)).toBe(false)
  })

  it('Prom stock keeps a label typed by the admin and is written to the stock history', async () => {
    const { syncPromProducts } = await import('@/lib/prom/sync')
    const id = await promProduct('LAMP', 100, [])
    await pool.query(`UPDATE products SET quantity = 5, stock_status = 'Під замовлення' WHERE id = $1`, [id])
    promList.mockResolvedValue({ items: [promRow(1, 'LAMP', 100, 3)], truncated: false })
    await syncPromProducts()
    const { rows } = await pool.query('SELECT quantity, stock_status FROM products WHERE id = $1', [id])
    expect(rows[0]).toEqual({ quantity: 3, stock_status: 'Під замовлення' })
    const moves = await pool.query('SELECT delta, quantity_after, actor FROM stock_movements WHERE product_id = $1', [id])
    expect(moves.rows).toEqual([{ delta: -2, quantity_after: 3, actor: 'Prom' }])
  })

  it('a zero price on Prom never becomes the selling price', async () => {
    const { syncPromProducts } = await import('@/lib/prom/sync')
    const id = await promProduct('LAMP', 100, [])
    promList.mockResolvedValue({ items: [promRow(1, 'LAMP', 0, 3)], truncated: false })
    await syncPromProducts()
    const { rows } = await pool.query('SELECT price::float AS price FROM products WHERE id = $1', [id])
    expect(rows[0].price).toBe(100)
  })
})
