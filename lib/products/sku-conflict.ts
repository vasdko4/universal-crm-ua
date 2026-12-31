import { pool } from '@/lib/db'

const KEYS = `
  SELECT p.id AS product_id, lower(btrim(p.sku)) AS key FROM products p
   WHERE p.deleted_at IS NULL AND btrim(p.sku) <> ''
  UNION ALL
  SELECT v.product_id, lower(btrim(v.sku)) FROM product_variants v
    JOIN products p ON p.id = v.product_id
   WHERE p.deleted_at IS NULL AND btrim(v.sku) <> ''`

/** Products (or their variants) whose SKU also belongs to another product. */
export const DUPLICATE_SKU_PRODUCT_IDS = `
  SELECT product_id FROM (${KEYS}) a
   WHERE key IN (SELECT key FROM (${KEYS}) b GROUP BY key HAVING count(DISTINCT product_id) > 1)`

/**
 * A SKU the form adds that another product already has. SKUs the product had
 * before stay allowed, so an old duplicate never blocks an unrelated edit.
 */
export async function findSkuConflict(
  skus: (string | null | undefined)[],
  productId?: number,
): Promise<{ sku: string; name: string } | null> {
  const wanted = new Map(skus.map((s) => [s?.trim().toLowerCase() ?? '', s?.trim() ?? '']))
  wanted.delete('')
  if (wanted.size === 0) return null
  const { rows } = await pool.query<{ key: string; name: string | null }>(
    `WITH k AS (${KEYS})
     SELECT k.key, COALESCE(NULLIF(p.name_uk, ''), p.name_ru) AS name
       FROM k JOIN products p ON p.id = k.product_id
      WHERE k.key = ANY($1::text[]) AND k.product_id <> $2
        AND NOT EXISTS (SELECT 1 FROM k own WHERE own.product_id = $2 AND own.key = k.key)
      ORDER BY p.id LIMIT 1`,
    [[...wanted.keys()], productId ?? 0],
  )
  return rows[0] ? { sku: wanted.get(rows[0].key) ?? rows[0].key, name: rows[0].name ?? '' } : null
}
