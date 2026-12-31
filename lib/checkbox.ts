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
    discounts?: { type: 'DISCOUNT'; mode: 'VALUE'; value: number }[]
  }[]
  payments: { type: 'CASHLESS' | 'CASH'; value: number; label?: string }[]
  delivery?: { email?: string; phone?: string }
}

const kopiyky = (uah: number) => Math.round(uah * 100)

/**
 * Build a Checkbox sell-receipt payload. Prices in kopiyky, quantities in
 * thousandths. The order discount is attached to the first good (Checkbox
 * discount VALUE in kopiyky); delivery is a separate good line so the
 * payments total equals the order total exactly.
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

  const discount = kopiyky(input.discountTotal)
  if (discount > 0 && goods.length > 0) {
    goods[0].discounts = [{ type: 'DISCOUNT', mode: 'VALUE', value: discount }]
  }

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
  if (input.phone?.trim()) delivery.phone = input.phone.trim()
  if (delivery.email || delivery.phone) payload.delivery = delivery
  return payload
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

    const { rows } = await pool.query(
      `SELECT id, order_number, payment_method, payment_status, customer_email, customer_phone,
              items_total, delivery_cost, discount_total, total,
              fiscal_receipt_id, fiscal_status, fiscal_code, fiscal_url
         FROM orders WHERE id = $1`,
      [orderId],
    )
    const order = rows[0]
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

    const { rows: items } = await pool.query(
      'SELECT name, sku, price, quantity FROM order_items WHERE order_id = $1 ORDER BY id',
      [orderId],
    )
    const isCash = order.payment_method === 'cod'
    const payload = buildReceiptPayload({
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
      paymentType: isCash ? 'CASH' : 'CASHLESS',
      paymentLabel: settings.paymentLabel,
      email: order.customer_email,
      phone: order.customer_phone,
    })

    if (settings.autoOpenShift) await ensureShiftOpen(settings)

    try {
      await asCashier(settings, 'POST', '/receipts/sell', payload)
    } catch (error) {
      // already_exists: a previous attempt reached Checkbox — re-read below.
      if (!/already_exists/.test((error as CheckboxError).code ?? '')) throw error
    }

    // Checkbox signs async: poll briefly, then leave 'pending' for retry.
    for (let i = 0; i < 8; i++) {
      const receipt = await asCashier(settings, 'GET', `/receipts/${receiptId}`)
      const status = typeof receipt.status === 'string' ? receipt.status : ''
      if (status === 'DONE') {
        const fiscalCode = typeof receipt.fiscal_code === 'string' ? receipt.fiscal_code : null
        const fiscalUrl = typeof receipt.tax_url === 'string' ? receipt.tax_url : null
        await pool.query(
          `UPDATE orders SET fiscal_status = 'done', fiscal_code = $2, fiscal_url = $3 WHERE id = $1`,
          [orderId, fiscalCode, fiscalUrl],
        )
        await pool
          .query(
            `INSERT INTO order_history (order_id, type, message, actor)
             VALUES ($1, 'note', $2, 'ПРРО Checkbox')`,
            [orderId, `Фіскальний чек пробито${fiscalCode ? `: № ${fiscalCode}` : ''}`],
          )
          .catch(() => {})
        return { ok: true, status: 'done', fiscalCode, fiscalUrl }
      }
      if (status === 'ERROR' || status === 'CANCELLED') {
        await pool.query(`UPDATE orders SET fiscal_status = 'error' WHERE id = $1`, [orderId])
        return { ok: false, status: 'error', final: true, error: `Checkbox: чек у статусі ${status}` }
      }
      await new Promise((r) => setTimeout(r, 1500))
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
