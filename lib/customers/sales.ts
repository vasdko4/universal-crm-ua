import { pool } from '@/lib/db'
import { financialOrdersWhere } from '@/lib/analytics/financial'

export type CustomerSales = {
  /** Linked orders that are real sales, net of refunds. */
  count: number
  total: number
  /** Linked orders counted at creation but cancelled or refunded since, plus partial refunds. */
  voidedCount: number
  voidedTotal: number
}

/** Sales of the given customers, from their linked orders. Customers without any are absent. */
export async function getCustomerSales(ids: number[]): Promise<Map<number, CustomerSales>> {
  if (ids.length === 0) return new Map()
  const { rows } = await pool.query(
    `WITH linked AS (
       SELECT o.customer_id,
              o.total,
              (${financialOrdersWhere('o')}) AS sale,
              COALESCE((SELECT SUM(p.refunded_amount) FROM payments p WHERE p.order_reference = o.order_number), 0) AS refunded,
              -- An online order that was never paid was never counted.
              NOT (o.status = 'pending_payment'
                   OR (o.status = 'cancelled' AND o.payment_method IS NOT DISTINCT FROM 'online' AND o.payment_status = 'unpaid')) AS counted
         FROM orders o
        WHERE o.customer_id = ANY($1)
     )
     SELECT customer_id,
            COUNT(*) FILTER (WHERE sale)::int AS count,
            COALESCE(SUM(total - refunded) FILTER (WHERE sale), 0)::float AS total,
            COUNT(*) FILTER (WHERE NOT sale AND counted)::int AS voided_count,
            COALESCE(SUM(CASE WHEN sale THEN refunded WHEN counted THEN total ELSE 0 END), 0)::float AS voided_total
       FROM linked
      GROUP BY customer_id`,
    [ids],
  )
  return new Map(
    rows.map((r) => [
      Number(r.customer_id),
      { count: r.count, total: r.total, voidedCount: r.voided_count, voidedTotal: r.voided_total },
    ]),
  )
}
