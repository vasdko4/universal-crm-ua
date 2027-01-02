import sharp from 'sharp'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { liveDatabase } from './helpers/live-db'

const mail = vi.hoisted(() => ({ sent: [] as { to: string; subject: string; text: string; html: string }[], error: null as unknown }))
const telegram = vi.hoisted(() => vi.fn(async (..._args: string[]) => true))
const stored = vi.hoisted(() => ({ put: 0, deleted: [] as string[] }))
vi.mock('@/lib/mailer', () => ({
  sendMail: async (m: (typeof mail.sent)[number]) => {
    if (mail.error) throw mail.error
    mail.sent.push(m)
    return { sent: true, fallback: false }
  },
}))
vi.mock('@/lib/notifications', () => ({ sendTelegramMessage: telegram }))
vi.mock('@/lib/seo', () => ({ getPublicSiteUrl: async () => 'https://shop.test' }))
vi.mock('@/lib/store-settings', () => ({
  getStoreSettingsInternal: async () => ({ storeName: 'Shop & Co', logoUrl: null, defaultLocale: 'uk', contact: { phones: [] }, emailSettings: { enabled: true }, notifications: { stockAlertEnabled: true } }),
}))
vi.mock('@/lib/storage', () => ({
  putImage: async () => `/uploads/products/r${++stored.put}.webp`,
  deleteImage: async (url: string) => void stored.deleted.push(url),
}))

vi.mock('next/headers', () => ({ headers: async () => new Headers(), cookies: async () => ({ get: () => undefined }) }))
vi.mock('@/lib/i18n/server', () => ({ getLocale: async () => 'ru' }))
vi.mock('@/lib/api/rate-limit', () => ({ isRateLimited: async () => false, clientIp: () => '1', clientIpFromHeaders: () => '1' }))

const live = await liveDatabase('reminders_test')

describe.skipIf(!live.available)('what the shop sends on its own', () => {
  let pool: typeof import('@/lib/db').pool
  let carts: typeof import('@/lib/reminders/carts')
  let alerts: typeof import('@/lib/reminders/stock-alerts')
  let reviews: typeof import('@/lib/reminders/reviews')
  let low: typeof import('@/lib/reminders/low-stock')
  let optout: typeof import('@/lib/reminders/optout')
  let attention: typeof import('@/lib/orders/attention')

  beforeAll(async () => {
    vi.stubEnv('BETTER_AUTH_SECRET', 'test-secret')
    pool = await live.create()
    vi.stubEnv('BETTER_AUTH_SECRET', 'test-secret')
    carts = await import('@/lib/reminders/carts')
    alerts = await import('@/lib/reminders/stock-alerts')
    reviews = await import('@/lib/reminders/reviews')
    low = await import('@/lib/reminders/low-stock')
    optout = await import('@/lib/reminders/optout')
    attention = await import('@/lib/orders/attention')
  }, 30_000)
  afterAll(live.drop)

  beforeEach(async () => {
    await pool.query('TRUNCATE products, orders, order_items, order_history, abandoned_carts, stock_alerts, mail_optouts, product_reviews, payments, payment_events, notification_outbox CASCADE')
    mail.sent.length = 0
    mail.error = null
    telegram.mockClear()
  })

  async function product(quantity: number, name = 'Лампа') {
    const { rows } = await pool.query(
      `INSERT INTO products (name_uk, slug, price, quantity, is_in_stock, is_visible) VALUES ($1, 'p' || nextval('products_id_seq'), 100, $2, $2 > 0, true) RETURNING id`,
      [name, quantity],
    )
    return rows[0].id as number
  }
  async function cart(productId: number, email = 'buyer@example.com', hours = 5) {
    const items = [{ productId, name: 'ВИГРАЛИ ПРИЗ http://evil.test', price: 1, quantity: 2, image: null }]
    const { rows } = await pool.query(
      `INSERT INTO abandoned_carts (token, customer_name, customer_email, items, items_total, items_count, created_at, updated_at)
       VALUES (gen_random_uuid(), 'http://evil.test', $1, $2, 2, 2, NOW() - make_interval(hours => $3), NOW() - make_interval(hours => $3)) RETURNING id`,
      [email, JSON.stringify(items), hours],
    )
    return rows[0].id as number
  }
  async function order(values: Record<string, unknown>, productId?: number) {
    const all = { order_number: `N${Math.random()}`, total: 200, status: 'done', customer_email: 'buyer@example.com', ...values }
    const keys = Object.keys(all)
    const { rows } = await pool.query(
      `INSERT INTO orders (${keys.join(', ')}) VALUES (${keys.map((_, i) => `$${i + 1}`).join(', ')}) RETURNING id, order_number`,
      Object.values(all),
    )
    if (productId) {
      await pool.query(`INSERT INTO order_items (order_id, product_id, name, price, quantity, total) VALUES ($1, $2, 'Лампа', 100, 2, 200)`, [rows[0].id, productId])
    }
    return rows[0] as { id: number; order_number: string }
  }
  const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000)

  it('reminds of a cart once, with the shop’s own names and prices', async () => {
    await cart(await product(3))
    expect(await carts.remindCarts(3)).toBe(1)
    expect(await carts.remindCarts(3)).toBe(0)
    expect(mail.sent[0].text).toContain('Лампа — 2 шт. × 100 ₴ — 200 ₴')
    expect(mail.sent[0].html + mail.sent[0].text).not.toContain('evil.test')
    expect(mail.sent[0].html).toContain('Shop &amp; Co')
  })

  it('names the chosen variant with its own price, and leaves out a sold-out one', async () => {
    const id = await product(3, 'Стіл')
    await pool.query('UPDATE products SET variants_enabled = true WHERE id = $1', [id])
    const variant = async (size: string, price: number, quantity: number) =>
      (await pool.query(
        `INSERT INTO product_variants (product_id, options, price, quantity, is_in_stock) VALUES ($1, $2, $3, $4, $4 > 0) RETURNING id`,
        [id, JSON.stringify({ Розмір: size }), price, quantity],
      )).rows[0].id
    const line = (variantId: number) => ({ productId: id, variantId, name: '', price: 1, quantity: 1, image: null })
    const items = [line(await variant('160 см', 250, 3)), line(await variant('200 см', 300, 0))]
    await pool.query('UPDATE abandoned_carts SET items = $2 WHERE id = $1', [await cart(id), JSON.stringify(items)])
    expect(await carts.remindCarts(3)).toBe(1)
    expect(mail.sent[0].text).toContain('Стіл (160 см) — 1 шт. × 250 ₴ — 250 ₴')
    expect(mail.sent[0].text).not.toContain('200 см')
  })

  it('leaves alone a fresh cart, a buyer, a sold-out cart and who unsubscribed', async () => {
    const id = await product(3)
    await cart(id, 'fresh@example.com', 1)
    await cart(id, 'bought@example.com')
    await order({ customer_email: 'Bought@example.com', status: 'new' })
    await cart(id, 'back@example.com')
    await order({ customer_email: 'back@example.com', status: 'new', created_at: new Date(Date.now() - 6 * 3_600_000) })
    await cart(await product(0), 'soldout@example.com')
    await cart(id, 'stop@example.com')
    await optout.optOut('Stop@example.com')
    expect(await carts.remindCarts(3)).toBe(0)
  })

  it('takes up again the cart of an online order nobody paid, unless they bought otherwise', async () => {
    const { expirePendingPayments } = await import('@/lib/payments/expire-pending')
    const id = await product(3)
    const unpaid = async (email: string) => {
      const cartId = await cart(id, email)
      const { order_number } = await order({ customer_email: email, status: 'pending_payment', payment_status: 'unpaid' })
      // The invoice was never opened at the gateway and is days old.
      await pool.query(`UPDATE orders SET created_at = NOW() - INTERVAL '4 days' WHERE order_number = $1`, [order_number])
      await pool.query(`UPDATE abandoned_carts SET created_at = NOW() - INTERVAL '5 days', status = 'recovered', recovered_order_number = $2 WHERE id = $1`, [cartId, order_number])
      await pool.query(`INSERT INTO payments (gateway_code, order_reference, amount, status) VALUES ('monobank', $1, 200, 'pending')`, [order_number])
      return async () => (await pool.query(`SELECT status, recovered_order_number AS n FROM abandoned_carts WHERE id = $1`, [cartId])).rows[0]
    }
    const left = await unpaid('left@example.com')
    const bought = await unpaid('bought@example.com')
    await order({ customer_email: 'bought@example.com', status: 'new' })
    expect(await carts.remindCarts(3)).toBe(0)
    expect((await expirePendingPayments()).cancelled).toBe(2)
    expect(await left()).toEqual({ status: 'open', n: null })
    expect((await bought()).status).toBe('recovered')
    expect(await carts.remindCarts(3)).toBe(1)
    expect(mail.sent[0].to).toBe('left@example.com')
  })

  it('keeps the cart for later when the mail server is down, drops a refused address', async () => {
    const id = await cart(await product(3))
    const status = async () => (await pool.query(`SELECT status FROM abandoned_carts WHERE id = $1`, [id])).rows[0].status
    mail.error = Object.assign(new Error('auth'), { code: 'EAUTH', responseCode: 535 })
    await expect(carts.remindCarts(3)).rejects.toThrow()
    expect(await status()).toBe('open')
    mail.error = Object.assign(new Error('no such user'), { code: 'EENVELOPE', responseCode: 550 })
    expect(await carts.remindCarts(3)).toBe(0)
    expect(await status()).toBe('reminded')
  })

  it('writes when the product, and exactly the chosen size, is back', async () => {
    const id = await product(0)
    const size = async (q: number, name: string) =>
      (await pool.query(`INSERT INTO product_variants (product_id, options, price, quantity) VALUES ($1, $2, 150, $3) RETURNING id`, [id, { Розмір: name }, q])).rows[0].id
    const m = await size(0, 'M')
    await size(5, 'L')
    await pool.query(`INSERT INTO stock_alerts (product_id, variant_id, email) VALUES ($1, NULL, 'any@example.com'), ($1, $2, 'm@example.com')`, [id, m])
    expect(await alerts.sendStockAlerts()).toBe(0)
    await pool.query(`UPDATE products SET quantity = 5, is_in_stock = true, variants_enabled = true WHERE id = $1`, [id])
    expect(await alerts.sendStockAlerts()).toBe(1)
    await pool.query(`UPDATE product_variants SET quantity = 1 WHERE id = $1`, [m])
    expect(await alerts.sendStockAlerts()).toBe(1)
    expect(await alerts.sendStockAlerts()).toBe(0)
    expect(mail.sent.map((l) => l.to)).toEqual(['any@example.com', 'm@example.com'])
    expect(mail.sent[1].text).toContain('Розмір: M')
  })

  it('asks for a review once, not for old or refunded orders', async () => {
    const id = await product(3)
    await order({ updated_at: daysAgo(1) }, id)
    await order({ updated_at: daysAgo(40) }, id)
    await order({ updated_at: daysAgo(6), payment_status: 'refunded' }, id)
    const due = await order({ updated_at: daysAgo(6) }, id)
    expect(await reviews.requestReviews(5)).toBe(1)
    expect(await reviews.requestReviews(5)).toBe(0)
    const key = mail.sent[0].text.match(/review=([^#\s]+)#reviews/)![1]
    expect(await reviews.orderForReview(key, id)).toMatchObject({ email: 'buyer@example.com' })
    expect(await reviews.orderForReview(key, id + 999)).toBeNull()
    expect(await reviews.orderForReview(key.replace(String(due.id), String(due.id - 1)), id)).toBeNull()
  })

  it('names a product that ran low once, and again after a restock', async () => {
    const id = await product(2, 'Чайник <b>')
    await product(50)
    expect(await low.reportLowStock(3, 't', 'c')).toBe(1)
    expect(telegram.mock.calls[0][2]).toContain('Чайник &lt;b&gt;')
    expect(await low.reportLowStock(3, 't', 'c')).toBe(0)
    await pool.query(`UPDATE products SET quantity = 9 WHERE id = $1`, [id])
    expect(await low.reportLowStock(3, 't', 'c')).toBe(0)
    await pool.query(`UPDATE products SET quantity = 1 WHERE id = $1`, [id])
    telegram.mockResolvedValueOnce(false)
    await expect(low.reportLowStock(3, 't', 'c')).rejects.toThrow()
    expect(await low.reportLowStock(3, 't', 'c')).toBe(1)
  })

  it('takes one request per product and address, twenty per address', async () => {
    const { requestStockAlert } = await import('@/app/actions/reminders')
    const id = await product(0)
    const ask = (productId: number, email: string, variantId: number | null = null) => requestStockAlert({ productId, variantId, email })
    expect(await ask(id, 'a@example.com')).toEqual({ success: true })
    expect(await ask(id, 'A@example.com')).toEqual({ success: true })
    expect((await pool.query('SELECT email, locale FROM stock_alerts')).rows).toEqual([{ email: 'a@example.com', locale: 'ru' }])
    for (const [p, e, v] of [[id, 'nope', null], [id + 999, 'a@example.com', null], [id, 'a@example.com', 999], [1.5, 'a@example.com', null]] as const) {
      expect((await ask(p, e, v)).success).toBe(false)
    }
    for (let i = 0; i < 22; i++) await ask(await product(0), 'a@example.com')
    expect((await pool.query('SELECT 1 FROM stock_alerts')).rowCount).toBe(20)
  })

  it('unsubscribes only by the signed link and cancels waiting letters', async () => {
    const path = optout.unsubscribePath('A@example.com')
    const q = new URLSearchParams(path.split('?')[1])
    expect(optout.isUnsubscribeLink(q.get('email')!, q.get('key')!)).toBe(true)
    expect(optout.isUnsubscribeLink('b@example.com', q.get('key')!)).toBe(false)
    await pool.query(`INSERT INTO stock_alerts (product_id, email) VALUES ($1, 'a@example.com')`, [await product(0)])
    await optout.optOut('A@example.com')
    expect((await pool.query('SELECT 1 FROM stock_alerts')).rowCount).toBe(0)
  })

  it('lists orders by reason and counts each once', async () => {
    const wrong = await order({ status: 'pending_payment', payment_status: 'unpaid' })
    const pay = await pool.query(`INSERT INTO payments (gateway_code, order_reference, amount) VALUES ('liqpay', $1, 200) RETURNING id`, [wrong.order_number])
    await pool.query(`INSERT INTO payment_events (payment_id, type, status) VALUES ($1, 'callback', 'amount_mismatch')`, [pay.rows[0].id])
    await order({ status: 'cancelled', payment_status: 'paid' })
    await order({ status: 'new', created_at: daysAgo(4), payment_method: 'requisites', payment_status: 'unpaid' })
    await order({ status: 'done', payment_status: 'paid' })
    const groups = await attention.getAttentionGroups()
    expect(groups.map((g) => [g.kind, g.total])).toEqual([['paidCancelled', 1], ['wrongAmount', 1], ['notStarted', 1], ['unpaidRequisites', 1]])
    expect(await attention.countAttention()).toBe(3)
  })

  it('takes up to four photos from the author, before moderation only', async () => {
    const { POST } = await import('@/app/api/reviews/[id]/photos/route')
    const { reviewUploadKey } = await import('@/lib/shop/review-photos')
    const { rows } = await pool.query(`INSERT INTO product_reviews (product_id, author_name, body) VALUES ($1, 'A', 'ok') RETURNING id`, [await product(1)])
    const id = rows[0].id as number
    const png = await sharp({ create: { width: 20, height: 20, channels: 3, background: 'red' } }).png().toBuffer()
    const send = async (bytes: Uint8Array, key = reviewUploadKey(id)) => {
      const body = new FormData()
      body.set('file', new File([new Uint8Array(bytes)], 'a.png', { type: 'image/png' }))
      const res = await POST(new Request('https://shop.test/x', { method: 'POST', headers: { 'x-review-key': key }, body }), { params: Promise.resolve({ id: String(id) }) })
      return res.status
    }
    expect(await send(png, 'wrong')).toBe(403)
    expect(await send(Buffer.from('<svg onload=alert(1)>'))).toBe(400)
    expect(await Promise.all([1, 2, 3, 4, 5].map(() => send(png))).then((s) => s.sort())).toEqual([200, 200, 200, 200, 409])
    expect((await pool.query('SELECT jsonb_array_length(images) AS n FROM product_reviews')).rows[0].n).toBe(4)
    await pool.query(`UPDATE product_reviews SET images = '[]', status = 'approved'`)
    expect(await send(png)).toBe(409)
  })
})
