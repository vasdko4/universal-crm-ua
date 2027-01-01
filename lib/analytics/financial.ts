/**
 * Shared "real sale" predicate + net-amount expressions for every financial
 * report in app/actions/analytics.ts (audit P1, 3.4.96: refunded money
 * stayed in revenue, profit and sales).
 *
 * Refund state lives on orders.payment_status — orders.status has NO
 * 'refunded' value (see ORDER_STATUSES in lib/order-status.ts) — so a
 * report that filters only on status counts a fully-refunded order at full
 * value. Every money or order-count query must use financialOrdersWhere()
 * instead of the bare status exclusion, and must sum netOrderTotal()
 * instead of the raw order total, so partially-refunded orders count at
 * net value.
 *
 * The payments join is 1:1 — payments.order_reference is UNIQUE and equals
 * orders.order_number (see the checkout insert in app/actions/shop.ts and
 * the same join in lib/payments/expire-pending.ts) — so the LEFT JOIN
 * never fans rows out: COUNT(*) stays exact and SUM(p.refunded_amount)
 * counts each order's refund exactly once.
 *
 * Item-level sales (units, revenue per product or category) use the predicate
 * but are not netted: per-line refund amounts are not tracked anywhere. Only
 * profit spreads a partial refund over the lines by price (itemRefund). The
 * order-level figures are the authoritative money numbers.
 */

/**
 * SQL predicate: the shop has the money. Cash on delivery is collected by the
 * carrier, so nobody marks it "paid": a completed order means it was.
 */
export const ORDER_MONEY_RECEIVED = `(payment_status IN ('paid', 'partially_refunded') OR (payment_method = 'cod' AND status = 'done' AND payment_status = 'unpaid'))`

/** The same for an aliased orders table. */
export function moneyReceivedWhere(orderAlias: string): string {
  return ORDER_MONEY_RECEIVED.replace(/\b(payment_status|payment_method|status)\b(?= )/g, `${orderAlias}.$1`)
}

export function financialOrdersWhere(orderAlias: string): string {
  return `${orderAlias}.status NOT IN ('cancelled', 'pending_payment') AND ${orderAlias}.payment_status <> 'refunded'`
}

/** The LEFT JOIN that makes netOrderTotal() available. */
export function financialPaymentsJoin(orderAlias: string, paymentAlias: string): string {
  return `LEFT JOIN payments ${paymentAlias} ON ${paymentAlias}.order_reference = ${orderAlias}.order_number`
}

/**
 * Net order amount: total minus whatever was already refunded (0 when the
 * order has no payment row, e.g. cash on delivery). Fully-refunded orders
 * are excluded by financialOrdersWhere(); partially-refunded ones count
 * at net value through this expression.
 */
export function netOrderTotal(orderAlias: string, paymentAlias: string): string {
  return `(${orderAlias}.total - COALESCE(${paymentAlias}.refunded_amount, 0))`
}

/**
 * Part of the order's refund that falls on one line, by its price. Without it a
 * refund was taken from the profit even when the line's own profit is unknown
 * (no purchase price) and was never counted.
 */
export function itemRefund(itemAlias: string, orderAlias: string, paymentAlias: string): string {
  return `(COALESCE(${paymentAlias}.refunded_amount, 0) * CASE WHEN ${orderAlias}.items_total > 0 THEN ${itemAlias}.total / ${orderAlias}.items_total ELSE 0 END)`
}

/**
 * Line amount after the order's discount (promo code, automatic promotion),
 * spread over the lines by their price. Line totals are stored before the
 * discount, so a profit counted from them was higher than the money received.
 */
export function netItemTotal(itemAlias: string, orderAlias: string): string {
  return `(${itemAlias}.total * (1 - CASE WHEN ${orderAlias}.items_total > 0 THEN LEAST(COALESCE(${orderAlias}.discount_total, 0) / ${orderAlias}.items_total, 1) ELSE 0 END))`
}
