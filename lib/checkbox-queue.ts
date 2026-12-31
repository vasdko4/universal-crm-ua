// Background issuing and automatic retry of Checkbox receipts.
//
// orders.fiscal_retry_at drives it: it is set when a receipt is queued and
// after every transient failure, and cleared once the receipt is done, was
// rejected by Checkbox for good, or ran out of attempts. Orders from before
// this column existed have NULL there and are never fiscalized on their own.
import { after } from 'next/server'
import { pool } from '@/lib/db'
import { fiscalizeOrder, isCheckboxConfigured } from '@/lib/checkbox'
import { getStoreSettingsInternal } from '@/lib/store-settings'
import { reportError } from '@/lib/server-errors'

/** Minutes until the next try, by number of attempts already made. */
const BACKOFF_MINUTES = [5, 15, 30, 60, 180, 360, 720]
/** One receipt may take ~25s, so stop starting new ones well before maxDuration. */
const RETRY_BUDGET_MS = 25_000

/** Issue the receipt and schedule (or cancel) the next attempt. Never throws. */
export async function runFiscalReceipt(orderId: number): Promise<void> {
  try {
    const result = await fiscalizeOrder(orderId)
    if (result.status === 'done' || result.status === 'skipped' || result.final) {
      await pool.query('UPDATE orders SET fiscal_retry_at = NULL WHERE id = $1', [orderId])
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

/** Retry due receipts. Called by the expire-pending cron. */
export async function retryDueFiscalReceipts(now = Date.now): Promise<{ receiptsRetried: number }> {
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
  return { receiptsRetried }
}
