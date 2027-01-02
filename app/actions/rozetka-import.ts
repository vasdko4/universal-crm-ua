'use server'

import { revalidatePath } from 'next/cache'
import { and, desc, eq, isNull } from 'drizzle-orm'
import { db, dbForClient, pool, withDbClient } from '@/lib/db'
import {
  categories,
  importTasks,
  productCategory,
  productCharacteristics,
  products,
} from '@/lib/db/schema'
import { assertPermission, assertWritePermission } from '@/lib/session'
import { isRateLimited } from '@/lib/api/rate-limit'
import { generateUniqueSlug, withSlugRetry } from '@/lib/product-slug'
import { ensureUniqueSlug } from '@/lib/unique-slug'
import { trimFeedTitle } from '@/lib/shop/feed-title'
import { categoryNamesMatch, findAliasedCategory } from '@/lib/shop/category-aliases'
import { tryAdvisoryLock } from '@/lib/db/advisory-lock'
import { downloadImagesLocally } from '@/lib/prom-import/download-images'
import {
  PROM_IMPORT_CATEGORY_LOCK_NS,
  categoryLockKey,
} from '@/lib/prom-import/category-lock'
import {
  fetchListingPage,
  fetchRozetkaProductDetailed,
  fetchSellerProductIdsViaApi,
  isRozetkaSellerGoodsUrl,
  listingPageUrls,
  resolveRozetkaSellerId,
  rozetkaSku,
  sanitizeRozetkaUrl,
  sellerIdFromUrl,
  slugify,
  type RozetkaListItem,
} from '@/lib/rozetka-import/scraper'

// Same safety caps as the Prom.ua importer: one job pulls at most N
// products, each poll tick scrapes a small batch.
const MAX_PRODUCTS_PER_JOB = 500
const MAX_LISTING_PAGES = 25
const BATCH_SIZE = 4

// Advisory-lock namespace: one worker per import task (distinct from Prom).
const ROZETKA_IMPORT_TASK_LOCK_NS = 20270101

type RozetkaImportState = {
  shopUrl: string
  pending: RozetkaListItem[]
  capped: boolean
  skipExisting?: boolean
  processing?: RozetkaListItem[]
}

const existingColumns = {
  id: products.id,
  slug: products.slug,
  feedTitleUk: products.feedTitleUk,
  feedTitleRu: products.feedTitleRu,
  nameRu: products.nameRu,
  descriptionUk: products.descriptionUk,
  descriptionRu: products.descriptionRu,
  metaDescriptionUk: products.metaDescriptionUk,
  image: products.image,
  images: products.images,
  quantity: products.quantity,
}

/** Starts a Rozetka seller import: discovers product links, returns a task id to poll. */
export async function startRozetkaImport(shopUrl: string, skipExisting = false) {
  const me = await assertWritePermission('import')
  if (await isRateLimited('rozetka-import-start', me.id, 5, 3_600_000)) {
    return { success: false as const, error: 'Забагато спроб. Спробуйте через годину.' }
  }
  const trimmed = shopUrl.trim()
  if (!isRozetkaSellerGoodsUrl(trimmed)) {
    return {
      success: false as const,
      error: 'Ссылка должна вести на страницу товаров продавца Rozetka вида rozetka.com.ua/ua/seller/<продавец>/goods/',
    }
  }
  const base = sanitizeRozetkaUrl(trimmed)!
  const seen = new Map<number, RozetkaListItem>()

  // Primary path: public JSON API by numeric seller_id (the storefront
  // HTML is Cloudflare-challenged from datacenter IPs). The id comes from
  // an explicit ?seller_id= on the URL, or is resolved from one listing
  // product when the HTML listing happens to be reachable.
  let sellerId = sellerIdFromUrl(trimmed)
  if (sellerId) {
    for (const item of await fetchSellerProductIdsViaApi(sellerId, MAX_PRODUCTS_PER_JOB)) {
      seen.set(item.id, item)
    }
  }

  if (seen.size === 0) {
    const first = await fetchListingPage(base)
    if (first && first.items.length > 0) {
      for (const item of first.items) seen.set(item.id, item)
      // Pagination format differs between Rozetka sections; walk pages
      // while they keep yielding new products, trying page=N/ then ?page=N.
      for (let page = 2; page <= MAX_LISTING_PAGES && seen.size < MAX_PRODUCTS_PER_JOB; page++) {
        await new Promise((r) => setTimeout(r, 400))
        let added = 0
        for (const url of listingPageUrls(first.finalUrl, page)) {
          const next = await fetchListingPage(url)
          if (!next) continue
          for (const item of next.items) {
            if (!seen.has(item.id)) {
              seen.set(item.id, item)
              added++
            }
          }
          if (added > 0) break
        }
        if (added === 0) break
      }
      // Top up from the JSON API once the seller id is known: dictionary
      // enumeration can find goods the HTML pagination missed.
      sellerId = sellerId ?? (await resolveRozetkaSellerId(first.items[0].id).catch(() => null))
      if (sellerId) {
        for (const item of await fetchSellerProductIdsViaApi(sellerId, MAX_PRODUCTS_PER_JOB)) {
          if (!seen.has(item.id)) seen.set(item.id, item)
        }
      }
    }
  }

  if (seen.size === 0) {
    return {
      success: false as const,
      error: 'Не удалось загрузить товары по этой ссылке. Rozetka могла заблокировать запрос (антибот) — добавьте к ссылке ?seller_id=<числовой id продавца> и попробуйте снова',
    }
  }

  const capped = seen.size >= MAX_PRODUCTS_PER_JOB
  const pending = Array.from(seen.values()).slice(0, MAX_PRODUCTS_PER_JOB)
  const state: RozetkaImportState = { shopUrl: trimmed, pending, capped, skipExisting }
  const [task] = await db
    .insert(importTasks)
    .values({
      fileName: trimmed,
      sourceType: 'rozetka',
      sourceUrl: trimmed,
      status: 'processing',
      totalItems: pending.length,
      startedAt: new Date(),
      state,
    })
    .returning({ id: importTasks.id })

  return { success: true as const, taskId: task.id, total: pending.length, capped, shopTotal: seen.size }
}

/** Finds or creates one category level, serialized like the Prom importer. */
async function ensureCategoryLevel(
  parentId: number | null,
  nameUk: string,
  nameRu: string,
  levelIndex: number,
): Promise<number> {
  const lockClient = await pool.connect()
  try {
    await lockClient.query('SELECT pg_advisory_lock($1, hashtext($2))', [
      PROM_IMPORT_CATEGORY_LOCK_NS,
      categoryLockKey(parentId, nameUk),
    ])
    try {
      const siblings = await db
        .select({ id: categories.id, nameUk: categories.nameUk, nameRu: categories.nameRu })
        .from(categories)
        .where(parentId === null ? isNull(categories.parentId) : eq(categories.parentId, parentId))
      const aliased = findAliasedCategory(siblings, nameUk)
      if (aliased) return aliased.id
      const exact = siblings.find((s) => categoryNamesMatch(s.nameUk, nameUk))
      if (exact) return exact.id
      const bySlug = async (slug: string) =>
        (await db.select({ id: categories.id }).from(categories).where(eq(categories.slug, slug)).limit(1))[0]
      const base = slugify(nameUk) || `cat-${Date.now()}-${levelIndex}`
      const freeSlug = await ensureUniqueSlug(base, base, async (slug) => (await bySlug(slug))?.id ?? null)
      const { result } = await withSlugRetry(freeSlug, (slug) =>
        db
          .insert(categories)
          .values({ nameUk, nameRu, slug, parentId, isVisible: true })
          .returning({ id: categories.id }),
      )
      return result[0].id
    } finally {
      await lockClient
        .query('SELECT pg_advisory_unlock($1, hashtext($2))', [
          PROM_IMPORT_CATEGORY_LOCK_NS,
          categoryLockKey(parentId, nameUk),
        ])
        .catch(() => {})
    }
  } finally {
    lockClient.release()
  }
}

async function ensureCategoryPath(namesUk: string[], namesRu: string[]): Promise<number | null> {
  let parentId: number | null = null
  let leafId: number | null = null
  for (let i = 0; i < namesUk.length; i++) {
    const nameUk = namesUk[i]?.trim()
    if (!nameUk) continue
    leafId = await ensureCategoryLevel(parentId, nameUk, namesRu[i]?.trim() || nameUk, i)
    parentId = leafId
  }
  return leafId
}

/** Processes the next small batch. Call repeatedly until `done: true`. */
export async function continueRozetkaImport(taskId: number) {
  await assertWritePermission('import')
  if (!Number.isInteger(taskId) || taskId < 1) {
    return { success: false as const, error: 'Задача импорта не найдена' }
  }
  const lock = await tryAdvisoryLock(ROZETKA_IMPORT_TASK_LOCK_NS, String(taskId))
  if (!lock) {
    await new Promise((r) => setTimeout(r, 1500))
    const [task] = await db.select().from(importTasks).where(eq(importTasks.id, taskId)).limit(1)
    if (!task) return { success: false as const, error: 'Задача импорта не найдена' }
    return {
      success: true as const,
      done: task.status !== 'processing',
      processed: task.processedItems ?? 0,
      total: task.totalItems ?? 0,
    }
  }
  try {
    return await runImportBatch(taskId)
  } finally {
    await lock.release()
  }
}

async function runImportBatch(taskId: number) {
  // Atomic claim with crash recovery, same shape as the Prom importer:
  // the claimed batch stays in state.processing until counters are written.
  const client = await pool.connect()
  let batch: RozetkaListItem[] = []
  let state: RozetkaImportState
  let totalItems = 0
  try {
    await client.query('BEGIN')
    const claimed = await client.query<{
      total_items: number | null
      state: RozetkaImportState | null
    }>(
      `SELECT total_items, state FROM import_tasks
        WHERE id = $1 AND source_type = 'rozetka' AND status = 'processing'
        FOR UPDATE SKIP LOCKED`,
      [taskId],
    )
    const row = claimed.rows[0]
    if (!row) {
      await client.query('ROLLBACK')
      const [existing] = await db.select().from(importTasks).where(eq(importTasks.id, taskId)).limit(1)
      if (!existing || existing.sourceType !== 'rozetka') {
        return { success: false as const, error: 'Задача импорта не найдена' }
      }
      return {
        success: true as const,
        done: existing.status !== 'processing',
        processed: existing.processedItems ?? 0,
        total: existing.totalItems ?? 0,
      }
    }
    if (!row.state || !Array.isArray(row.state.pending)) {
      await client.query('ROLLBACK')
      return { success: false as const, error: 'Повреждённое состояние задачи импорта' }
    }
    state = row.state
    const leftover = Array.isArray(state.processing) ? state.processing : []
    const queue = [...leftover, ...state.pending]
    batch = queue.slice(0, BATCH_SIZE)
    const rest = queue.slice(BATCH_SIZE)
    totalItems = row.total_items ?? 0
    await client.query(`UPDATE import_tasks SET state = $2, updated_at = NOW() WHERE id = $1`, [
      taskId,
      { ...state, pending: rest, processing: batch },
    ])
    await client.query('COMMIT')
  } catch (e) {
    await client.query('ROLLBACK').catch(() => {})
    throw e
  } finally {
    client.release()
  }

  let success = 0
  let failed = 0
  let skipped = 0
  const errors: string[] = []

  for (const item of batch) {
    try {
      const sku = rozetkaSku(item.id)
      const [already] = await db
        .select({ nameUk: products.nameUk, nameRu: products.nameRu })
        .from(products)
        .where(and(eq(products.sku, sku), isNull(products.deletedAt)))
        .limit(1)
      if (state.skipExisting && already) {
        skipped++
        continue
      }
      await new Promise((r) => setTimeout(r, 400))
      // Russian texts are asked for again until they come: the first time Rozetka may not have answered.
      const hasRussian = Boolean(already?.nameRu) && already.nameRu !== already.nameUk
      const detailed = await fetchRozetkaProductDetailed(item, hasRussian)
      if (!detailed.ok) {
        throw new Error(`не вдалося завантажити сторінку товару (${detailed.reason}: ${detailed.url})`)
      }
      const p = detailed.product
      if (p.price == null) throw new Error('немає ціни')

      const leafCatId = p.categoriesUk.length
        ? await ensureCategoryPath(p.categoriesUk, p.categoriesRu)
        : null

      // Dedup key: SKU RZ-<rozetka code>. Trashed rows are restored, like Prom.
      const existing = await db
        .select({ ...existingColumns })
        .from(products)
        .where(eq(products.sku, sku))
        .limit(1)
      const current = existing[0]

      const slug =
        current?.slug ??
        (await generateUniqueSlug(p.nameUk || sku, item.id, current?.id))

      const oldImages = Array.isArray(current?.images) ? (current.images as string[]) : []
      const downloaded = await downloadImagesLocally(p.images, oldImages)
      const keepPhotos =
        downloaded.length < Math.max(1, p.images.length) &&
        (oldImages.length > 0 || Boolean(current?.image))
      const localImages = keepPhotos ? oldImages : [...new Set(downloaded)]

      const ru = (fresh: string, stored: string | null | undefined) =>
        (p.hasRu ? fresh : stored || fresh) || null

      // So are the characteristics, which the sizes and filters are read from.
      const keepCharacteristics = Boolean(current) && p.attributesUk.length === 0

      const inStock = p.availability === 'in_stock'
      const preorder = p.availability === 'preorder'
      const values = {
        deletedAt: null,
        nameUk: p.nameUk.slice(0, 255) || null,
        nameRu: ru(p.nameRu.slice(0, 255), current?.nameRu),
        feedTitleUk: current?.feedTitleUk || trimFeedTitle(p.nameUk),
        feedTitleRu:
          current?.feedTitleRu && current.feedTitleRu !== current.feedTitleUk ? current.feedTitleRu : trimFeedTitle(p.nameRu),
        slug,
        // The description is its own request: when it fails, the stored text stays.
        descriptionUk: p.descriptionUk || current?.descriptionUk || null,
        descriptionRu: ru(p.descriptionRu, current?.descriptionRu),
        metaTitleUk: p.metaTitleUk ? p.metaTitleUk.slice(0, 255) : null,
        metaDescriptionUk: p.metaDescriptionUk || current?.metaDescriptionUk || null,
        sku,
        price: String(p.price),
        oldPrice: p.oldPrice != null ? String(p.oldPrice) : null,
        currency: 'UAH',
        // Rozetka exposes no exact counts: 1 is the honest quantity, and a
        // real count entered in admin survives a re-import.
        quantity: inStock ? Math.max(1, current?.quantity ?? 0) : 0,
        stockStatus: inStock ? 'В наявності' : preorder ? 'Передзамовлення' : 'Немає в наявності',
        isInStock: inStock,
        availabilityMode: preorder ? 'preorder' : 'default',
        image: keepPhotos ? (current?.image ?? localImages[0]) : localImages[0] || null,
        images: localImages,
      }

      let productId: number
      if (current) {
        productId = current.id
        if (current.slug) {
          await db.update(products).set(values).where(eq(products.id, productId))
        } else {
          await withSlugRetry(slug, async (candidate) => {
            await withDbClient(async (c) => {
              await dbForClient(c)
                .update(products)
                .set({ ...values, slug: candidate })
                .where(eq(products.id, productId))
            })
          })
        }
        if (!keepCharacteristics) {
          await db.delete(productCharacteristics).where(eq(productCharacteristics.productId, productId))
        }
      } else {
        const { result } = await withSlugRetry(slug, async (candidate) =>
          withDbClient(async (c) => {
            const rows = await dbForClient(c)
              .insert(products)
              .values({ ...values, slug: candidate })
              .returning({ id: products.id })
            return rows[0].id
          }),
        )
        productId = result
      }

      if (leafCatId) {
        const linked = await db
          .select({ id: productCategory.id })
          .from(productCategory)
          .where(and(eq(productCategory.productId, productId), eq(productCategory.categoryId, leafCatId)))
          .limit(1)
        if (linked.length === 0) {
          await db.insert(productCategory).values({ productId, categoryId: leafCatId })
        }
      }

      const attrs = [...p.attributesUk]
      if (!keepCharacteristics && p.brand && !attrs.some((a) => /бренд|brand|виробник/i.test(a.name))) {
        attrs.unshift({ name: 'Бренд', value: p.brand })
      }
      let order = 0
      for (const attr of attrs) {
        if (!attr.name || !attr.value) continue
        await db.insert(productCharacteristics).values({
          productId,
          name: attr.name,
          value: attr.value,
          sortOrder: order++,
        })
      }

      success++
    } catch (e) {
      failed++
      const msg = e instanceof Error && !('code' in e) ? e.message.slice(0, 200) : 'помилка збереження'
      if (e instanceof Error && 'code' in e) console.error('[rozetka-import] item failed:', e)
      errors.push(`${rozetkaSku(item.id)}: ${msg}`)
    }
  }

  const removeOwnBatch = `(
    SELECT COALESCE(jsonb_agg(elem), '[]'::jsonb)
      FROM jsonb_array_elements(COALESCE(state->'processing', '[]'::jsonb)) AS elem
     WHERE CASE
       WHEN (elem->>'id') ~ '^[0-9]+$' THEN (elem->>'id')::bigint <> ALL($6::bigint[])
       ELSE true
     END
  )`
  const newLog = errors.join('\n') || null
  const updated = await pool.query<{
    status: string
    processed_items: number
    success_items: number
    failed_items: number
  }>(
    `UPDATE import_tasks
        SET processed_items = COALESCE(processed_items, 0) + $2,
            success_items = COALESCE(success_items, 0) + $3,
            failed_items = COALESCE(failed_items, 0) + $4,
            error_log = CASE
              WHEN $5::text IS NULL THEN error_log
              WHEN COALESCE(error_log, '') = '' THEN right($5::text, 10000)
              ELSE right(error_log || E'\\n' || $5::text, 10000)
            END,
            state = jsonb_set(COALESCE(state, '{}'::jsonb), '{processing}', ${removeOwnBatch}, true),
            status = CASE
              WHEN jsonb_array_length(COALESCE(state->'pending', '[]'::jsonb)) = 0
               AND jsonb_array_length(${removeOwnBatch}) = 0
                THEN 'completed' ELSE 'processing' END,
            completed_at = CASE
              WHEN jsonb_array_length(COALESCE(state->'pending', '[]'::jsonb)) = 0
               AND jsonb_array_length(${removeOwnBatch}) = 0
                THEN NOW() ELSE NULL END,
            updated_at = NOW()
      WHERE id = $1
      RETURNING status, processed_items, success_items, failed_items`,
    [taskId, batch.length, success, failed, newLog, batch.map((b) => b.id)],
  )
  const result = updated.rows[0]
  const done = result?.status === 'completed'
  if (done) {
    revalidatePath('/admin/products')
    revalidatePath('/admin/import')
    revalidatePath('/', 'layout')
  }
  return {
    success: true as const,
    done,
    processed: result?.processed_items ?? batch.length,
    total: totalItems,
    success_count: result?.success_items ?? success,
    failed_count: result?.failed_items ?? failed,
    skipped_count: skipped,
  }
}

/** Rozetka import jobs left mid-way so the UI can offer a "Продолжить" button. */
export async function getUnfinishedRozetkaImports() {
  await assertPermission('import')
  return db
    .select()
    .from(importTasks)
    .where(and(eq(importTasks.sourceType, 'rozetka'), eq(importTasks.status, 'processing')))
    .orderBy(desc(importTasks.createdAt))
    .limit(10)
}
