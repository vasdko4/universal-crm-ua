/**
 * Prom.ua → engine catalog sync.
 *
 * Matches engine products to Prom products by SKU (normalized: trimmed,
 * case-insensitive), falling back to `products.prom_id`. Per the toggles in
 * Настройки → Prom, updates:
 *  - prices (`price`, and the variants that cost the same as the product),
 *  - stock (`quantity`, `is_in_stock`, and `stock_status` for default-mode
 *    products — `coming_soon`/`preorder` labels are left alone); products
 *    with variants are skipped, their stock is the sum of the variants,
 *  - characteristics: only FILLS missing names and REPLACES empty values;
 *    already-filled characteristics are never overwritten.
 *
 * SKU is the primary key because the catalog import never populated
 * `prom_id` (and the scraper's promId values are not Prom API ids).
 * Engine products without a Prom match are skipped (never deleted);
 * Prom products without an engine match are counted, not imported.
 */

import { pool, withDbClient } from '@/lib/db'
import { tryAdvisoryLock, type AdvisoryLock } from '@/lib/db/advisory-lock'
import { recordStockMovement } from '@/lib/shop/stock-ledger'
import { getStoreSettingsInternal } from '@/lib/store-settings'
import {
  fetchAllPromProducts,
  fetchPromProductDetails,
  promInStock,
  type PromProduct,
} from './client'

export type PromSyncResult = {
  ok: boolean
  reason?: string
  summary?: string
  pricesUpdated: number
  stockUpdated: number
  characteristicsAdded: number
  unchanged: number
  unmatched: number
  newOnProm: number
  /** Prom variation rows skipped by the audit-71 guard (no variant mapping). */
  variationsSkipped: number
  errors: string[]
}

type EngineProduct = {
  id: number
  promId: number | null
  sku: string | null
  price: number
  currency: string
  oldPrice: number | null
  quantity: number
  isInStock: boolean
  stockStatus: string
  availabilityMode: string
  hasVariants: boolean
}

const IN_STOCK_LABEL = 'В наявності'
const OUT_OF_STOCK_LABEL = 'Немає в наявності'

function normName(s: string): string {
  return s.trim().toLowerCase().replace(/\s+/g, ' ')
}

/** Normalize a SKU for matching (Prom and the engine may differ in case). */
function normSku(s: string | null | undefined): string | null {
  if (!s) return null
  const v = s.trim().toUpperCase()
  return v === '' ? null : v
}

type EngineCharacteristic = { id: number; name: string; value: string }

/**
 * Fill missing characteristic names / replace empty values from Prom data.
 * Never overwrites an already-filled value. Returns how many rows changed.
 */
async function applyCharacteristics(
  productId: number,
  existing: EngineCharacteristic[],
  chars: { name: string; value: string }[],
): Promise<number> {
  const byName = new Map(existing.map((c) => [normName(c.name), c]))
  let sortOrder = existing.length
  let added = 0
  for (const ch of chars) {
    const key = normName(ch.name)
    const cur = byName.get(key)
    if (!cur) {
      await pool.query(
        `INSERT INTO product_characteristics (product_id, name, value, sort_order)
         VALUES ($1, $2, $3, $4)`,
        [productId, ch.name.trim(), ch.value.trim(), sortOrder++],
      )
      added++
    } else if (cur.value.trim() === '' && ch.value.trim() !== '') {
      await pool.query(
        `UPDATE product_characteristics SET value = $1, updated_at = NOW() WHERE id = $2`,
        [ch.value.trim(), cur.id],
      )
      // Don't re-fill the same row twice if Prom lists the name twice.
      cur.value = ch.value
      added++
    }
  }
  return added
}

/** Writes the stock together with its line in the product's stock history. */
async function saveStock(id: number, quantity: number, inStock: boolean, stockStatus: string): Promise<void> {
  await withDbClient(async (client) => {
    const { rows } = await client.query('SELECT quantity FROM products WHERE id = $1 FOR UPDATE', [id])
    if (rows.length === 0) return
    await client.query(
      `UPDATE products
          SET quantity = $1, is_in_stock = $2, stock_status = $3, updated_at = NOW()
        WHERE id = $4`,
      [quantity, inStock, stockStatus, id],
    )
    const delta = quantity - Number(rows[0].quantity ?? 0)
    if (delta !== 0) {
      await recordStockMovement({ productId: id, delta, quantityAfter: quantity, reason: 'import', actor: 'Prom' }, client)
    }
  })
}

/** Run `fn` over items with at most `limit` concurrent executions. */
async function mapWithConcurrency<T, R>(
  items: T[],
  limit: number,
  fn: (item: T) => Promise<R>,
): Promise<R[]> {
  const results = new Array<R>(items.length)
  let next = 0
  async function worker(): Promise<void> {
    while (next < items.length) {
      const i = next++
      results[i] = await fn(items[i])
    }
  }
  const workers = Array.from({ length: Math.min(limit, items.length) }, worker)
  await Promise.all(workers)
  return results
}

// How many product-detail requests fly at once. The characteristics leg is
// the slow part of the sync (~160 products on the first run); sequential
// fetching would exceed the ~100s proxy timeout on the manual "Sync now"
// button. 5 concurrent keeps a full sync comfortably under it.
const DETAIL_CONCURRENCY = 5

// Advisory-lock identity for the Prom sync. The same (namespace, key) the
// in-process scheduler used to acquire itself (lib/prom/scheduler.ts) —
// the lock moved inside syncPromProducts so ALL entry points (scheduler,
// manual "Sync now", /api/cron/prom-sync) serialize on one lock instead of
// only the scheduler being guarded. Session-level advisory locks are
// re-entrant only within one session, and each acquisition here holds its
// own pool client, so there must be exactly one acquisition per run: no
// caller may hold this lock while calling syncPromProducts.
const PROM_SYNC_LOCK_NS = 20261111
const PROM_SYNC_LOCK_KEY = 'prom-sync'

function newSyncResult(): PromSyncResult {
  return {
    ok: true,
    pricesUpdated: 0,
    stockUpdated: 0,
    characteristicsAdded: 0,
    unchanged: 0,
    unmatched: 0,
    newOnProm: 0,
    variationsSkipped: 0,
    errors: [],
  }
}

export async function syncPromProducts(): Promise<PromSyncResult> {
  const result = newSyncResult()

  const settings = await getStoreSettingsInternal()
  const cfg = settings.prom
  if (!cfg.enabled) {
    return { ...result, ok: false, reason: 'Інтеграція Prom вимкнена в налаштуваннях' }
  }
  const token = cfg.apiToken?.trim()
  if (!token) {
    return { ...result, ok: false, reason: 'Не вказано API-токен Prom (Налаштування → Prom)' }
  }

  // Single-flight: a second trigger (manual button, second tab, external
  // crontab, scheduler tick) while a sync runs gets a clear "already
  // running" answer instead of a concurrent run — overlapping runs used
  // to double-insert characteristics and double-write counters/lastSyncAt.
  // The lock is released in `finally`, so a crash mid-sync frees it with
  // the dead session (and a lock-acquire failure reports, never skips).
  let lock: AdvisoryLock | null = null
  try {
    lock = await tryAdvisoryLock(PROM_SYNC_LOCK_NS, PROM_SYNC_LOCK_KEY)
  } catch (e) {
    return { ...result, ok: false, reason: `Не вдалося отримати блокування синхронізації: ${(e as Error).message}` }
  }
  if (!lock) {
    return { ...result, ok: false, reason: 'Синхронізація Prom уже виконується' }
  }
  try {
    return await runSyncPromProducts(cfg, token, result)
  } finally {
    await lock.release()
  }
}

async function runSyncPromProducts(
  cfg: Awaited<ReturnType<typeof getStoreSettingsInternal>>['prom'],
  token: string,
  result: PromSyncResult,
): Promise<PromSyncResult> {
  // 1) Pull the Prom catalog.
  let promProducts: PromProduct[]
  let promTruncated = false
  try {
    const fetched = await fetchAllPromProducts(token)
    promProducts = fetched.items
    promTruncated = fetched.truncated
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    return { ...result, ok: false, reason: msg }
  }
  if (promProducts.length === 0) {
    return { ...result, ok: false, reason: 'Prom API повернув 0 товарів — перевірте токен і каталог' }
  }

  // Audit 71 guard: Prom lists variants as separate product rows
  // (is_variation + variation_group_id / variation_base_id — confirmed by
  // live probe 11.11.2026), but the API sync has no variant mapping: a
  // variant row must never match an engine product by SKU or prom_id and
  // overwrite its price/stock with the variant's values. Skip variation
  // rows (with a log) until variant grouping is implemented. The base
  // product itself has is_variation=false and still syncs normally.
  const variationRows = promProducts.filter((p) => p.isVariation)
  if (variationRows.length > 0) {
    result.variationsSkipped = variationRows.length
    console.warn(
      `[prom] skipped ${variationRows.length} variation rows (no variant mapping yet): ${variationRows.slice(0, 10).map((p) => `#${p.id}`).join(', ')}${variationRows.length > 10 ? ` (+${variationRows.length - 10} more)` : ''}`,
    )
    promProducts = promProducts.filter((p) => !p.isVariation)
  }

  // 2) Load engine products. Match key is the SKU (normalized); prom_id is a
  // fallback for products imported with a real Prom id.
  const { rows } = await pool.query(
    `SELECT id, prom_id, sku, price, currency, old_price, quantity, is_in_stock, stock_status, availability_mode,
            (variants_enabled AND EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = products.id)) AS has_variants
       FROM products
      WHERE deleted_at IS NULL
        AND (prom_id IS NOT NULL OR (sku IS NOT NULL AND btrim(sku) <> ''))`,
  )
  const byPromId = new Map<number, EngineProduct>()
  const bySku = new Map<string, EngineProduct>()
  // SKUs shared by multiple products are ambiguous: matching either one
  // would be a coin flip, so they match nothing (and land in `unmatched`).
  const ambiguousSkus = new Set<string>()
  const engineProducts: EngineProduct[] = []
  for (const r of rows) {
    const rawPromId = r.prom_id === null ? null : Number(r.prom_id)
    const ep: EngineProduct = {
      id: Number(r.id),
      promId: rawPromId !== null && Number.isFinite(rawPromId) ? rawPromId : null,
      sku: normSku(r.sku === null ? null : String(r.sku)),
      price: Number(r.price) || 0,
      currency: String(r.currency || 'UAH').toUpperCase(),
      oldPrice: r.old_price === null ? null : Number(r.old_price),
      quantity: Number(r.quantity) || 0,
      isInStock: Boolean(r.is_in_stock),
      stockStatus: String(r.stock_status ?? ''),
      availabilityMode: String(r.availability_mode ?? 'default'),
      hasVariants: Boolean(r.has_variants),
    }
    engineProducts.push(ep)
    if (ep.promId !== null && !byPromId.has(ep.promId)) byPromId.set(ep.promId, ep)
    if (ep.sku !== null) {
      if (bySku.has(ep.sku)) {
        ambiguousSkus.add(ep.sku)
        bySku.delete(ep.sku)
      } else if (!ambiguousSkus.has(ep.sku)) {
        bySku.set(ep.sku, ep)
      }
    }
  }

  // Index Prom products by id and by normalized SKU.
  const promById = new Map<number, PromProduct>()
  const promBySku = new Map<string, PromProduct>()
  for (const pp of promProducts) {
    if (!promById.has(pp.id)) promById.set(pp.id, pp)
    const sku = normSku(pp.sku)
    if (sku !== null) {
      if (promBySku.has(sku)) {
        ambiguousSkus.add(sku)
        promBySku.delete(sku)
      } else if (!ambiguousSkus.has(sku)) {
        promBySku.set(sku, pp)
      }
    }
  }
  if (ambiguousSkus.size > 0) {
    console.warn(
      `[prom] ambiguous SKUs skipped (shared by multiple products): ${[...ambiguousSkus].slice(0, 10).join(', ')}${ambiguousSkus.size > 10 ? ` (+${ambiguousSkus.size - 10} more)` : ''}`,
    )
  }
  console.log(`[prom] matching: ${engineProducts.length} engine products (${bySku.size} with SKU), ${promProducts.length} Prom products`)
  // Debug: SKU samples from both sides + a few Prom names, to diagnose
  // mismatches (e.g. empty SKUs on one side, or a wrong store).
  console.log(`[prom] SKU samples — Prom: ${[...promBySku.keys()].slice(0, 5).join(' | ') || '(none)'}`)
  console.log(`[prom] SKU samples — engine: ${[...bySku.keys()].slice(0, 5).join(' | ') || '(none)'}`)
  console.log(`[prom] name samples — Prom: ${promProducts.slice(0, 3).map((p) => p.name).join(' | ')}`)

  // 3) Characteristics of matched products (only needed when the toggle is on).
  const charMap = new Map<number, { id: number; name: string; value: string }[]>()
  if (cfg.syncCharacteristics) {
    const ids = engineProducts.map((p) => p.id)
    if (ids.length > 0) {
      const cres = await pool.query(
        `SELECT id, product_id, name, value FROM product_characteristics WHERE product_id = ANY($1)`,
        [ids],
      )
      for (const r of cres.rows) {
        const pid = Number(r.product_id)
        const list = charMap.get(pid) ?? []
        list.push({ id: Number(r.id), name: String(r.name), value: String(r.value ?? '') })
        charMap.set(pid, list)
      }
    }
  }

  // 4) Walk engine products (matched to Prom by prom_id, then SKU):
  // prices + stock are fast and run sequentially.
  // Characteristics are applied from the list payload when present;
  // products whose attributes need a separate detail fetch are queued and
  // pulled concurrently afterwards (phase 4b) to stay under proxy timeouts.
  const changedIds = new Set<number>()
  const matchedPromIds = new Set<number>()
  let matched = 0
  let matchedBySku = 0
  let matchedByPromId = 0
  let otherCurrencyPrices = 0
  const detailQueue: { ep: EngineProduct; pp: PromProduct }[] = []
  for (const ep of engineProducts) {
    // prom_id first, then SKU.
    let pp = ep.promId !== null ? promById.get(ep.promId) : undefined
    let via: 'id' | 'sku' | null = pp ? 'id' : null
    if (!pp && ep.sku !== null) {
      pp = promBySku.get(ep.sku)
      if (pp) via = 'sku'
    }
    if (!pp) {
      result.unmatched++
      continue
    }
    if (via === 'sku') matchedBySku++
    else matchedByPromId++
    matchedPromIds.add(pp.id)
    matched++

    // --- Prices ---
    // Only the selling price is synced. old_price (strikethrough discount)
    // is intentionally left alone: the Prom API does not report it, so
    // syncing it would wipe discounts based on absence of evidence.
    // 0 means "price on request" on Prom, never a selling price.
    // A price in another currency is not converted: 25 USD must not become 25 UAH.
    const otherCurrency = Boolean(pp.currency && pp.currency !== ep.currency)
    if (cfg.syncPrices && otherCurrency) otherCurrencyPrices++
    if (cfg.syncPrices && pp.price !== null && pp.price > 0 && !otherCurrency) {
      if (Math.abs(ep.price - pp.price) > 0.005) {
        // Checkout charges the variant's price, so the variants that shared
        // the old product price move with it; a different one was set by hand.
        // One statement: both updates see the old price and commit together.
        await pool.query(
          `WITH moved AS (
             UPDATE product_variants v SET price = $1
               FROM products p
              WHERE p.id = $2 AND v.product_id = p.id AND v.price = p.price
           )
           UPDATE products SET price = $1, updated_at = NOW() WHERE id = $2`,
          [pp.price, ep.id],
        )
        result.pricesUpdated++
        changedIds.add(ep.id)
        ep.price = pp.price
      }
    }

    // --- Stock ---
    if (cfg.syncStock && !ep.hasVariants) {
      const inStock = promInStock(pp)
      // "In stock" without a count needs at least one, or nobody can order it.
      const qty = pp.quantity ?? (inStock ? Math.max(1, ep.quantity) : 0)
      // Without quantity info from Prom, don't flip the stock state blindly.
      const stockKnown = pp.quantity !== null || pp.presence !== null
      if (stockKnown && (qty !== ep.quantity || inStock !== ep.isInStock)) {
        // A label typed by the admin ("Під замовлення") survives while there is stock.
        const customLabel = ep.stockStatus && ep.stockStatus !== OUT_OF_STOCK_LABEL ? ep.stockStatus : IN_STOCK_LABEL
        const newStatus =
          ep.availabilityMode === 'default' ? (inStock ? customLabel : OUT_OF_STOCK_LABEL) : ep.stockStatus
        await saveStock(ep.id, qty, inStock, newStatus)
        result.stockUpdated++
        changedIds.add(ep.id)
        ep.quantity = qty
        ep.isInStock = inStock
        ep.stockStatus = newStatus
      }
    }

    // --- Characteristics (fill missing / fix empty only) ---
    if (cfg.syncCharacteristics) {
      const existing = charMap.get(ep.id) ?? []
      const needsFix =
        existing.length === 0 || existing.some((c) => c.value.trim() === '')
      if (needsFix) {
        if (pp.characteristics.length > 0) {
          const added = await applyCharacteristics(ep.id, existing, pp.characteristics)
          if (added > 0) {
            result.characteristicsAdded += added
            changedIds.add(ep.id)
          }
        } else {
          // The list endpoint didn't carry attributes — queue a detail fetch.
          detailQueue.push({ ep, pp })
        }
      }
    }
  }

  // 4b) Pull missing characteristics concurrently.
  if (detailQueue.length > 0) {
    console.log(`[prom] fetching characteristics for ${detailQueue.length} products (${DETAIL_CONCURRENCY} concurrent)`)
    await mapWithConcurrency(detailQueue, DETAIL_CONCURRENCY, async ({ ep, pp }) => {
      try {
        const details = await fetchPromProductDetails(token, pp.id)
        const chars = details?.characteristics ?? []
        if (chars.length === 0) return
        const existing = charMap.get(ep.id) ?? []
        const added = await applyCharacteristics(ep.id, existing, chars)
        if (added > 0) {
          result.characteristicsAdded += added
          changedIds.add(ep.id)
        }
      } catch (e) {
        result.errors.push(`характеристики #${pp.id}: ${(e as Error).message}`)
      }
    })
  }

  result.unchanged = matched - changedIds.size
  console.log(`[prom] matched ${matched} of ${engineProducts.length} engine products (by SKU: ${matchedBySku}, by prom_id: ${matchedByPromId})`)

  // Prom products that no engine product matched (counted, never imported).
  for (const pp of promProducts) {
    if (!matchedPromIds.has(pp.id)) result.newOnProm++
  }

  const parts = [
    `ціни: ${result.pricesUpdated}`,
    `наявність: ${result.stockUpdated}`,
    `характеристики: ${result.characteristicsAdded}`,
    `без змін: ${result.unchanged}`,
  ]
  if (result.unmatched > 0) parts.push(`немає в Prom: ${result.unmatched}`)
  if (result.newOnProm > 0) parts.push(`нових в Prom: ${result.newOnProm}`)
  if (result.variationsSkipped > 0) parts.push(`варіантів пропущено: ${result.variationsSkipped}`)
  if (otherCurrencyPrices > 0) parts.push(`ціни в іншій валюті пропущено: ${otherCurrencyPrices}`)
  if (result.errors.length > 0) parts.push(`помилок: ${result.errors.length}`)
  if (promTruncated) parts.push('увага: каталог Prom усічено лімітом 50 сторінок')
  result.summary = parts.join('; ')

  // 5) Remember the run in settings (direct SQL — no admin session here).
  try {
    await pool.query(
      `UPDATE store_settings
          SET prom = COALESCE(prom, '{}'::jsonb) || jsonb_build_object('lastSyncAt', $1::text, 'lastSyncSummary', $2::text),
              updated_at = NOW()
        WHERE id = 1`,
      [new Date().toISOString(), result.summary],
    )
  } catch (e) {
    console.error('[prom] failed to persist lastSync:', (e as Error).message)
  }

  return result
}
