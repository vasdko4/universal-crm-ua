import { pool } from '@/lib/db'

/** Why an order is on the "Needs attention" page, the most urgent first. */
export const ATTENTION_KINDS = [
  'paidCancelled',
  'wrongAmount',
  'refundStuck',
  'receiptFailed',
  'parcelReturning',
  'notStarted',
  'noTtn',
  'stuckInTransit',
  'unpaidRequisites',
  'letterFailed',
] as const

export type AttentionKind = (typeof ATTENTION_KINDS)[number]

export type AttentionOrder = {
  id: number
  orderNumber: string
  customerName: string | null
  total: number
  status: string
  createdAt: string
}

export type AttentionGroup = { kind: AttentionKind; total: number; orders: AttentionOrder[] }

const SHOWN = 30

/** Conditions over `orders o`. Constants of this file, never input. */
const WHERE: Record<AttentionKind, string> = {
  // The money is with the shop, the order is not going anywhere: refund or reopen.
  paidCancelled: `o.status = 'cancelled' AND o.payment_status = 'paid'`,
  wrongAmount: `o.payment_status = 'unpaid' AND o.created_at > NOW() - INTERVAL '90 days' AND EXISTS (
    SELECT 1 FROM payments p JOIN payment_events e ON e.payment_id = p.id
     WHERE p.order_reference = o.order_number AND e.status IN ('amount_mismatch', 'currency_mismatch'))`,
  refundStuck: `EXISTS (SELECT 1 FROM payments p WHERE p.order_reference = o.order_number
    AND p.pending_refund_amount > 0 AND COALESCE(p.pending_refund_at, p.updated_at) < NOW() - INTERVAL '1 hour')`,
  receiptFailed: `o.fiscal_status = 'error' OR EXISTS (SELECT 1 FROM fiscal_refunds f WHERE f.order_id = o.id AND f.status = 'error')`,
  parcelReturning: `o.status NOT IN ('cancelled', 'done') AND EXISTS (
    SELECT 1 FROM order_history h WHERE h.order_id = o.id AND h.type = 'delivery' AND h.message LIKE 'Посилка повертається%')`,
  notStarted: `o.status = 'new' AND o.created_at < NOW() - INTERVAL '1 day'`,
  noTtn: `o.status IN ('accepted', 'processing') AND o.delivery_method IN ('nova_poshta', 'np_courier') AND COALESCE(o.tracking_number, '') = ''
    AND o.created_at < NOW() - INTERVAL '3 days'`,
  stuckInTransit: `o.status = 'shipped' AND o.updated_at < NOW() - INTERVAL '7 days'`,
  unpaidRequisites: `o.payment_method = 'requisites' AND o.payment_status = 'unpaid' AND o.status NOT IN ('cancelled', 'done')
    AND o.created_at < NOW() - INTERVAL '3 days'`,
  letterFailed: `EXISTS (SELECT 1 FROM notification_outbox n WHERE n.order_id = o.id AND n.status = 'dead'
    AND n.last_error = 'max attempts reached' AND n.updated_at > NOW() - INTERVAL '14 days')`,
}

/** Orders the shop has to do something about, grouped by reason. Empty groups are left out. */
export async function getAttentionGroups(): Promise<AttentionGroup[]> {
  const groups = await Promise.all(
    ATTENTION_KINDS.map(async (kind): Promise<AttentionGroup> => {
      const { rows } = await pool.query(
        `SELECT o.id, o.order_number, o.customer_name, o.total, o.status, o.created_at, COUNT(*) OVER ()::int AS found
           FROM orders o WHERE ${WHERE[kind]} ORDER BY o.created_at DESC LIMIT ${SHOWN}`,
      )
      return {
        kind,
        total: rows[0]?.found ?? 0,
        orders: rows.map((r) => ({
          id: r.id,
          orderNumber: r.order_number,
          customerName: r.customer_name,
          total: Number(r.total),
          status: r.status,
          createdAt: new Date(r.created_at).toISOString(),
        })),
      }
    }),
  )
  return groups.filter((g) => g.total > 0)
}

/** Orders on the page; one order can be there for two reasons, but it is counted once. */
export async function countAttention(): Promise<number> {
  const { rows } = await pool.query(
    `SELECT COUNT(*)::int AS n FROM orders o WHERE ${Object.values(WHERE).map((w) => `(${w})`).join(' OR ')}`,
  )
  return rows[0].n
}
