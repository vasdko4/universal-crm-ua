import { pool } from '@/lib/db'
import { reportError } from '@/lib/server-errors'

/** An order nobody paid for online: the gateway closed its invoice and the shop cancelled it. */
export const LEFT_UNPAID = `(x.status = 'cancelled' AND x.payment_status = 'unpaid' AND EXISTS (
  SELECT 1 FROM payments p WHERE p.order_reference = x.order_number AND p.status IN ('expired', 'failed')))`

/** The order `x` was made by the person who left the cart `c`. */
export const SAME_CART_OWNER = `(lower(x.customer_email) = lower(c.customer_email) OR NULLIF(x.customer_phone, '') = c.customer_phone)`

/**
 * A cart is saved while the form is being filled in, so an ordinary order has
 * one too. Only a cart that had really been left behind is "recovered"; the
 * others just leave the list.
 */
export async function closeLeftCart(token: string | undefined, orderNumber: string): Promise<void> {
  if (!token) return
  await pool
    .query(
      `UPDATE abandoned_carts
          SET status = CASE WHEN status = 'reminded' OR created_at < NOW() - INTERVAL '30 minutes'
                            THEN 'recovered' ELSE 'dismissed' END,
              recovered_order_number = $1, updated_at = NOW()
        WHERE token = $2 AND status IN ('open', 'reminded')`,
      [orderNumber, token],
    )
    .catch(() => {})
}

/**
 * Placing an order closes the cart. When it was to be paid online and never
 * was, the goods are still left behind: the cart goes back to the list and may
 * get its letter, unless the same person has bought with another order.
 */
export async function reopenCartOfUnpaidOrder(orderNumber: string): Promise<void> {
  try {
    await pool.query(
      `UPDATE abandoned_carts c
          SET status = CASE WHEN c.reminded_at IS NULL THEN 'open' ELSE 'reminded' END, recovered_order_number = NULL
        WHERE c.recovered_order_number = $1 AND c.status IN ('recovered', 'dismissed')
          AND NOT EXISTS (SELECT 1 FROM orders x
                           WHERE x.order_number <> $1 AND x.created_at >= c.created_at AND ${SAME_CART_OWNER} AND NOT ${LEFT_UNPAID})`,
      [orderNumber],
    )
  } catch (e) {
    await reportError('cart.reopen', e)
  }
}
