// Background issuing and automatic retry of Checkbox receipts.
//
// orders.fiscal_retry_at drives it: it is set when a receipt is queued and
// after every transient failure, and cleared once the receipt is done, was
// rejected by Checkbox for good, or ran out of attempts. Orders from before
// this column existed have NULL there and are never fiscalized on their own.
import { randomUUID } from 'node:crypto'
import { after } from 'next/server'
import { pool, withDbClient } from '@/lib/db'
import { fiscalizeOrder, fiscalizeRefund, isCheckboxConfigured, type FiscalizeResult } from '@/lib/checkbox'
import { getStoreSettingsInternal } from '@/lib/store-settings'
import { reportError } from '@/lib/server-errors'

/** Minutes until the next try, by number of attempts already made. */
const BACKOFF_MINUTES = [5, 15, 30, 60, 180, 360, 720]
/** One receipt may take ~25s, so stop starting new ones well before maxDuration. */
const RETRY_BUDGET_MS = 25_000

async function isCheckboxOn(): Promise<boolean> {
  const settings = (await getStoreSettingsInternal()).checkbox
  return Boolean(settings.enabled && isCheckboxConfigured(settings))
}

/** Issue the receipt and schedule (or cancel) the next attempt. Never throws. */
export async function runFiscalReceipt(orderId: number): Promise<void> {
  try {
    // Switched off meanwhile: keep the receipt queued for when it is on again.
    if (!(await isCheckboxOn())) return
    const result = await fiscalizeOrder(orderId)
    if (result.status === 'done' || result.status === 'skipped' || result.final) {
      await pool.query('UPDATE orders SET fiscal_retry_at = NULL WHERE id = $1', [orderId])
      // Money may have gone back before the sell receipt was signed.
      if (result.status === 'done') await queueRefundReceipts(orderId)
      if (result.final) {
        await reportError('checkbox.receipt-rejected', new Error('receipt rejected'), {
          alertAdmin: true,
          context: { orderId },
        })
      }
      return
    }
    const { rows } = await pool.query<{ fiscal_attempts: number }>(
      'UPDATE orders SET fiscal_attempts = fiscal_attempts + 1 WHERE id = $1 RETURNING fiscal_attempts',
      [orderId],
    )
    const attempts = rows[0]?.fiscal_attempts ?? 1
    const minutes = BACKOFF_MINUTES[attempts - 1] ?? null
    await pool.query(
      `UPDATE orders SET fiscal_retry_at = NOW() + make_interval(mins => $2::int) WHERE id = $1`,
      [orderId, minutes],
    )
    if (minutes === null) {
      await reportError('checkbox.receipt-gave-up', new Error('receipt attempts exhausted'), {
        alertAdmin: true,
        context: { orderId },
      })
    }
  } catch (e) {
    await reportError('checkbox.queue', e, { context: { orderId } })
  }
}

/** Queue the receipt of a just-paid order and issue it once the response is sent. */
export async function queueFiscalReceipt(orderId: number): Promise<void> {
  try {
    const settings = (await getStoreSettingsInternal()).checkbox
    if (!settings.enabled || !isCheckboxConfigured(settings)) return
    // Persisted first: if the process dies before after() runs, cron picks it up.
    await pool.query(
      `UPDATE orders
          SET fiscal_status = 'pending', fiscal_retry_at = NOW() + INTERVAL '5 minutes'
        WHERE id = $1 AND fiscal_status IS DISTINCT FROM 'done'`,
      [orderId],
    )
  } catch (e) {
    await reportError('checkbox.queue', e, { context: { orderId } })
  }
  try {
    after(() => runFiscalReceipt(orderId))
  } catch {
    // No request scope (script, scheduler): issue it right here.
    await runFiscalReceipt(orderId)
  }
}

/**
 * Queue a return receipt for whatever part of the order's refunded money has
 * none yet. Driven by the refund ledger, not by the caller's amount, so an
 * admin refund and the gateway's webhook about it give one receipt.
 * Orders without a sell receipt are left alone. Never throws.
 */
export async function queueRefundReceipts(orderId: number): Promise<void> {
  let refundId: number | undefined
  try {
    const settings = (await getStoreSettingsInternal()).checkbox
    if (!settings.enabled || !isCheckboxConfigured(settings)) return
    refundId = await withDbClient(async (client) => {
      // The row lock serializes concurrent refunds of the same order.
      const { rows } = await client.query<{ total: string; payment_status: string; order_number: string }>(
        `SELECT total, payment_status, order_number FROM orders
          WHERE id = $1 AND fiscal_receipt_id IS NOT NULL FOR UPDATE`,
        [orderId],
      )
      if (!rows[0]) return undefined
      const { rows: inserted } = await client.query<{ id: number }>(
        `INSERT INTO fiscal_refunds (order_id, receipt_id, amount, retry_at)
         SELECT $1::int, $2, due.amount, NOW() + INTERVAL '5 minutes'
           FROM (
             SELECT (CASE WHEN $3 = 'refunded' THEN $4::numeric
                          ELSE LEAST($4::numeric, COALESCE((SELECT MAX(refunded_amount) FROM payments
                                                             WHERE order_reference = $5), 0)) END)
                    - COALESCE((SELECT SUM(amount) FROM fiscal_refunds WHERE order_id = $1::int), 0) AS amount
           ) due
          WHERE due.amount > 0
         RETURNING id`,
        [orderId, randomUUID(), rows[0].payment_status, rows[0].total, rows[0].order_number],
      )
      return inserted[0]?.id
    })
  } catch (e) {
    await reportError('checkbox.refund-queue', e, { alertAdmin: true, context: { orderId } })
  }
  if (refundId === undefined) return
  const id = refundId
  try {
    after(() => runRefundReceipt(id))
  } catch {
    await runRefundReceipt(id)
  }
}

/** Issue one return receipt and schedule (or cancel) the next attempt. Never throws. */
export async function runRefundReceipt(refundId: number): Promise<FiscalizeResult> {
  if (!(await isCheckboxOn())) return { ok: false, status: 'skipped', error: 'Checkbox вимкнено в налаштуваннях' }
  const result = await fiscalizeRefund(refundId)
  try {
    const settled = result.status === 'done' || result.status === 'skipped' || result.final
    const { rows } = await pool.query<{ order_id: number; attempts: number }>(
      `UPDATE fiscal_refunds SET attempts = attempts + $2::int, retry_at = NULL WHERE id = $1
       RETURNING order_id, attempts`,
      [refundId, settled ? 0 : 1],
    )
    if (!rows[0]) return result
    const minutes = settled ? null : (BACKOFF_MINUTES[rows[0].attempts - 1] ?? null)
    if (minutes !== null) {
      await pool.query(`UPDATE fiscal_refunds SET retry_at = NOW() + make_interval(mins => $2::int) WHERE id = $1`, [
        refundId,
        minutes,
      ])
    } else if (result.final || !settled) {
      await reportError(
        result.final ? 'checkbox.refund-rejected' : 'checkbox.refund-gave-up',
        new Error('refund receipt not issued'),
        { alertAdmin: true, context: { orderId: rows[0].order_id } },
      )
    }
  } catch (e) {
    await reportError('checkbox.refund-queue', e, { context: { reason: `refund receipt ${refundId}` } })
  }
  return result
}

/** Retry due receipts. Called by the expire-pending cron. */
export async function retryDueFiscalReceipts(now = Date.now): Promise<{ receiptsRetried: number }> {
  if (!(await isCheckboxOn())) return { receiptsRetried: 0 }
  const deadline = now() + RETRY_BUDGET_MS
  let receiptsRetried = 0
  while (now() < deadline) {
    // Claim one row by pushing its time forward, so overlapping runs and a
    // crash mid-receipt cannot loop on the same order.
    const { rows } = await pool.query<{ id: number }>(
      `UPDATE orders SET fiscal_retry_at = NOW() + INTERVAL '5 minutes'
        WHERE id = (
          SELECT id FROM orders
           WHERE fiscal_retry_at <= NOW()
           ORDER BY fiscal_retry_at
           LIMIT 1
           FOR UPDATE SKIP LOCKED
        )
        RETURNING id`,
    )
    if (!rows[0]) break
    await runFiscalReceipt(rows[0].id)
    receiptsRetried++
  }
  while (now() < deadline) {
    const { rows } = await pool.query<{ id: number }>(
      `UPDATE fiscal_refunds SET retry_at = NOW() + INTERVAL '5 minutes'
        WHERE id = (
          SELECT id FROM fiscal_refunds
           WHERE retry_at <= NOW()
           ORDER BY retry_at
           LIMIT 1
           FOR UPDATE SKIP LOCKED
        )
        RETURNING id`,
    )
    if (!rows[0]) break
    await runRefundReceipt(rows[0].id)
    receiptsRetried++
  }
  return { receiptsRetried }
}
