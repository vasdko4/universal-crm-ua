// Media library registry: every uploaded photo gets a row with alt texts,
// so photos can be found, reused across products and given SEO alt text
// instead of each product uploading its own copies.
//
// Server-side only.
import { escapeLikeWildcards } from '@/lib/api/helpers'
import { pool } from '@/lib/db'

export type MediaItem = {
  id: number
  url: string
  altUk: string
  altRu: string
  createdAt: string | null
}

/** Photos per page of the library. */
export const MEDIA_PAGE_SIZE = 200

/** Register an uploaded photo (no-op when the URL is already known). */
export async function registerMedia(url: string): Promise<void> {
  if (!url) return
  await pool
    .query('INSERT INTO media_library (url) VALUES ($1) ON CONFLICT (url) DO NOTHING', [url])
    .catch(() => {})
}

export async function listMedia(search: string, offset = 0): Promise<MediaItem[]> {
  const q = escapeLikeWildcards(search.trim())
  const { rows } = q
    ? await pool.query(
        `SELECT id, url, alt_uk, alt_ru, created_at FROM media_library
          WHERE url ILIKE $1 OR alt_uk ILIKE $1 OR alt_ru ILIKE $1
          ORDER BY id DESC LIMIT $2 OFFSET $3`,
        [`%${q}%`, MEDIA_PAGE_SIZE, offset],
      )
    : await pool.query(
        `SELECT id, url, alt_uk, alt_ru, created_at FROM media_library
          ORDER BY id DESC LIMIT $1 OFFSET $2`,
        [MEDIA_PAGE_SIZE, offset],
      )
  return rows.map((r) => ({
    id: r.id,
    url: r.url,
    altUk: r.alt_uk ?? '',
    altRu: r.alt_ru ?? '',
    createdAt: r.created_at ? new Date(r.created_at).toISOString() : null,
  }))
}

/**
 * Pull existing product/category photo URLs into the library so shops that
 * uploaded photos before the library existed see them all. Returns how
 * many new rows were added.
 */
export async function backfillMedia(): Promise<number> {
  const { rows } = await pool.query(`
    SELECT DISTINCT url FROM (
      SELECT image AS url FROM products WHERE image IS NOT NULL AND image <> ''
      UNION
      SELECT jsonb_array_elements_text(images) AS url FROM products
       WHERE images IS NOT NULL AND jsonb_typeof(images) = 'array'
      UNION
      SELECT image AS url FROM categories WHERE image IS NOT NULL AND image <> ''
    ) all_urls
    WHERE url NOT LIKE '%-thumb.webp'
  `)
  let added = 0
  for (const row of rows) {
    const res = await pool.query(
      'INSERT INTO media_library (url) VALUES ($1) ON CONFLICT (url) DO NOTHING',
      [row.url],
    )
    added += res.rowCount ?? 0
  }
  return added
}

/**
 * Whether anything in the shop still shows this photo. Rows are searched as
 * text, so galleries, article bodies and settings are covered too. Trashed
 * products count: they can be restored.
 */
export async function isMediaInUse(url: string): Promise<boolean> {
  const tables = ['products', 'product_variants', 'categories', 'articles', 'pages', 'modal_ads', 'store_settings', 'design_versions', 'design_templates', 'design_plans', 'order_items', 'product_reviews']
  const { rows } = await pool.query<{ used: boolean }>(
    `SELECT ${tables.map((t) => `EXISTS (SELECT 1 FROM ${t} x WHERE strpos(x::text, $1) > 0)`).join(' OR ')} AS used`,
    [url],
  )
  return Boolean(rows[0]?.used)
}
