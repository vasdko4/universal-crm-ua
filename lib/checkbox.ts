// Checkbox ПРРО (програмний РРО) fiscalization.
//
// API: https://api.checkbox.ua/api/v1 (production),
//      https://api.checkbox.in.ua/api/v1 (test environment).
// Auth: X-License-Key header on every request + cashier token from
// POST /cashier/signinPinCode. Receipts need an open shift
// (GET /cashier/shift, POST /shifts, POST /shifts/close = Z-report).
// POST /receipts/sell accepts the receipt; Checkbox signs it async, so we
// poll GET /receipts/{id} until DONE/ERROR. Our receipt UUID is stored on
// the order before sending — a retry after a network drop gets
// `already_exists` and re-reads the same receipt instead of double-issuing.
//
// Server-side only: settings (license key, PIN) come decrypted from
// getStoreSettingsInternal(). Never import into a client component.
import { randomUUID } from 'node:crypto'
import { pool } from '@/lib/db'
import { getStoreSettingsInternal } from '@/lib/store-settings'
import { normalizeUaPhone } from '@/lib/shop/phone'
import type { CheckboxSettings } from '@/lib/store-settings-normalize'

const PROD_API = 'https://api.checkbox.ua/api/v1'
const TEST_API = 'https://api.checkbox.in.ua/api/v1'

export function checkboxApiBase(s: CheckboxSettings): string {
  return s.testMode ? TEST_API : PROD_API
}

export function isCheckboxConfigured(s: CheckboxSettings): boolean {
  return Boolean(s.licenseKey.trim() && s.pinCode.trim())
}

export type ReceiptItemInput = {
  name: string
  sku: string | null
  /** Unit price in UAH. */
  price: number
  quantity: number
}

export type ReceiptPayload = {
  id: string
  goods: {
    good: { code: string; name: string; price: number }
    quantity: number
    is_return?: true
    discounts?: { type: 'DISCOUNT'; mode: 'VALUE'; value: number }[]
  }[]
  payments: { type: 'CASHLESS' | 'CASH'; value: number; label?: string }[]
  delivery?: { email?: string; phone?: string }
  /** Return receipts only: UUID of the sell receipt being refunded. */
  related_receipt_id?: string
}

const kopiyky = (uah: number) => Math.round(uah * 100)

/** Checkbox rejects a receipt whose discount is bigger than the line it is on. */
function shareDiscount(goods: ReceiptPayload['goods'], discount: number): void {
  if (discount <= 0 || goods.length === 0) return
  const sums = goods.map((g) => Math.round((g.good.price * g.quantity) / 1000))
  const total = sums.reduce((a, b) => a + b, 0)
  const fitsFirst = discount < sums[0] || total <= 0
  let left = discount
  let rest = total
  goods.forEach((g, i) => {
    // Each line takes its share of what is left, so the parts add up exactly.
    const part = fitsFirst ? left : Math.min(sums[i], Math.ceil((left * sums[i]) / Math.max(rest, 1)))
    rest -= sums[i]
    left -= part
    if (part > 0) g.discounts = [{ type: 'DISCOUNT', mode: 'VALUE', value: part }]
  })
}

/**
 * Build a Checkbox sell-receipt payload. Prices in kopiyky, quantities in
 * thousandths. The order discount is attached to the first good (Checkbox
 * discount VALUE in kopiyky), or shared between the goods when it does not
 * fit there; delivery is a separate good line so the payments total equals
 * the order total exactly.
 */
export function buildReceiptPayload(input: {
  receiptId: string
  items: ReceiptItemInput[]
  discountTotal: number
  deliveryCost: number
  total: number
  paymentType: 'CASHLESS' | 'CASH'
  paymentLabel?: string
  email?: string | null
  phone?: string | null
}): ReceiptPayload {
  const goods: ReceiptPayload['goods'] = input.items.map((item, index) => ({
    good: {
      code: item.sku?.trim() || `item-${index + 1}`,
      name: item.name.slice(0, 255),
      price: kopiyky(item.price),
    },
    quantity: Math.round(item.quantity * 1000),
  }))

  if (input.deliveryCost > 0) {
    goods.push({
      good: { code: 'delivery', name: 'Доставка', price: kopiyky(input.deliveryCost) },
      quantity: 1000,
    })
  }

  shareDiscount(goods, kopiyky(input.discountTotal))

  const payload: ReceiptPayload = {
    id: input.receiptId,
    goods,
    payments: [
      {
        type: input.paymentType,
        value: kopiyky(input.total),
        ...(input.paymentType === 'CASHLESS' && input.paymentLabel
          ? { label: input.paymentLabel }
          : {}),
      },
    ],
  }
  const delivery: { email?: string; phone?: string } = {}
  if (input.email?.trim()) delivery.email = input.email.trim()
  // Checkbox takes 380XXXXXXXXX only and rejects the whole receipt otherwise,
  // while orders keep the number the way the shopper typed it.
  const phone = normalizeUaPhone(input.phone ?? '')
  if (phone) delivery.phone = phone
  if (delivery.email || delivery.phone) payload.delivery = delivery
  return payload
}

/**
 * Turn a sell payload into the return receipt for it. A refund of the whole
 * order returns the same lines. A partial refund is a sum the shop typed in,
 * with no goods attached, so it becomes one line for exactly that sum.
 */
export function buildRefundReceiptPayload(
  sell: ReceiptPayload,
  input: { receiptId: string; saleReceiptId: string; amount: number; orderNumber: string },
): ReceiptPayload {
  const value = kopiyky(input.amount)
  const full = value === sell.payments[0].value
  const goods: ReceiptPayload['goods'] = full
    ? sell.goods
    : [
        {
          good: {
            code: 'partial-refund',
            name: `Часткове повернення коштів, замовлення ${input.orderNumber}`.slice(0, 255),
            price: value,
          },
          quantity: 1000,
        },
      ]
  return {
    ...sell,
    id: input.receiptId,
    related_receipt_id: input.saleReceiptId,
    goods: goods.map((g) => ({ ...g, is_return: true })),
    payments: [{ ...sell.payments[0], value }],
  }
}

type CheckboxError = Error & { status?: number; code?: string }

async function checkboxFetch(
  s: CheckboxSettings,
  method: string,
  path: string,
  token: string | null,
  body?: unknown,
): Promise<Record<string, unknown>> {
  const res = await fetch(`${checkboxApiBase(s)}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      'X-License-Key': s.licenseKey.trim(),
      'X-Client-Name': 'universal-crm-ua',
      'X-Client-Version': '1.0',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(20_000),
  })
  const text = await res.text()
  let data: Record<string, unknown> = {}
  try {
    data = text ? (JSON.parse(text) as Record<string, unknown>) : {}
  } catch {
    /* non-JSON error body */
  }
  if (!res.ok) {
    const err = new Error(
      typeof data.message === 'string' ? data.message : `Checkbox API ${res.status}`,
    ) as CheckboxError
    err.status = res.status
    err.code = typeof data.code === 'string' ? data.code : undefined
    throw err
  }
  return data
}

// Cashier tokens are long-lived; cache per license+environment so we do not
// sign in on every receipt. A 401/403-auth response drops the cache.
let tokenCache: { key: string; token: string } | null = null

async function cashierToken(s: CheckboxSettings, force = false): Promise<string> {
  const key = `${checkboxApiBase(s)}:${s.licenseKey.trim()}`
  if (!force && tokenCache?.key === key) return tokenCache.token
  const data = await checkboxFetch(s, 'POST', '/cashier/signinPinCode', null, {
    pin_code: s.pinCode.trim(),
  })
  const token = typeof data.access_token === 'string' ? data.access_token : ''
  if (!token) throw new Error('Checkbox: не отримано токен касира')
  tokenCache = { key, token }
  return token
}

async function asCashier(
  s: CheckboxSettings,
  method: string,
  path: string,
  body?: unknown,
): Promise<Record<string, unknown>> {
  const token = await cashierToken(s)
  try {
    return await checkboxFetch(s, method, path, token, body)
  } catch (error) {
    const err = error as CheckboxError
    const authFailure =
      err.status === 401 || (err.status === 403 && /auth|token|signin/i.test(err.code ?? err.message))
    if (!authFailure) throw error
    const fresh = await cashierToken(s, true)
    return checkboxFetch(s, method, path, fresh, body)
  }
}

export type ShiftState = { status: string | null }

export async function getShiftState(s: CheckboxSettings): Promise<ShiftState> {
  try {
    const shift = await asCashier(s, 'GET', '/cashier/shift')
    return { status: typeof shift.status === 'string' ? shift.status : null }
  } catch (error) {
    // No open shift is reported as an error by the API.
    if ((error as CheckboxError).status === 404) return { status: null }
    throw error
  }
}

async function ensureShiftOpen(s: CheckboxSettings): Promise<void> {
  const shift = await getShiftState(s)
  if (shift.status === 'OPENED') return
  await asCashier(s, 'POST', '/shifts', {})
  for (let i = 0; i < 10; i++) {
    await new Promise((r) => setTimeout(r, 1000))
    const next = await getShiftState(s)
    if (next.status === 'OPENED') return
  }
  throw new Error('Checkbox: зміна не відкрилася')
}

export async function openShift(s: CheckboxSettings): Promise<ShiftState> {
  await ensureShiftOpen(s)
  return getShiftState(s)
}

export async function closeShift(s: CheckboxSettings): Promise<ShiftState> {
  await asCashier(s, 'POST', '/shifts/close', {})
  return getShiftState(s)
}

export async function testCheckboxConnection(
  s: CheckboxSettings,
): Promise<{ ok: boolean; error?: string; shiftStatus?: string | null }> {
  if (!isCheckboxConfigured(s)) return { ok: false, error: 'Заповніть ключ ліцензії та PIN касира' }
  try {
    await cashierToken(s, true)
    const shift = await getShiftState(s)
    return { ok: true, shiftStatus: shift.status }
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : 'Помилка підключення' }
  }
}

export type FiscalizeResult = {
  ok: boolean
  status: 'done' | 'pending' | 'error' | 'skipped'
  fiscalCode?: string | null
  fiscalUrl?: string | null
  error?: string
  /** Checkbox rejected this receipt: repeating the same UUID cannot help. */
  final?: boolean
}

type ReceiptState =
  | { state: 'done'; fiscalCode: string | null; fiscalUrl: string | null }
  | { state: 'rejected'; status: string }
  | { state: 'pending' }

async function readReceipt(s: CheckboxSettings, receiptId: string): Promise<ReceiptState> {
  const receipt = await asCashier(s, 'GET', `/receipts/${receiptId}`)
  const status = typeof receipt.status === 'string' ? receipt.status : ''
  if (status === 'DONE') {
    return {
      state: 'done',
      fiscalCode: typeof receipt.fiscal_code === 'string' ? receipt.fiscal_code : null,
      fiscalUrl: typeof receipt.tax_url === 'string' ? receipt.tax_url : null,
    }
  }
  if (status === 'ERROR' || status === 'CANCELLED') return { state: 'rejected', status }
  return { state: 'pending' }
}

/** Send a receipt and wait briefly for the signature. Safe to repeat with the same UUID. */
async function sendReceipt(s: CheckboxSettings, payload: ReceiptPayload): Promise<ReceiptState> {
  if (s.autoOpenShift) await ensureShiftOpen(s)
  try {
    await asCashier(s, 'POST', '/receipts/sell', payload)
  } catch (error) {
    // A previous attempt may have reached Checkbox although its answer was
    // lost. If the receipt is there, carry on with it; otherwise report the
    // original error.
    const known = await readReceipt(s, payload.id).catch(() => null)
    if (!known) throw error
  }
  // Checkbox signs async: poll briefly, then leave 'pending' for retry.
  for (let i = 0; i < 8; i++) {
    const state = await readReceipt(s, payload.id)
    if (state.state !== 'pending') return state
    await new Promise((r) => setTimeout(r, 1500))
  }
  return { state: 'pending' }
}

async function loadOrder(orderId: number) {
  const { rows } = await pool.query(
    `SELECT id, order_number, payment_method, payment_status, customer_email, customer_phone,
            items_total, delivery_cost, discount_total, total,
            fiscal_receipt_id, fiscal_status, fiscal_code, fiscal_url
       FROM orders WHERE id = $1`,
    [orderId],
  )
  return rows[0]
}

async function sellPayload(
  order: Awaited<ReturnType<typeof loadOrder>>,
  settings: CheckboxSettings,
  receiptId: string,
): Promise<ReceiptPayload> {
  const { rows: items } = await pool.query(
    'SELECT name, sku, price, quantity FROM order_items WHERE order_id = $1 ORDER BY id',
    [order.id],
  )
  return buildReceiptPayload({
    receiptId,
    items: items.map((i) => ({
      name: String(i.name),
      sku: i.sku ? String(i.sku) : null,
      price: Number(i.price),
      quantity: Number(i.quantity),
    })),
    discountTotal: Number(order.discount_total ?? 0),
    deliveryCost: Number(order.delivery_cost ?? 0),
    total: Number(order.total),
    paymentType: order.payment_method === 'cod' || order.payment_method === 'cash' ? 'CASH' : 'CASHLESS',
    paymentLabel: settings.paymentLabel,
    email: order.customer_email,
    phone: order.customer_phone,
  })
}

async function receiptNote(orderId: number, message: string): Promise<void> {
  await pool
    .query(
      `INSERT INTO order_history (order_id, type, message, actor)
       VALUES ($1, 'note', $2, 'ПРРО Checkbox')`,
      [orderId, message],
    )
    .catch(() => {})
}

async function saveSaleDone(orderId: number, fiscalCode: string | null, fiscalUrl: string | null): Promise<void> {
  await pool.query(
    `UPDATE orders SET fiscal_status = 'done', fiscal_code = $2, fiscal_url = $3 WHERE id = $1`,
    [orderId, fiscalCode, fiscalUrl],
  )
  await receiptNote(orderId, `Фіскальний чек пробито${fiscalCode ? `: № ${fiscalCode}` : ''}`)
}

/**
 * Issue (or re-read) the fiscal receipt for an order. Idempotent: the
 * receipt UUID is claimed on the order row before sending, and an order
 * already fiscalized returns its stored result. Never throws — callers in
 * payment settlement must not break on a Checkbox outage.
 */
export async function fiscalizeOrder(orderId: number): Promise<FiscalizeResult> {
  try {
    const settings = (await getStoreSettingsInternal()).checkbox
    if (!settings.enabled || !isCheckboxConfigured(settings)) {
      return { ok: false, status: 'skipped' }
    }

    const order = await loadOrder(orderId)
    if (!order) return { ok: false, status: 'error', error: 'Замовлення не знайдено' }
    if (order.fiscal_status === 'done') {
      return { ok: true, status: 'done', fiscalCode: order.fiscal_code, fiscalUrl: order.fiscal_url }
    }
    // Fiscal receipt only after a successful order: payment must be
    // confirmed (online gateway paid, or COD marked paid when the money
    // was received). Never fiscalize an unpaid/pending order.
    if (order.payment_status !== 'paid' && order.payment_status !== 'partially_refunded') {
      return { ok: false, status: 'skipped', error: 'Чек пробивається лише після успішної оплати замовлення' }
    }

    // Claim the receipt UUID once; concurrent callers share it.
    let receiptId: string = order.fiscal_receipt_id ?? ''
    if (!receiptId) {
      receiptId = randomUUID()
      const claimed = await pool.query(
        `UPDATE orders SET fiscal_receipt_id = $2, fiscal_status = 'pending'
          WHERE id = $1 AND fiscal_receipt_id IS NULL RETURNING fiscal_receipt_id`,
        [orderId, receiptId],
      )
      if ((claimed.rowCount ?? 0) === 0) {
        const again = await pool.query('SELECT fiscal_receipt_id FROM orders WHERE id = $1', [orderId])
        receiptId = again.rows[0]?.fiscal_receipt_id ?? receiptId
      }
    }

    const sent = await sendReceipt(settings, await sellPayload(order, settings, receiptId))
    if (sent.state === 'done') {
      await saveSaleDone(orderId, sent.fiscalCode, sent.fiscalUrl)
      return { ok: true, status: 'done', fiscalCode: sent.fiscalCode, fiscalUrl: sent.fiscalUrl }
    }
    if (sent.state === 'rejected') {
      // This UUID is spent; a manual retry needs a fresh one.
      await pool.query(
        `UPDATE orders SET fiscal_status = 'error', fiscal_receipt_id = $3
          WHERE id = $1 AND fiscal_receipt_id = $2 AND fiscal_status IS DISTINCT FROM 'done'`,
        [orderId, receiptId, randomUUID()],
      )
      return { ok: false, status: 'error', final: true, error: `Checkbox: чек у статусі ${sent.status}` }
    }
    await pool.query(`UPDATE orders SET fiscal_status = 'pending' WHERE id = $1`, [orderId])
    return { ok: true, status: 'pending' }
  } catch (error) {
    console.error('[checkbox] fiscalize failed:', error)
    await pool
      .query(`UPDATE orders SET fiscal_status = 'error' WHERE id = $1 AND fiscal_status IS DISTINCT FROM 'done'`, [
        orderId,
      ])
      .catch(() => {})
    return { ok: false, status: 'error', error: error instanceof Error ? error.message : 'Помилка ПРРО' }
  }
}

/** Issue (or re-read) one return receipt from fiscal_refunds. Never throws. */
export async function fiscalizeRefund(refundId: number): Promise<FiscalizeResult> {
  const setStatus = (status: string) =>
    pool.query(`UPDATE fiscal_refunds SET status = $2 WHERE id = $1 AND status <> 'done'`, [refundId, status])
  try {
    const settings = (await getStoreSettingsInternal()).checkbox
    if (!settings.enabled || !isCheckboxConfigured(settings)) {
      return { ok: false, status: 'skipped', error: 'Checkbox вимкнено в налаштуваннях' }
    }
    const { rows } = await pool.query(
      'SELECT order_id, receipt_id, amount, status, attempts, fiscal_code, fiscal_url FROM fiscal_refunds WHERE id = $1',
      [refundId],
    )
    const refund = rows[0]
    if (!refund) return { ok: false, status: 'skipped', error: 'Чек повернення не знайдено' }
    if (refund.status === 'done') {
      return { ok: true, status: 'done', fiscalCode: refund.fiscal_code, fiscalUrl: refund.fiscal_url }
    }
    const order = await loadOrder(refund.order_id)

    // The return must point at a signed sell receipt. Ours may have been sent
    // moments before the refund, with the answer still unknown here.
    if (order.fiscal_status !== 'done') {
      const sale = await readReceipt(settings, order.fiscal_receipt_id).catch((e: CheckboxError) => {
        if (e.status === 404) return null
        throw e
      })
      if (sale?.state === 'done') {
        await saveSaleDone(order.id, sale.fiscalCode, sale.fiscalUrl)
      } else if (order.payment_status === 'refunded' && sale?.state !== 'pending' && refund.attempts > 0) {
        // Still no sell receipt on a second look, and a refunded order never
        // gets one: there is nothing to return.
        await setStatus('not_needed')
        return { ok: true, status: 'skipped' }
      } else {
        await setStatus('pending')
        return { ok: false, status: 'pending', error: 'Чек продажу ще не пробито' }
      }
    }

    const sell = await sellPayload(order, settings, refund.receipt_id)
    const sent = await sendReceipt(
      settings,
      buildRefundReceiptPayload(sell, {
        receiptId: refund.receipt_id,
        saleReceiptId: order.fiscal_receipt_id,
        amount: Number(refund.amount),
        orderNumber: String(order.order_number),
      }),
    )
    if (sent.state === 'done') {
      const saved = await pool.query(
        `UPDATE fiscal_refunds SET status = 'done', fiscal_code = $2, fiscal_url = $3
          WHERE id = $1 AND status <> 'done'`,
        [refundId, sent.fiscalCode, sent.fiscalUrl],
      )
      if (saved.rowCount) {
        await receiptNote(
          order.id,
          `Чек повернення на ${Number(refund.amount).toFixed(2)} пробито${sent.fiscalCode ? `: № ${sent.fiscalCode}` : ''}`,
        )
      }
      return { ok: true, status: 'done', fiscalCode: sent.fiscalCode, fiscalUrl: sent.fiscalUrl }
    }
    if (sent.state === 'rejected') {
      // This UUID is spent; a manual retry needs a fresh one.
      await pool.query(
        `UPDATE fiscal_refunds SET status = 'error', receipt_id = $3
          WHERE id = $1 AND receipt_id = $2 AND status <> 'done'`,
        [refundId, refund.receipt_id, randomUUID()],
      )
      return { ok: false, status: 'error', final: true, error: `Checkbox: чек у статусі ${sent.status}` }
    }
    await setStatus('pending')
    return { ok: true, status: 'pending' }
  } catch (error) {
    console.error('[checkbox] refund receipt failed:', error)
    await setStatus('error').catch(() => {})
    return { ok: false, status: 'error', error: error instanceof Error ? error.message : 'Помилка ПРРО' }
  }
}
