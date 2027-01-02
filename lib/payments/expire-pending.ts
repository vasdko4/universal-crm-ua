import { db, pool } from '@/lib/db'
import { decryptConfigSecrets, GATEWAY_CONFIG_SECRET_KEYS } from '@/lib/secrets'
import { paymentGateways, payments } from '@/lib/db/schema'
import { eq } from 'drizzle-orm'
import { liqpayCheckStatus, monobankCheckStatus, wayforpayCheckStatus } from '@/lib/payments/clients'
import { reopenCartOfUnpaidOrder } from '@/lib/orders/left-cart'
import { settlePayment } from '@/lib/payments/settle'
import { releasePromotionUsageForOrder } from '@/lib/shop/promo-usage'
import { reportError } from '@/lib/server-errors'

const DEFAULT_MAX_AGE_MINUTES = 45
const DEFAULT_LIMIT = 25
/** The gateway cannot say anything about the invoice (deleted, keys removed, never opened). */
const UNANSWERED_DAYS = 3
/** The gateway keeps answering "not finished". */
const UNFINISHED_DAYS = 7

/**
 * Re-probes gateways for stale `pending_payment` orders, then cancels anything
 * still unpaid (FIX-07). Paid / refunded answers go through settlePayment.
 * A failed probe does not cancel — the shopper may have paid while the API was down —
 * until the order is days old; a payment arriving after that alerts the staff.
 *
 * Orders left as they are move to the back of the queue (postpone), so a batch
 * of unanswerable ones cannot keep newer orders from ever being checked.
 */
export async function expirePendingPayments(opts?: {
  maxAgeMinutes?: number
  limit?: number
  /** Only this order, whatever its age: the shopper replaced it with another one. */
  orderNumber?: string
}): Promise<{ probed: number; settled: number; cancelled: number }> {
  const maxAgeMinutes = opts?.maxAgeMinutes ?? DEFAULT_MAX_AGE_MINUTES
  const limit = opts?.limit ?? DEFAULT_LIMIT

  const { rows } = await pool.query<{
    id: number
    order_number: string
    gateway_code: string | null
    invoice_id: string | null
    age_days: number
  }>(
    `SELECT o.id, o.order_number, p.gateway_code, p.invoice_id,
            EXTRACT(EPOCH FROM NOW() - o.created_at)::float / 86400 AS age_days
       FROM orders o
       LEFT JOIN payments p ON p.order_reference = o.order_number
      WHERE o.status = 'pending_payment' AND o.payment_status = 'unpaid'
        AND CASE WHEN $3::text IS NULL THEN o.created_at < NOW() - ($1::text || ' minutes')::interval
                 ELSE o.order_number = $3 END
      ORDER BY COALESCE(p.updated_at, o.created_at) ASC, o.id ASC
      LIMIT $2`,
    [String(maxAgeMinutes), limit, opts?.orderNumber ?? null],
  )

  let settled = 0
  let cancelled = 0

  for (const row of rows) {
    try {
      let canCancel = !row.gateway_code || row.age_days > UNANSWERED_DAYS
      if (row.gateway_code === 'wayforpay' || row.gateway_code === 'liqpay' || (row.gateway_code === 'monobank' && row.invoice_id)) {
        const [gateway] = await db
          .select()
          .from(paymentGateways)
          .where(eq(paymentGateways.code, row.gateway_code))
          .limit(1)
        // Gateway credentials are stored encrypted at rest (lib/secrets.ts).
        const cfg = decryptConfigSecrets(
          (gateway?.config ?? {}) as Record<string, string>,
          GATEWAY_CONFIG_SECRET_KEYS,
        )
        const result =
          row.gateway_code === 'wayforpay'
            ? await wayforpayCheckStatus(cfg, row.order_number)
            : row.gateway_code === 'liqpay'
              ? await liqpayCheckStatus(cfg, row.order_number)
              : await monobankCheckStatus(cfg, row.invoice_id as string)
        if (!result.ok || !result.status) {
          await postpone(row.order_number)
          if (!canCancel) continue
        } else if (result.status === 'paid' || result.status === 'refunded') {
          await settlePayment(row.order_number, result.status, {
            eventType: 'expire-cron',
            amount: result.amount,
            currency: result.currency,
            refundedAmount: result.refundedAmount,
            message: result.message,
            raw: result.raw,
          })
          settled += 1
          canCancel = false
        } else if (result.status === 'failed' || result.status === 'expired') {
          await settlePayment(row.order_number, result.status, {
            eventType: 'expire-cron',
            amount: result.amount,
            message: result.message,
            raw: result.raw,
          })
          settled += 1
          canCancel = true
        } else {
          // pending / hold / InProcessing — invoice is still payable.
          canCancel = Boolean(opts?.orderNumber) || row.age_days > UNFINISHED_DAYS
        }
      }

      if (!canCancel) {
        await postpone(row.order_number)
        continue
      }

      const claim = await pool.query(
        `UPDATE orders
            SET status = 'cancelled',
                updated_at = NOW()
          WHERE id = $1 AND status = 'pending_payment' AND payment_status = 'unpaid'
          RETURNING id`,
        [row.id],
      )
      if (claim.rowCount) {
        cancelled += 1
        // Free a promo slot held by this order (3.4.109): the route-level
        // sweeper is only a backstop; releasing here frees the slot at
        // cancel time. Best-effort — a release failure must never break
        // the loop (the sweeper + lazy reap still clean up).
        await releasePromotionUsageForOrder(row.order_number).catch(() => {})
        await pool.query(
          `INSERT INTO order_history (order_id, type, message, actor)
           VALUES ($1, 'status', 'Неоплаченный заказ автоматически отменён', 'System')`,
          [row.id],
        )
        if (row.gateway_code) {
          await db
            .update(payments)
            .set({ status: 'expired', updatedAt: new Date() })
            .where(eq(payments.orderReference, row.order_number))
            .catch(() => {})
        }
        await reopenCartOfUnpaidOrder(row.order_number)
      }
    } catch (e) {
      // One stuck order (e.g. a finalize failure on a paid invoice, A1)
      // must not abort the whole daily run — log it and move on to the
      // next order. The run-level failure alert stays in the cron route.
      await reportError('cron.expire-pending-order', e, {
        context: { reason: `expire-pending failed for ${row.order_number}` },
      })
      await postpone(row.order_number).catch(() => {})
    }
  }

  return { probed: rows.length, settled, cancelled }
}

async function postpone(orderReference: string): Promise<void> {
  await pool.query(`UPDATE payments SET updated_at = NOW() WHERE order_reference = $1`, [orderReference])
}
