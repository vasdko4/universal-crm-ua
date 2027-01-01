import crypto from 'crypto'
import { fetchWithTimeout } from '@/lib/http'

/** True when the gateway row is active AND has real credentials (not seed placeholders). */
export function isGatewayConfigured(code: string, config: unknown): boolean {
  const c = config && typeof config === 'object' ? (config as Record<string, unknown>) : {}
  const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '')
  if (code === 'wayforpay') {
    return Boolean(str(c.merchantAccount) && str(c.merchantSecretKey) && str(c.merchantDomainName))
  }
  if (code === 'monobank') {
    const token = str(c.token)
    return token.length > 0 && !token.startsWith('test_')
  }
  if (code === 'liqpay') {
    return Boolean(str(c.publicKey) && str(c.privateKey))
  }
  return false
}

export type GatewayResult = {
  ok: boolean
  status?: string
  invoiceId?: string
  paymentUrl?: string
  amount?: number
  refundedAmount?: number
  currency?: string
  /** The gateway accepted the refund but has not carried it out yet. */
  processing?: boolean
  /** The request may have been carried out although no answer came. */
  ambiguous?: boolean
  message?: string
  raw?: unknown
}

const CURRENCY_CODES: Record<string, number> = {
  UAH: 980,
  USD: 840,
  EUR: 978,
}

export const GATEWAY_CURRENCIES = ['UAH', 'USD', 'EUR'] as const

/** True only for currencies both gateways support. Anything else is rejected
 * by the invoice creators below instead of being signed/sent as-is. */
export function isSupportedGatewayCurrency(currency: unknown): currency is (typeof GATEWAY_CURRENCIES)[number] {
  return typeof currency === 'string' && (GATEWAY_CURRENCIES as readonly string[]).includes(currency)
}

/* ------------------------------- WayForPay -------------------------------- */

type WayForPayConfig = {
  merchantAccount?: string
  merchantSecretKey?: string
  merchantDomainName?: string
  // Optional. Not part of the payment API signature; kept for account-level ops.
  merchantPassword?: string
}

// WayForPay transactionStatus -> internal status. Shared by CHECK_STATUS and webhook.
const WFP_STATUS_MAP: Record<string, string> = {
  Approved: 'paid',
  Pending: 'pending',
  InProcessing: 'pending',
  WaitingAuthComplete: 'pending',
  Declined: 'failed',
  Refunded: 'refunded',
  Voided: 'refunded',
  Expired: 'expired',
  RefundInProcessing: 'pending',
}

/**
 * Maps a raw WayForPay transactionStatus to our internal status, or null when
 * the answer carries no known status (error payload, empty body, a new status
 * we don't know yet). Callers must treat null as "unknown, retry later" —
 * never as 'pending': mapping garbage to 'pending' let expire-pending treat
 * a dead invoice as still payable forever. Pure so the rule is unit-testable.
 */
export function wfpStatusFromTransaction(transactionStatus: unknown): string | null {
  const mapped = typeof transactionStatus === 'string' ? WFP_STATUS_MAP[transactionStatus] : undefined
  return typeof mapped === 'string' ? mapped : null
}

// Monobank invoice status -> internal status.
const MONO_STATUS_MAP: Record<string, string> = {
  created: 'pending',
  processing: 'pending',
  hold: 'pending',
  success: 'paid',
  failure: 'failed',
  reversed: 'refunded',
  expired: 'expired',
}

/** Same rule as wfpStatusFromTransaction, for Monobank invoice statuses. Pure. */
export function monoStatusFromInvoice(status: unknown): string | null {
  const mapped = typeof status === 'string' ? MONO_STATUS_MAP[status] : undefined
  return typeof mapped === 'string' ? mapped : null
}

const CURRENCY_BY_NUMBER: Record<string, string> = { '980': 'UAH', '840': 'USD', '978': 'EUR' }

/** ISO letters from a gateway's currency field (Monobank sends the number). */
function currencyCode(value: unknown): string | undefined {
  if (value == null || value === '') return undefined
  return CURRENCY_BY_NUMBER[String(value)] ?? String(value).toUpperCase()
}

function positiveAmount(value: unknown): number | undefined {
  const n = Number(value)
  return Number.isFinite(n) && n > 0 ? n : undefined
}

/** Sum of the refunds Monobank has carried out on an invoice. Pure. */
export function monoRefundedAmount(cancelList: unknown): number | undefined {
  if (!Array.isArray(cancelList)) return undefined
  const cents = cancelList
    .filter((c) => c?.status === 'success')
    .reduce((sum: number, c) => sum + (Number(c.amount) || 0), 0)
  return positiveAmount(cents / 100)
}

/** The connection was never made, so the gateway did not get the request. */
const NOT_SENT_CODES = new Set(['ENOTFOUND', 'EAI_AGAIN', 'ECONNREFUSED', 'UND_ERR_CONNECT_TIMEOUT'])

/**
 * A refund request that broke off midway (timeout, lost connection, unreadable
 * answer): the money may be gone already, so it must not be sent again blindly.
 */
function brokenRefund(e: unknown): GatewayResult {
  const { message, cause } = e as Error & { cause?: { code?: string } }
  return { ok: false, ambiguous: !NOT_SENT_CODES.has(cause?.code ?? ''), message }
}

export type PendingRefundDecision =
  | { outcome: 'finalized' }
  | { outcome: 'cleared' }
  | { outcome: 'unknown' }

/**
 * Decides what a retry may do with a pending refund reserve, from the
 * gateway's normalized CHECK_STATUS answer (refundPayment reconciles the
 * reserve before trusting any local flag).
 *
 * - 'refunded' at the gateway proves the money moved: finalize the reserve.
 * - 'paid' at the gateway proves a FULL pending refund never executed (a
 *   full refund would have flipped the gateway status): release the reserve
 *   and retry fresh.
 * - anything else cannot prove either way: a PARTIAL pending refund behind
 *   a still-'paid' invoice cannot be disproved from the status alone, and a
 *   failed/expired invoice answer is not proof the refund didn't happen.
 *   Keep the reserve and let the admin reconcile in the gateway cabinet.
 * Pure so the rule is unit-testable.
 */
export function reconcilePendingRefund(input: {
  gatewayStatus: string | null | undefined
  pendingAmount: number
  alreadyRefunded: number
  total: number
  /** Total refunded so far, for gateways that report it. */
  gatewayRefunded?: number
}): PendingRefundDecision {
  const { gatewayStatus, pendingAmount, alreadyRefunded, total, gatewayRefunded } = input
  if (gatewayRefunded != null) {
    const expected = Number(alreadyRefunded) + Number(pendingAmount)
    if (gatewayRefunded >= expected - 0.001) return { outcome: 'finalized' }
    return gatewayRefunded <= Number(alreadyRefunded) + 0.001 ? { outcome: 'cleared' } : { outcome: 'unknown' }
  }
  if (gatewayStatus === 'refunded') return { outcome: 'finalized' }
  if (gatewayStatus === 'paid') {
    const pendingTotal = Number(alreadyRefunded) + Number(pendingAmount)
    if (pendingTotal >= Number(total) - 0.001) return { outcome: 'cleared' }
  }
  return { outcome: 'unknown' }
}

const WFP_API = 'https://api.wayforpay.com/api'

function wfpSignature(secret: string, fields: (string | number)[]): string {
  // WayForPay merchant API requires HMAC-MD5; SHA-256 is not accepted.
  // nosemgrep: javascript.node-stdlib.cryptography.crypto-weak-algorithm.crypto-weak-algorithm
  return crypto
    .createHmac('md5', secret)
    .update(fields.join(';'), 'utf8')
    .digest('hex')
}

async function wfpRequest(body: Record<string, unknown>): Promise<any> {
  // A hung gateway must not hang checkout: 15s hard timeout, the caller
  // turns a throw into a gateway-failure (order cancelled, admin alerted).
  const res = await fetchWithTimeout(WFP_API, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    timeoutMs: 15_000,
    label: 'WayForPay API',
  })
  return res.json()
}

export async function wayforpayCreateInvoice(
  config: WayForPayConfig,
  params: {
    orderReference: string
    amount: number
    currency: string
    productName: string
    clientEmail?: string
    clientPhone?: string
    // Server-to-server callback endpoint (WayForPay "Service URL").
    serviceUrl?: string
    // Browser redirect target after payment (WayForPay "returnUrl"/approvedUrl).
    returnUrl?: string
  },
): Promise<GatewayResult> {
  const { merchantAccount, merchantSecretKey, merchantDomainName } = config
  if (!merchantAccount || !merchantSecretKey || !merchantDomainName) {
    return { ok: false, message: 'WayForPay: не заполнены учётные данные шлюза' }
  }
  if (!isSupportedGatewayCurrency(params.currency)) {
    return { ok: false, message: 'WayForPay: неподдерживаемая валюта' }
  }
  const orderDate = Math.floor(Date.now() / 1000)
  const amount = Number(params.amount.toFixed(2))
  const productName = [params.productName]
  const productCount = [1]
  const productPrice = [amount]

  const signature = wfpSignature(merchantSecretKey, [
    merchantAccount,
    merchantDomainName,
    params.orderReference,
    orderDate,
    amount,
    params.currency,
    ...productName,
    ...productCount,
    ...productPrice,
  ])

  const body = {
    transactionType: 'CREATE_INVOICE',
    merchantAccount,
    merchantAuthType: 'SimpleSignature',
    merchantDomainName,
    merchantSignature: signature,
    apiVersion: 1,
    orderReference: params.orderReference,
    orderDate,
    amount,
    currency: params.currency,
    productName,
    productCount,
    productPrice,
    clientEmail: params.clientEmail || undefined,
    clientPhone: params.clientPhone || undefined,
    // serviceUrl/returnUrl are NOT part of the merchantSignature hash.
    serviceUrl: params.serviceUrl || undefined,
    returnUrl: params.returnUrl || undefined,
    language: 'UA',
  }

  try {
    const data = await wfpRequest(body)
    if (data?.reason === 'Ok' || data?.reasonCode === 1100 || data?.invoiceUrl) {
      return {
        ok: true,
        status: 'pending',
        paymentUrl: data.invoiceUrl,
        message: 'Счёт создан',
        raw: data,
      }
    }
    return { ok: false, message: data?.reason || 'Ошибка создания счёта', raw: data }
  } catch (e) {
    return { ok: false, message: (e as Error).message }
  }
}

export async function wayforpayCheckStatus(
  config: WayForPayConfig,
  orderReference: string,
): Promise<GatewayResult> {
  const { merchantAccount, merchantSecretKey } = config
  if (!merchantAccount || !merchantSecretKey) {
    return { ok: false, message: 'WayForPay: не заполнены учётные данные шлюза' }
  }
  const signature = wfpSignature(merchantSecretKey, [merchantAccount, orderReference])
  try {
    const data = await wfpRequest({
      transactionType: 'CHECK_STATUS',
      merchantAccount,
      orderReference,
      merchantSignature: signature,
      apiVersion: 1,
    })
    // An error/empty body (invoice not found, bad signature, unexpected
    // status) is NOT "still pending" — report it as unknown so every caller
    // (status refresh, storefront check, expire-pending) retries later
    // instead of treating a dead invoice as payable.
    const status = wfpStatusFromTransaction(data?.transactionStatus)
    if (status == null) {
      return {
        ok: false,
        message:
          data?.reason ||
          `WayForPay: невідомий статус платежу «${typeof data?.transactionStatus === 'string' ? data.transactionStatus : 'порожня відповідь'}»`,
        raw: data,
      }
    }
    return {
      ok: true,
      status,
      message: data?.transactionStatus,
      raw: data,
      amount: data?.amount != null ? Number(data.amount) : undefined,
      currency: currencyCode(data?.currency),
      refundedAmount: positiveAmount(data?.refundAmount),
    }
  } catch (e) {
    return { ok: false, message: (e as Error).message }
  }
}

export async function wayforpayRefund(
  config: WayForPayConfig,
  params: { orderReference: string; amount: number; currency: string; comment?: string },
): Promise<GatewayResult> {
  const { merchantAccount, merchantSecretKey } = config
  if (!merchantAccount || !merchantSecretKey) {
    return { ok: false, message: 'WayForPay: не заполнены учётные данные шлюза' }
  }
  const amount = Number(params.amount.toFixed(2))
  const signature = wfpSignature(merchantSecretKey, [
    merchantAccount,
    params.orderReference,
    amount,
    params.currency,
  ])
  try {
    const data = await wfpRequest({
      transactionType: 'REFUND',
      merchantAccount,
      orderReference: params.orderReference,
      amount,
      currency: params.currency,
      comment: params.comment || 'Возврат средств',
      merchantSignature: signature,
      apiVersion: 1,
    })
    const okCodes = [1100, 4014] // Ok / RefundInProcessing
    if (okCodes.includes(data?.reasonCode) || data?.reason === 'Ok') {
      return {
        ok: true,
        status: 'refunded',
        refundedAmount: amount,
        message: data?.reason || 'Возврат выполнен',
        processing: data?.reasonCode === 4014,
        raw: data,
      }
    }
    return { ok: false, message: data?.reason || 'Ошибка возврата', raw: data }
  } catch (e) {
    return brokenRefund(e)
  }
}

export type WayForPayCallback = {
  valid: boolean
  orderReference?: string
  status?: string
  transactionStatus?: string
  amount?: number
  currency?: string
  refundedAmount?: number
  raw: Record<string, unknown>
}

// Verifies the merchantSignature WayForPay sends to the Service URL and maps
// the transaction status to our internal status. Never trust an unverified body.
// An unknown transactionStatus maps to undefined (never 'pending') — the
// callback route must not settle it; see wfpStatusFromTransaction.
export function wayforpayVerifyCallback(
  secret: string,
  body: Record<string, unknown>,
): WayForPayCallback {
  const s = (k: string) => (body[k] == null ? '' : String(body[k]))
  const expected = wfpSignature(secret, [
    s('merchantAccount'),
    s('orderReference'),
    s('amount'),
    s('currency'),
    s('authCode'),
    s('cardPan'),
    s('transactionStatus'),
    s('reasonCode'),
  ])
  const received = s('merchantSignature')
  const left = Buffer.from(expected)
  const right = Buffer.from(received)
  const valid = left.length === right.length && crypto.timingSafeEqual(left, right)
  return {
    valid,
    orderReference: s('orderReference') || undefined,
    transactionStatus: s('transactionStatus') || undefined,
    status: wfpStatusFromTransaction(s('transactionStatus')) ?? undefined,
    amount: body.amount != null ? Number(body.amount) : undefined,
    currency: s('currency') || undefined,
    refundedAmount: positiveAmount(body.refundAmount),
    raw: body,
  }
}

// Builds the mandatory acknowledgment WayForPay expects in the webhook response.
export function wayforpayCallbackResponse(secret: string, orderReference: string) {
  const time = Math.floor(Date.now() / 1000)
  const status = 'accept'
  const signature = wfpSignature(secret, [orderReference, status, time])
  return { orderReference, status, time, signature }
}

/* -------------------------------- Monobank -------------------------------- */

type MonobankConfig = { token?: string }
const MONO_API = 'https://api.monobank.ua/api/merchant'

async function monoRequest(
  token: string,
  path: string,
  method: 'GET' | 'POST',
  body?: Record<string, unknown>,
): Promise<{ ok: boolean; data: any; httpStatus: number }> {
  const res = await fetchWithTimeout(`${MONO_API}${path}`, {
    method,
    headers: {
      'X-Token': token,
      'Content-Type': 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
    timeoutMs: 15_000,
    label: 'Monobank API',
  })
  const data = await res.json().catch(() => ({}))
  return { ok: res.ok, data, httpStatus: res.status }
}

export async function monobankCreateInvoice(
  config: MonobankConfig,
  params: {
    orderReference: string
    amount: number
    currency: string
    description: string
    redirectUrl?: string
    webHookUrl?: string
  },
): Promise<GatewayResult> {
  if (!config.token) {
    return { ok: false, message: 'Monobank: не указан токен эквайринга' }
  }
  if (!isSupportedGatewayCurrency(params.currency)) {
    return { ok: false, message: 'Monobank: неподдерживаемая валюта' }
  }
  const ccy = CURRENCY_CODES[params.currency]
  const body = {
    amount: Math.round(params.amount * 100),
    ccy,
    merchantPaymInfo: {
      reference: params.orderReference,
      destination: params.description,
    },
    redirectUrl: params.redirectUrl || undefined,
    webHookUrl: params.webHookUrl || undefined,
    validity: 3600,
  }
  try {
    const { ok, data } = await monoRequest(config.token, '/invoice/create', 'POST', body)
    if (ok && data?.invoiceId) {
      return {
        ok: true,
        status: 'pending',
        invoiceId: data.invoiceId,
        paymentUrl: data.pageUrl,
        message: 'Счёт создан',
        raw: data,
      }
    }
    return { ok: false, message: data?.errText || 'Ошибка создания счёта', raw: data }
  } catch (e) {
    return { ok: false, message: (e as Error).message }
  }
}

export async function monobankCheckStatus(
  config: MonobankConfig,
  invoiceId: string,
): Promise<GatewayResult> {
  if (!config.token) return { ok: false, message: 'Monobank: не указан токен эквайринга' }
  try {
    const { ok, data } = await monoRequest(
      config.token,
      `/invoice/status?invoiceId=${encodeURIComponent(invoiceId)}`,
      'GET',
    )
    if (!ok) return { ok: false, message: data?.errText || 'Ошибка запроса статуса', raw: data }
    // Same rule as WayForPay: an unknown status in a 200 answer is "unknown,
    // retry later", never 'pending'.
    const status = monoStatusFromInvoice(data?.status)
    if (status == null) {
      return {
        ok: false,
        message:
          data?.errText ||
          `Monobank: невідомий статус «${typeof data?.status === 'string' ? data.status : 'порожня відповідь'}»`,
        raw: data,
      }
    }
    const refunded = monoRefundedAmount(data?.cancelList)
    return {
      ok: true,
      // A partial refund leaves the invoice `success`; only cancelList shows it.
      status: status === 'paid' && refunded != null ? 'refunded' : status,
      message: data?.status,
      raw: data,
      amount: data?.amount != null ? Number(data.amount) / 100 : undefined,
      currency: currencyCode(data?.ccy),
      refundedAmount: refunded,
    }
  } catch (e) {
    return { ok: false, message: (e as Error).message }
  }
}

export async function monobankRefund(
  config: MonobankConfig,
  params: { invoiceId: string; amount: number },
): Promise<GatewayResult> {
  if (!config.token) return { ok: false, message: 'Monobank: не указан токен эквайринга' }
  const body = {
    invoiceId: params.invoiceId,
    amount: Math.round(params.amount * 100),
  }
  try {
    const { ok, data, httpStatus } = await monoRequest(config.token, '/invoice/cancel', 'POST', body)
    if (ok && (data?.status === 'processing' || data?.status === 'success')) {
      return {
        ok: true,
        status: 'refunded',
        refundedAmount: params.amount,
        processing: data?.status === 'processing',
        message: data?.status,
        raw: data,
      }
    }
    return { ok: false, ambiguous: httpStatus >= 500, message: data?.errText || 'Ошибка возврата', raw: data }
  } catch (e) {
    return brokenRefund(e)
  }
}

/* --------------------------------- LiqPay --------------------------------- */

type LiqPayConfig = { publicKey?: string; privateKey?: string }
const LIQPAY_API = 'https://www.liqpay.ua/api/request'

// LiqPay status -> internal status.
const LIQPAY_STATUS_MAP: Record<string, string> = {
  success: 'paid',
  sandbox: 'paid',
  processing: 'pending',
  wait_accept: 'pending',
  wait_secure: 'pending',
  wait_card: 'pending',
  wait_compensation: 'pending',
  invoice_wait: 'pending',
  prepared: 'pending',
  failure: 'failed',
  error: 'failed',
  reversed: 'refunded',
  refunded: 'refunded',
}

/** Same rule as wfpStatusFromTransaction, for LiqPay statuses. Pure. */
export function liqpayStatusFromPayment(status: unknown): string | null {
  const mapped = typeof status === 'string' ? LIQPAY_STATUS_MAP[status] : undefined
  return typeof mapped === 'string' ? mapped : null
}

/**
 * base64(sha1(private_key + data + private_key)). LiqPay fixes both the formula
 * and SHA-1 (its official SDKs do the same), so another hash is refused.
 */
function liqpaySignature(privateKey: string, data: string): string {
  // nosemgrep: javascript.node-stdlib.cryptography.crypto-weak-algorithm.crypto-weak-algorithm
  const hash = crypto.createHash('sha1') // NOSONAR typescript:S4790 — required by the LiqPay protocol
  return hash.update(privateKey + data + privateKey, 'utf8').digest('base64')
}

function liqpayData(privateKey: string, params: Record<string, unknown>) {
  const data = Buffer.from(JSON.stringify(params), 'utf8').toString('base64')
  const signature = liqpaySignature(privateKey, data)
  return { data, signature }
}

async function liqpayRequest(
  config: LiqPayConfig,
  params: Record<string, unknown>,
): Promise<any> {
  const { data, signature } = liqpayData(config.privateKey ?? '', {
    public_key: config.publicKey,
    version: 3,
    ...params,
  })
  const res = await fetchWithTimeout(LIQPAY_API, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ data, signature }).toString(),
    timeoutMs: 15_000,
    label: 'LiqPay API',
  })
  return res.json()
}

/**
 * Creates a LiqPay invoice (action invoice_send) and returns the hosted
 * payment page URL (href). The buyer pays by card / Apple Pay / Google Pay
 * on LiqPay's page; result arrives via server_url callback.
 */
export async function liqpayCreateInvoice(
  config: LiqPayConfig,
  params: {
    orderReference: string
    amount: number
    currency: string
    description: string
    clientEmail?: string
    serverUrl?: string
    resultUrl?: string
  },
): Promise<GatewayResult> {
  if (!config.publicKey || !config.privateKey) {
    return { ok: false, message: 'LiqPay: не заполнены ключи шлюза' }
  }
  if (!isSupportedGatewayCurrency(params.currency)) {
    return { ok: false, message: 'LiqPay: неподдерживаемая валюта' }
  }
  const amount = Number(params.amount.toFixed(2))
  try {
    const data = await liqpayRequest(config, {
      action: 'invoice_send',
      email: params.clientEmail || 'buyer@example.com',
      amount,
      currency: params.currency,
      order_id: params.orderReference,
      goods: [{ amount, count: 1, unit: 'шт', name: params.description.slice(0, 255) }],
      server_url: params.serverUrl || undefined,
      result_url: params.resultUrl || undefined,
      language: 'uk',
    })
    if (data?.result === 'ok' && data?.href) {
      return {
        ok: true,
        status: 'pending',
        invoiceId: data.invoice_id ? String(data.invoice_id) : undefined,
        paymentUrl: data.href,
        message: 'Счёт создан',
        raw: data,
      }
    }
    return { ok: false, message: data?.err_description || data?.err_code || 'Ошибка создания счёта', raw: data }
  } catch (e) {
    return { ok: false, message: (e as Error).message }
  }
}

export async function liqpayCheckStatus(
  config: LiqPayConfig,
  orderReference: string,
): Promise<GatewayResult> {
  if (!config.publicKey || !config.privateKey) {
    return { ok: false, message: 'LiqPay: не заполнены ключи шлюза' }
  }
  try {
    const data = await liqpayRequest(config, { action: 'status', order_id: orderReference })
    const status = liqpayStatusFromPayment(data?.status)
    if (status == null) {
      return {
        ok: false,
        message:
          data?.err_description ||
          `LiqPay: невідомий статус «${typeof data?.status === 'string' ? data.status : 'порожня відповідь'}»`,
        raw: data,
      }
    }
    return {
      ok: true,
      status,
      message: data?.status,
      raw: data,
      amount: data?.amount != null ? Number(data.amount) : undefined,
      currency: currencyCode(data?.currency),
      refundedAmount: status === 'refunded' ? positiveAmount(data?.refund_amount) : undefined,
    }
  } catch (e) {
    return { ok: false, message: (e as Error).message }
  }
}

export async function liqpayRefund(
  config: LiqPayConfig,
  params: { orderReference: string; amount: number },
): Promise<GatewayResult> {
  if (!config.publicKey || !config.privateKey) {
    return { ok: false, message: 'LiqPay: не заполнены ключи шлюза' }
  }
  const amount = Number(params.amount.toFixed(2))
  try {
    const data = await liqpayRequest(config, {
      action: 'refund',
      order_id: params.orderReference,
      amount,
    })
    if (data?.result === 'ok' || data?.status === 'reversed') {
      return { ok: true, status: 'refunded', refundedAmount: amount, message: data?.status, raw: data }
    }
    return { ok: false, message: data?.err_description || data?.err_code || 'Ошибка возврата', raw: data }
  } catch (e) {
    return brokenRefund(e)
  }
}

export type LiqPayCallback = {
  valid: boolean
  orderReference?: string
  status?: string
  amount?: number
  currency?: string
  refundedAmount?: number
  raw: Record<string, unknown>
}

// Verifies the LiqPay callback signature (base64 sha1 of private+data+private)
// and decodes the payload. Never trust an unverified body.
export function liqpayVerifyCallback(
  privateKey: string,
  data: string,
  signature: string,
): LiqPayCallback {
  const expected = liqpaySignature(privateKey, data)
  const left = Buffer.from(expected)
  const right = Buffer.from(signature)
  const valid = left.length === right.length && crypto.timingSafeEqual(left, right)
  let raw: Record<string, unknown> = {}
  try {
    raw = JSON.parse(Buffer.from(data, 'base64').toString('utf8')) as Record<string, unknown>
  } catch {
    return { valid: false, raw }
  }
  return {
    valid,
    orderReference: typeof raw.order_id === 'string' ? raw.order_id : undefined,
    status: liqpayStatusFromPayment(raw.status) ?? undefined,
    amount: raw.amount != null ? Number(raw.amount) : undefined,
    currency: typeof raw.currency === 'string' ? raw.currency : undefined,
    refundedAmount: positiveAmount(raw.refund_amount),
    raw,
  }
}
