import { sql, type SQL } from 'drizzle-orm'
import { products } from '@/lib/db/schema'

/**
 * The product has a variant whose SKU matches the ILIKE pattern (escaped with
 * escapeLikeWildcards). Staff type the SKU from the label, and that is the
 * variant's, not the product's. For queries that select from `products`.
 */
export function variantSkuMatches(pattern: string): SQL {
  return sql`EXISTS (SELECT 1 FROM product_variants pv
    WHERE pv.product_id = ${products.id} AND pv.sku ILIKE ${pattern} ESCAPE '\\')`
}
