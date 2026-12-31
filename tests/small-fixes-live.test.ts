import { readFileSync } from 'node:fs'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { visiblePages } from '@/components/admin/page-numbers'
import { savePendingOrder, takePendingOrder } from '@/lib/shop/pending-order'
import { failFor } from '@/lib/api/localized'
import { deliveryPriceOf, parseMoneyField, quoteDelivery } from '@/lib/shop/delivery-price'
import { liveDatabase } from './helpers/live-db'

vi.mock('next/cache', () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn(), unstable_cache: (fn: unknown) => fn }))
vi.mock('@/lib/server-errors', () => ({ reportError: vi.fn(async () => {}) }))

describe('page buttons', () => {
  it('shows the ends and the pages around the current one', () => {
    expect(visiblePages(1, 3)).toEqual([1, 2, 3])
    expect(visiblePages(10, 40)).toEqual([1, 8, 9, 10, 11, 12, 40])
  })
})

describe('the cart after an online payment', () => {
  beforeEach(() => {
    const data = new Map<string, string>()
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => void data.set(k, v),
      removeItem: (k: string) => void data.delete(k),
    })
  })

  it('is emptied only once and only for the order made from it', () => {
    savePendingOrder({ orderNumber: 'A-1', buyNow: false })
    expect(takePendingOrder('B-2')).toBeNull()
    expect(takePendingOrder('A-1')).toBe('cart')
    expect(takePendingOrder('A-1')).toBeNull()
  })

  it('stays after a "buy now" order', () => {
    savePendingOrder({ orderNumber: 'A-1', buyNow: true })
    expect(takePendingOrder('A-1')).toBe('buyNow')
  })
})

describe('API errors', () => {
  it('come in the language of the app', async () => {
    const text = async (url: string) => (await failFor(new Request(url), 'Некорректный page').json()).error
    expect(await text('https://shop.example/api/v1/products')).toBe('Некоректний page')
    expect(await text('https://shop.example/api/v1/products?locale=ru')).toBe('Некорректный page')
  })
})

describe('delivery price', () => {
  it('is empty, fixed or free', () => {
    const quote = (config: object, goods: number) => quoteDelivery(deliveryPriceOf({ config }), goods)
    expect(quote({}, 100)).toEqual({ cost: 0, kind: 'carrier' })
    expect(quote({ price: '80,50' }, 100)).toEqual({ cost: 80.5, kind: 'fixed' })
    expect(quote({ price: '80', freeFrom: '100' }, 100)).toEqual({ cost: 0, kind: 'free' })
    expect(quote({ freeFrom: '1500' }, 100)).toEqual({ cost: 0, kind: 'carrier' })
    expect(quote({ price: '0' }, 1)).toEqual({ cost: 0, kind: 'free' })
    expect(parseMoneyField('abc')).toBeUndefined()
    expect(parseMoneyField('-5')).toBeUndefined()
  })
})

const live = await liveDatabase('small_fixes')

describe.skipIf(!live.available)('database', () => {
  let pool: typeof import('@/lib/db').pool

  beforeAll(async () => {
    pool = await live.create()
  }, 30_000)
  afterAll(() => live.drop())

  it('reclaims one of several stuck copies of a notification and closes the rest', async () => {
    await pool.query(
      `INSERT INTO notification_outbox (kind, channel, order_id, status, updated_at, next_attempt_at)
       SELECT 'shipped', 'telegram', o, s, NOW() - INTERVAL '1 hour', NOW() + INTERVAL '1 day'
         FROM (VALUES (1, 'sending'), (1, 'sending'), (2, 'sending'), (2, 'pending'), (3, 'sending')) v(o, s)`,
    )
    const { processNotificationOutbox } = await import('@/lib/notifications')
    await processNotificationOutbox()
    const { rows } = await pool.query(
      `SELECT order_id AS o, string_agg(status, ',' ORDER BY id) AS s FROM notification_outbox GROUP BY 1 ORDER BY 1`,
    )
    expect(rows).toEqual([
      { o: 1, s: 'dead,pending' },
      { o: 2, s: 'dead,pending' },
      { o: 3, s: 'pending' },
    ])
  })

  it('finds a SKU that belongs to another product', async () => {
    const { findSkuConflict, DUPLICATE_SKU_PRODUCT_IDS } = await import('@/lib/products/sku-conflict')
    const add = async (sku: string, deleted = false) =>
      Number((await pool.query(
        `INSERT INTO products (name_uk, slug, sku, price, deleted_at) VALUES ($1, $2, $1, 1, $3) RETURNING id`,
        [sku, `s-${Math.random()}`, deleted ? new Date() : null],
      )).rows[0].id)
    const a = await add('AB-1')
    const b = await add('CD-2')
    await add('GONE', true)
    await pool.query(`INSERT INTO product_variants (product_id, options, sku, price) VALUES ($1, '{}', 'V-9', 1)`, [a])
    expect(await findSkuConflict([' ab-1 '])).toEqual({ sku: 'ab-1', name: 'AB-1' })
    expect(await findSkuConflict(['AB-1', 'V-9'], a)).toBeNull()
    expect(await findSkuConflict(['v-9'], b)).toEqual({ sku: 'v-9', name: 'AB-1' })
    expect(await findSkuConflict(['GONE', null, ''])).toBeNull()
    // An old duplicate is listed, and still lets its owner be edited.
    await pool.query(`UPDATE products SET sku = 'ab-1' WHERE id = $1`, [b])
    expect(await findSkuConflict(['ab-1'], b)).toBeNull()
    const { rows } = await pool.query(`SELECT id FROM products WHERE id IN (${DUPLICATE_SKU_PRODUCT_IDS}) ORDER BY id`)
    expect(rows.map((r) => Number(r.id))).toEqual([a, b])
  })

  it('frees a promo slot once when two cancels meet', async () => {
    const { releasePromoReservationForOrder, reservePromoUsageForOrder } = await import('@/lib/shop/promo-usage')
    const promo = Number((await pool.query(
      `INSERT INTO promotions (name, type, promo_code, usage_limit, used_count) VALUES ('P', 'promocode', 'ONCE', 5, 2) RETURNING id`,
    )).rows[0].id)
    const orderId = Number((await pool.query(
      `INSERT INTO orders (order_number, total) VALUES ('PR-1', 90) RETURNING id`,
    )).rows[0].id)
    const order = { orderId, orderNumber: 'PR-1', promoCode: 'ONCE', discountTotal: 10, total: 90 }
    const used = async () => Number((await pool.query(`SELECT used_count FROM promotions WHERE id = $1`, [promo])).rows[0].used_count)
    await Promise.all([reservePromoUsageForOrder(order), reservePromoUsageForOrder(order)])
    expect(await used()).toBe(3)
    await Promise.all([releasePromoReservationForOrder('PR-1'), releasePromoReservationForOrder('PR-1')])
    expect(await used()).toBe(2)
  })

  it('keeps the reviews account only for the shop it was written for', async () => {
    const sql = readFileSync('migrations/031_google_reviews_merchant.sql', 'utf8')
    const id = async () =>
      (await pool.query(`SELECT google_ads->>'reviewsMerchantId' AS id FROM store_settings WHERE id = 1`)).rows[0].id
    await pool.query(`INSERT INTO store_settings (id) VALUES (1) ON CONFLICT DO NOTHING`)
    await pool.query(sql)
    expect(await id()).toBeNull()
    await pool.query(`UPDATE store_settings SET seo = '{"siteUrl":"https://powerfox.shop"}'`)
    await pool.query(sql)
    expect(await id()).toBe('5871800327')
    await pool.query(`UPDATE store_settings SET google_ads = '{"reviewsMerchantId":""}'`)
    await pool.query(sql)
    expect(await id()).toBe('')
  })
})
