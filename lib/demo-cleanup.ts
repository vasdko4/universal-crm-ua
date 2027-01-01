import 'server-only'
import { existsSync } from 'node:fs'
import { unlink } from 'node:fs/promises'
import { join } from 'node:path'
import type { PoolClient } from 'pg'
import { pool, withDbClient } from '@/lib/db'
import { markFileDeleted } from '@/lib/deleted-files'
import {
  DEMO_CATEGORIES,
  DEMO_IMAGES,
  DEMO_PRODUCTS,
  SEED_CATEGORIES,
  SEED_ORDER_NUMBERS,
  SEED_PRODUCTS,
} from '@/lib/demo-catalog'

/**
 * Demo goods and their pictures leave a working shop on their own (cron job
 * `demo-cleanup`). "Demo" means a row exactly as the wizard or the demo button
 * created it: a renamed or repriced one belongs to the owner and stays.
 */
const ROWS = [...DEMO_PRODUCTS, ...SEED_PRODUCTS]
const DEMO_ARGS = [ROWS.map((p) => p.sku), ROWS.map((p) => p.nameUk), ROWS.map((p) => p.price)]
const DEMO_ROWS = `unnest($1::text[], $2::text[], $3::numeric[]) AS d(sku, name, price)`
const IS_DEMO = `EXISTS (SELECT 1 FROM ${DEMO_ROWS} WHERE d.sku = p.sku AND d.name = p.name_uk AND d.price = p.price)`

export async function countDemoRows(): Promise<number> {
  const { rows } = await pool.query(`SELECT COUNT(*)::int AS n FROM products p WHERE ${IS_DEMO}`, DEMO_ARGS)
  return Number(rows[0]?.n ?? 0)
}

/** The shop sells something of its own. An edited demo product does not count. */
async function hasOwnProducts(client: PoolClient): Promise<boolean> {
  const { rows } = await client.query(
    `SELECT EXISTS (SELECT 1 FROM products
       WHERE deleted_at IS NULL AND is_visible IS NOT FALSE
         AND (sku IS NULL OR sku <> ALL($1::text[]))) AS own`,
    [DEMO_ARGS[0]],
  )
  return Boolean(rows[0]?.own)
}

/**
 * Deletes demo products with everything attached, then demo categories left empty.
 * `unusedOnly`: nothing happens until the shop has products of its own, and a
 * demo product that a real customer ordered is kept.
 */
export async function deleteDemoRows({ unusedOnly }: { unusedOnly: boolean }): Promise<number[]> {
  return withDbClient(async (client) => {
    if (unusedOnly && !(await hasOwnProducts(client))) return []
    const { rows } = await client.query<{ id: number }>(
      `SELECT p.id FROM products p WHERE ${IS_DEMO}
         AND ($4::text[] IS NULL OR NOT EXISTS (
           SELECT 1 FROM order_items oi JOIN orders o ON o.id = oi.order_id
           WHERE oi.product_id = p.id AND o.order_number <> ALL($4::text[])))
       FOR UPDATE`,
      [...DEMO_ARGS, unusedOnly ? SEED_ORDER_NUMBERS : null],
    )
    const ids = rows.map((r) => r.id)
    if (ids.length > 0) {
      for (const table of [
        'product_category', 'product_group_items', 'product_characteristics', 'product_variants',
        'product_images', 'product_reviews', 'product_questions',
      ]) {
        await client.query(`DELETE FROM ${table} WHERE product_id = ANY($1::int[])`, [ids])
      }
      await client.query(`DELETE FROM products WHERE id = ANY($1::int[])`, [ids])
      // The sample orders keep their lines but not the pictures.
      await client.query(
        `UPDATE order_items SET image = NULL
         WHERE product_id = ANY($1::int[]) AND image = ANY($2::text[])
           AND order_id IN (SELECT id FROM orders WHERE order_number = ANY($3::text[]))`,
        [ids, DEMO_IMAGES, SEED_ORDER_NUMBERS],
      )
    }
    const categories = [...DEMO_CATEGORIES, ...SEED_CATEGORIES]
    await client.query(
      `DELETE FROM categories c
       USING unnest($1::text[], $2::text[]) AS d(slug, name)
       WHERE c.slug = d.slug AND c.name_uk = d.name
         AND NOT EXISTS (SELECT 1 FROM product_category pc WHERE pc.category_id = c.id)
         AND NOT EXISTS (SELECT 1 FROM categories child WHERE child.parent_id = c.id)`,
      [categories.map((c) => c.slug), categories.map((c) => c.nameUk)],
    )
    return ids
  })
}

/** Logs, counters and carts: big, and a picture mentioned there is not on the site. */
const NOT_CONTENT = [
  'abandoned_carts', 'chat_messages', 'chat_operators', 'chat_telegram_messages', 'chat_threads', 'account', 'admin_logs', 'analytics_events', 'cron_jobs', 'error_logs', 'geo_cache', 'import_tasks',
  'ip_bans', 'locale_by_ip', 'mail_optouts', 'notification_outbox', 'payment_events', 'rate_limits', 'schema_migrations', 'session',
  'stock_alerts', 'stock_movements', 'ttn_attempts', 'verification',
]

/** Demo pictures that some product, category, article, order or setting still shows. */
export async function usedDemoImages(): Promise<Set<string>> {
  const { rows: tables } = await pool.query<{ name: string }>(
    `SELECT quote_ident(table_name) AS name FROM information_schema.tables
     WHERE table_schema = 'public' AND table_type = 'BASE TABLE' AND table_name <> ALL($1::text[])`,
    [NOT_CONTENT],
  )
  const used = new Set<string>()
  for (const { name } of tables) {
    const { rows } = await pool.query<{ path: string }>(
      `SELECT DISTINCT m[1] AS path FROM public.${name} t,
         regexp_matches(t::text, '(/(?:products|images)/[A-Za-z0-9_/-]+[.]png)', 'g') AS m`,
    )
    for (const { path } of rows) used.add(path)
  }
  return used
}

/** Only the server's own copy is cleaned, never a developer's git checkout. */
function ownsPublicFiles(root: string): boolean {
  return process.env.NODE_ENV === 'production' && !process.env.VERCEL && !existsSync(join(root, '.git'))
}

/** Deletes demo pictures nothing refers to. Returns how many are gone. */
export async function deleteUnusedDemoImages(root = process.cwd()): Promise<number> {
  if (!ownsPublicFiles(root)) return 0
  const file = (path: string) => join(/* turbopackIgnore: true */ root, 'public', path)
  const present = DEMO_IMAGES.filter((path) => existsSync(file(path)))
  if (present.length === 0) return 0
  // The wizard has not run yet: the owner may still choose the demo version.
  const { rows } = await pool.query(`SELECT EXISTS (SELECT 1 FROM "user") AS ready`)
  if (!rows[0]?.ready) return 0
  const used = await usedDemoImages()
  let removed = 0
  for (const path of present) {
    if (used.has(path)) continue
    try {
      await unlink(file(path))
      markFileDeleted(path)
      removed += 1
    } catch (e) {
      // A read-only image: the files stay, the shop is not affected.
      console.warn('[demo-cleanup] cannot delete', path, (e as Error).message)
      break
    }
  }
  return removed
}

let filesChecked = false

/**
 * The files are looked at once per start (an update brings them back) and again
 * whenever demo products were removed: the check reads every content table.
 */
export async function runDemoCleanup(): Promise<{ products: number[]; images: number }> {
  const products = await deleteDemoRows({ unusedOnly: true })
  if (filesChecked && products.length === 0) return { products, images: 0 }
  const images = await deleteUnusedDemoImages()
  filesChecked = true
  return { products, images }
}
