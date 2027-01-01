'use server'

import { db, dbForClient, withDbClient } from '@/lib/db'
import { importTasks, products } from '@/lib/db/schema'
import { and, desc, eq, gt, isNull, or, sql } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { revalidateStorefront } from '@/lib/shop/cache'
import { assertPermission, assertWritePermission } from '@/lib/session'
import { recordStockMovement } from '@/lib/shop/stock-ledger'
import { isImportActive, parseFeedNumber } from '@/lib/import-csv'
import { generateUniqueSlug, withSlugRetry } from '@/lib/product-slug'
import { findSkuConflict } from '@/lib/products/sku-conflict'
import { INT32_MAX } from '@/lib/shop/checkout-validation'

export type ImportRow = {
  name_uk?: string
  name_ru?: string
  sku?: string
  prom_id?: string
  price?: string
  old_price?: string
  quantity?: string
  description_uk?: string
  description_ru?: string
  meta_description_uk?: string
  meta_description_ru?: string
  unit?: string
  available?: string
  shop_id?: string
}

export async function getImportTasks() {
  // Was missing the same 'import' permission check that guards runImport()
  // below, so any logged-in admin-center user — regardless of role — could
  // read the import history (file names, error logs) without the import
  // permission.
  await assertPermission('import')
  return db.select().from(importTasks).orderBy(desc(importTasks.createdAt)).limit(20)
}

export async function deleteImportTask(id: number) {
  await assertWritePermission('import')
  const [task] = await db.select().from(importTasks).where(eq(importTasks.id, id)).limit(1)
  if (!task) return { success: false, error: 'Запис не знайдено' }
  // A batch takes seconds and touches the record, so a silent one is not running:
  // the server was restarted, or the page with the Prom import was closed.
  if (isImportActive(task)) {
    return { success: false, error: 'Не можна видалити активний імпорт' }
  }
  await db.delete(importTasks).where(eq(importTasks.id, id))
  revalidatePath('/admin/import')
  return { success: true }
}

type ProductUpdate = Partial<typeof products.$inferInsert>

/**
 * Updates one product and journals the stock change. Price and stock of a
 * product with variants are the sum of its variants, so the feed's
 * product-level numbers are not written over them.
 */
async function updateImportedProduct(
  id: number,
  values: ProductUpdate,
  priceAndStock: ProductUpdate,
  /** The feed says "in stock" without a number. */
  available: boolean,
  actor: string,
) {
  await withDbClient(async (client) => {
    const tx = dbForClient(client)
    const [current] = await tx
      .select({
        quantity: products.quantity,
        // Switched on but none created yet: the product still sells by its own price and stock.
        hasVariants: sql<boolean>`"products"."variants_enabled" AND EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = "products"."id")`,
        stockStatus: products.stockStatus,
      })
      .from(products)
      .where(eq(products.id, id))
      .for('update')
    if (!current) return
    if (current.hasVariants) {
      await tx.update(products).set(values).where(eq(products.id, id))
      return
    }
    if (available && (current.quantity ?? 0) < 1) {
      priceAndStock = { ...priceAndStock, quantity: 1, stockStatus: 'В наявності', isInStock: true }
    }
    // A label typed by the admin ("Під замовлення") survives while there is
    // stock, the same as when the product is saved from its form.
    if (priceAndStock.isInStock && current.stockStatus && current.stockStatus !== 'Немає в наявності') {
      priceAndStock = { ...priceAndStock, stockStatus: current.stockStatus }
    }
    await tx.update(products).set({ ...values, ...priceAndStock }).where(eq(products.id, id))
    const after = priceAndStock.quantity
    const delta = after == null ? 0 : after - (current.quantity ?? 0)
    if (delta !== 0) {
      await recordStockMovement({ productId: id, delta, quantityAfter: after, reason: 'import', actor }, client)
    }
  })
}

/** A file goes in batches; every batch after the first continues the same history record. */
export type ImportContinuation = { taskId: number; offset: number }

/** The log of the earlier batches plus the new lines, 50 at most. */
function mergeErrorLog(previous: string | null, lines: string[]): string | null {
  const all = [...(previous ? previous.split('\n') : []), ...lines]
  return all.length > 0 ? all.slice(0, 50).join('\n') : null
}

export async function runImport(
  fileName: string,
  sourceType: 'csv' | 'xml',
  rows: ImportRow[],
  continuation?: ImportContinuation,
) {
  const me = await assertWritePermission('import')
  if (typeof fileName !== 'string' || !fileName.trim()) return { success: false, error: 'Файл не передан' }
  fileName = fileName.trim().slice(0, 255)
  if (rows.length === 0) return { success: false, error: 'Файл не содержит товаров' }
  if (rows.length > 1000) return { success: false, error: 'Максимум 1000 товаров за один импорт' }

  // Row numbers in the log are those of the file, not of the batch.
  const offset = Number.isInteger(continuation?.offset) ? Math.max(0, continuation!.offset) : 0

  // One import at a time: two parallel runs of the same file would both miss
  // the product in the lookup and insert it twice. A run older than 15 minutes
  // is a crashed one and does not block.
  const task = await withDbClient(async (client) => {
    await client.query(`SELECT pg_advisory_xact_lock(hashtext('product-import'))`)
    const tx = dbForClient(client)
    const [running] = await tx
      .select({ id: importTasks.id })
      .from(importTasks)
      .where(
        and(eq(importTasks.status, 'processing'), gt(importTasks.startedAt, sql`NOW() - INTERVAL '15 minutes'`)),
      )
      .limit(1)
    if (running) return null
    if (continuation && Number.isInteger(continuation.taskId)) {
      const [continued] = await tx
        .update(importTasks)
        .set({
          status: 'processing',
          totalItems: sql`COALESCE(${importTasks.totalItems}, 0) + ${rows.length}`,
          startedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(importTasks.id, continuation.taskId),
            eq(importTasks.fileName, fileName),
            eq(importTasks.sourceType, sourceType),
          ),
        )
        .returning()
      if (continued) return continued
    }
    const [row] = await tx
      .insert(importTasks)
      .values({ fileName, sourceType, status: 'processing', totalItems: rows.length, startedAt: new Date() })
      .returning()
    return row
  })
  if (!task) return { success: false, error: 'Інший імпорт ще триває. Дочекайтеся його завершення' }

  let success = 0
  let failed = 0
  const errors: string[] = []

  try {
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i]
    try {
      const nameRu = row.name_ru?.trim()
      const nameUk = row.name_uk?.trim()
      const sku = row.sku?.trim() || null
      const promIdRaw = (row.prom_id ?? '').toString().trim()
      const promId = /^\d+$/.test(promIdRaw) ? Number(promIdRaw) : null

      // Re-importing the same supplier feed (price/stock updates) is the
      // expected workflow here, and the preview even shows "Артикул" (SKU) as
      // a column — so match on SKU and update in place instead of always
      // inserting, which used to duplicate the whole catalog on every re-run.
      // Products without a SKU can't be matched safely, so they're always
      // inserted as new.
      // Price-only update: when the SKU matches an existing product, the name
      // is not required — the row just updates price/old_price/quantity.
      // prom_id match first (Prom cabinet exports carry the Prom product ID,
      // and SKUs don't always align between Prom and the engine).
      let existing: { id: number; slug: string | null }[] = []
      if (promId !== null) {
        existing = await db
          .select({ id: products.id, slug: products.slug })
          .from(products)
          .where(and(eq(products.promId, promId), isNull(products.deletedAt)))
          .limit(1)
      }
      if (existing.length === 0 && sku) {
        existing = await db
          .select({ id: products.id, slug: products.slug })
          .from(products)
          .where(and(eq(products.sku, sku), isNull(products.deletedAt)))
          .limit(1)
      }
      // Our own export carries the ID: without a SKU there is nothing else to match
      // by. The name must match too, the file may be from another shop.
      const shopId = Number(row.shop_id)
      const sameName = or(
        nameUk ? eq(sql`btrim(${products.nameUk})`, nameUk) : undefined,
        nameRu ? eq(sql`btrim(${products.nameRu})`, nameRu) : undefined,
      )
      if (existing.length === 0 && sameName && Number.isInteger(shopId) && shopId > 0 && shopId <= INT32_MAX) {
        existing = await db
          .select({ id: products.id, slug: products.slug })
          .from(products)
          .where(and(eq(products.id, shopId), sameName, isNull(products.deletedAt)))
          .limit(1)
      }
      if (existing.length === 0 && !nameRu && !nameUk) throw new Error('немає назви')
      if ((nameRu && nameRu.length > 255) || (nameUk && nameUk.length > 255)) {
        throw new Error('назва товару перевищує 255 символів')
      }
      if (row.unit?.trim() && row.unit.trim().length > 50) throw new Error('одиниця виміру перевищує 50 символів')

      // BUGFIX: price/quantity validation. An empty or malformed price cell
      // used to become price 0 silently (Number('') === 0), zeroing out a
      // product's price on feed re-imports; negative quantities were silently
      // clamped to 0. Fail the row with a clear message instead.
      const priceRaw = (row.price ?? '').toString().trim()
      if (!priceRaw) throw new Error('некоректна ціна: порожнє значення')
      const price = parseFeedNumber(priceRaw)
      if (!Number.isFinite(price) || price < 0 || price >= 100_000_000) throw new Error('некоректна ціна')

      const quantityRaw = (row.quantity ?? '').toString().trim()
      let quantity = 0
      if (quantityRaw) {
        const q = parseFeedNumber(quantityRaw)
        if (!Number.isFinite(q)) throw new Error('некоректна кількість')
        if (q < 0) throw new Error("від'ємна кількість")
        if (q > 999_999) throw new Error('кількість більша за 999 999')
        quantity = Math.trunc(q)
      }
      const oldPriceRaw = (row.old_price ?? '').toString().trim()
      const oldPriceNum = parseFeedNumber(oldPriceRaw)
      const oldPrice =
        oldPriceRaw && Number.isFinite(oldPriceNum) && oldPriceNum >= 0 && oldPriceNum < 100_000_000
          ? String(oldPriceNum)
          : null
      const oldPriceIgnored = oldPriceRaw !== '' && oldPrice == null
      // For price-only updates, an empty quantity/old_price cell means
      // "don't touch" — not "set to zero/clear".
      const hasQuantity = quantityRaw !== ''
      const available = !hasQuantity && row.available === 'true'
      if (available) quantity = 1
      const hasOldPrice = oldPriceRaw !== ''

      if (existing.length > 0) {
        const ex = existing[0]
        const updateValues = {
          nameRu: nameRu || undefined,
          nameUk: nameUk || undefined,
          descriptionRu: row.description_ru || undefined,
          descriptionUk: row.description_uk || undefined,
          metaDescriptionRu: row.meta_description_ru?.trim() || undefined,
          metaDescriptionUk: row.meta_description_uk?.trim() || undefined,
          updatedAt: new Date(),
          // An empty unit cell means "don't touch", not "reset to 'шт'".
          ...(row.unit?.trim() ? { unit: row.unit.trim() } : {}),
        }
        const priceAndStock = {
          price: String(price),
          // Invalid old_price must not overwrite the saved one with null —
          // only a valid value (or an empty cell meaning "don't touch") applies.
          ...(hasOldPrice && oldPrice != null ? { oldPrice } : {}),
          ...(hasQuantity
            ? {
                quantity,
                stockStatus: quantity > 0 ? 'В наявності' : 'Немає в наявності',
                isInStock: quantity > 0,
              }
            : {}),
        }
        if (ex.slug) {
          await updateImportedProduct(ex.id, updateValues, priceAndStock, available, me.name)
        } else {
          // BUGFIX: legacy imports left slug = NULL → storefront 404 /
          // redirect loop for those products. Self-heal the slug on
          // re-import. The freshly generated slug can still race another
          // import of a same-name product (23505) — retry the whole UPDATE
          // in a fresh transaction with a bumped suffix, same as
          // createProduct (a failed UPDATE aborts its transaction, so the
          // retry can never reuse it).
          const firstSlug = await generateUniqueSlug(nameUk || nameRu || sku || 'product', ex.id, ex.id)
          await withSlugRetry(firstSlug, async (slug) => {
            await updateImportedProduct(ex.id, { ...updateValues, slug }, priceAndStock, available, me.name)
          })
        }
      } else {
        // The same rule as in the product form. Price lists name every size by its
        // own SKU, and each row became one more product next to the one with sizes.
        const taken = await findSkuConflict([sku])
        if (taken) throw new Error(`артикул «${taken.sku}» вже має товар «${taken.name}»`)
        const nameForSlug = nameUk || nameRu || sku || 'product'
        // Generate the slug BEFORE the insert so the row is never created
        // with slug = NULL (the old separate UPDATE left a window where the
        // product 404'd / redirect-looped). The numeric fallback only
        // matters when the name has no slugifiable characters at all. The
        // pool-checked slug can still collide with a concurrent import of
        // a same-name product — retry the whole INSERT in a fresh
        // transaction with a bumped suffix instead of failing the row.
        const firstSlug = await generateUniqueSlug(nameForSlug, 0)
        await withSlugRetry(firstSlug, async (slug) => {
          await withDbClient(async (client) => {
            const tx = dbForClient(client)
            await tx.insert(products).values({
              nameRu: nameRu || null,
              nameUk: nameUk || null,
              descriptionRu: row.description_ru || null,
              descriptionUk: row.description_uk || null,
              metaDescriptionRu: row.meta_description_ru?.trim() || null,
              metaDescriptionUk: row.meta_description_uk?.trim() || null,
              sku,
              // Without it the next import of a row that has no SKU duplicates the product.
              promId,
              slug,
              price: String(price),
              oldPrice,
              quantity,
              unit: row.unit?.trim() || 'шт',
              stockStatus: quantity > 0 ? 'В наявності' : 'Немає в наявності',
              isInStock: quantity > 0,
            })
          })
        })
      }
      success++
      if (oldPriceIgnored) errors.push(`Строка ${offset + i + 1}: стару ціну не розпізнано, її пропущено`)
    } catch (e) {
      failed++
      // Controlled row-validation errors carry our own message; DB errors
      // (varchar/numeric overflow, unique violations) carry a PG `code` and
      // their text must not land in the admin-visible import log.
      const msg =
        e instanceof Error && !('code' in e) ? e.message.slice(0, 200) : 'помилка збереження'
      if (e instanceof Error && 'code' in e) console.error('[import] row failed:', e)
      errors.push(`Строка ${offset + i + 1}: ${msg}`)
    }
  }
  } catch (e) {
    // BUGFIX: an unexpected failure (e.g. lost DB connection mid-import) used
    // to leave the task stuck in 'processing' forever. Mark it failed.
    console.error('[import] aborted:', e)
    await db
      .update(importTasks)
      .set({
        status: 'failed',
        processedItems: (task.processedItems ?? 0) + rows.length,
        successItems: (task.successItems ?? 0) + success,
        failedItems: (task.failedItems ?? 0) + failed,
        errorLog: mergeErrorLog('Импорт прерван: внутренняя ошибка', task.errorLog?.split('\n') ?? []),
        completedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(importTasks.id, task.id))
    throw e
  }

  await db
    .update(importTasks)
    .set({
      status: (task.successItems ?? 0) + success === 0 ? 'failed' : 'completed',
      processedItems: (task.processedItems ?? 0) + rows.length,
      successItems: (task.successItems ?? 0) + success,
      failedItems: (task.failedItems ?? 0) + failed,
      errorLog: mergeErrorLog(task.errorLog, errors),
      completedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(eq(importTasks.id, task.id))

  revalidatePath('/admin/products')
  revalidatePath('/admin/import')
  // The storefront catalog (incl. the discount filter) is cached via
  // unstable_cache — without this, price/stock updates from an import stay
  // invisible until the TTL expires.
  revalidateStorefront()
  return { success: true, imported: success, failed, taskId: task.id }
}
