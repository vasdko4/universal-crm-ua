import { readShownDesign } from '@/lib/design/store'
import { preorderTerm } from '@/lib/shop/preorder'

type Queryable = { query: (sql: string, params: unknown[]) => Promise<unknown> }

/** The term for products without their own one: Конструктор → Товар зсередини. */
export async function shopPreorderDays(): Promise<number | null> {
  const design = await readShownDesign().catch(() => null)
  return design && !design.config.off ? preorderTerm(design.config.shop.pdPreorderDays) : null
}

/**
 * Remembers in the order which lines are made to order and for how long (0 = no
 * term was promised). Runs before the stock is written off: afterwards a line
 * that took the last piece would look like a preorder.
 */
export async function markPreorderLines(client: Queryable, orderId: number, shopDays: number | null): Promise<void> {
  await client.query(
    `UPDATE order_items i
        SET preorder_days = COALESCE(p.preorder_days, $2::int, 0)
       FROM products p
      WHERE i.order_id = $1 AND p.id = i.product_id AND p.availability_mode = 'preorder'
        AND i.quantity > COALESCE(
          (SELECT CASE WHEN v.is_in_stock THEN v.quantity ELSE 0 END
             FROM product_variants v
            WHERE v.id = i.variant_id AND v.product_id = p.id AND p.variants_enabled),
          CASE WHEN p.is_in_stock THEN p.quantity ELSE 0 END, 0)`,
    [orderId, shopDays],
  )
}
