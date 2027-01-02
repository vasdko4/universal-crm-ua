'use server'

import { revalidatePath } from 'next/cache'
import { and, desc, eq, inArray, isNotNull, isNull, ne } from 'drizzle-orm'
import { db, dbForClient, pool, withDbClient } from '@/lib/db'
import {
  categories,
  importTasks,
  productCategory,
  productCharacteristics,
  productVariants,
  products,
} from '@/lib/db/schema'
import type { ProductOption, VariantOptions } from '@/lib/db/schema'
import { assertPermission, assertWritePermission } from '@/lib/session'
import { isRateLimited } from '@/lib/api/rate-limit'
import { generateUniqueSlug, withSlugRetry } from '@/lib/product-slug'
import {
  fetchListingPage,
  fetchProduct,
  fetchProductDetailed,
  isAllowedPromUrl,
  slugify,
  withPage,
  type PromListItem,
  type PromVariationItem,
} from '@/lib/prom-import/scraper'
import { categoryNamesMatch, findAliasedCategory } from '@/lib/shop/category-aliases'
import { ensureUniqueSlug } from '@/lib/unique-slug'
import { trimFeedTitle } from '@/lib/shop/feed-title'
import {
  SIZE_OPTION_NAME_UK,
  extractSizeFromName,
  extractSizeFromUrlText,
  familyKeyFromParts,
  type SizeFamilyState,
} from '@/lib/prom-import/size-families'
import { matchVariants } from '@/lib/products/match-variants'
import { tryAdvisoryLock } from '@/lib/db/advisory-lock'
import { cleanUkrainianDescription, findCapacityMismatch } from '@/lib/prom-import/hygiene'
import { downloadImagesLocally } from '@/lib/prom-import/download-images'
import {
  PROM_IMPORT_CATEGORY_LOCK_NS,
  categoryLockKey,
} from '@/lib/prom-import/category-lock'

// Safety cap: a Prom.ua shop can have thousands of listings. Importing that
// many product pages one at a time (2 fetches each, for uk+ru) would take
// far too long for one admin session and risks looking like abuse to
// Prom.ua, so a single import job only pulls the first N products it finds.
// Admins can re-run the import to pick up more if a shop grows past this.
const MAX_PRODUCTS_PER_JOB = 500
// Each button click / poll tick only scrapes this many products, so a single
// server action call always finishes in a few seconds regardless of shop size.
const BATCH_SIZE = 4

/** What a re-import needs to know about the product it updates. */
const existingColumns = {
  id: products.id,
  slug: products.slug,
  feedTitleUk: products.feedTitleUk,
  feedTitleRu: products.feedTitleRu,
  nameRu: products.nameRu,
  descriptionRu: products.descriptionRu,
  metaTitleRu: products.metaTitleRu,
  metaDescriptionRu: products.metaDescriptionRu,
  image: products.image,
  images: products.images,
  quantity: products.quantity,
  options: products.options,
}

// Advisory-lock namespace: one worker per import task.
const PROM_IMPORT_TASK_LOCK_NS = 20261231

type PromImportState = {
  shopUrl: string
  origin: string
  pending: PromListItem[]
  capped: boolean
  /** When true, products already in the catalog are skipped entirely (no re-fetch). */
  skipExisting?: boolean
  /** Size-range siblings already imported as one product (name-based families). */
  sizeFamilies?: Record<string, SizeFamilyState>
  /** Batch claimed but not yet fully processed — re-queued on resume after a crash. */
  processing?: PromListItem[]
}




/** Starts a new Prom.ua shop import: discovers every product link, then returns a task id to poll. */
export async function startPromImport(shopUrl: string, skipExisting = false) {
  const me = await assertWritePermission('import')
  // Audit #16: starting an import scrapes up to 500 Prom.ua product pages —
  // cap new jobs at 5/hour per admin so one session cannot turn the shop
  // into a scraper.
  if (await isRateLimited('prom-import-start', me.id, 5, 3_600_000)) {
    return { success: false as const, error: 'Забагато спроб. Спробуйте через годину.' }
  }
  const trimmed = shopUrl.trim()
  if (!isAllowedPromUrl(trimmed)) {
    return { success: false as const, error: 'Ссылка должна вести на prom.ua (страницу магазина)' }
  }
  const first = await fetchListingPage(trimmed)
  if (!first || first.items.length === 0) {
    return { success: false as const, error: 'Не удалось загрузить товары по этой ссылке. Проверьте, что это страница магазина на Prom.ua' }
  }

  const origin = new URL(first.finalUrl).origin
  const seen = new Map<number, PromListItem>()
  for (const item of first.items) seen.set(item.id, item)

  const perPage = first.items.length
  const totalPages = perPage > 0 ? Math.ceil(Math.min(first.total, MAX_PRODUCTS_PER_JOB) / perPage) : 1
  for (let page = 2; page <= totalPages && seen.size < MAX_PRODUCTS_PER_JOB; page++) {
    // Stay polite to Prom.ua's servers — same spacing as the original
    // one-off scrape script (scripts/prom-scrape-v2.mjs).
    await new Promise((r) => setTimeout(r, 400))
    const next = await fetchListingPage(withPage(first.finalUrl, page))
    if (!next || next.items.length === 0) break
    for (const item of next.items) seen.set(item.id, item)
  }

  const capped = first.total > MAX_PRODUCTS_PER_JOB
  const pending = Array.from(seen.values()).slice(0, MAX_PRODUCTS_PER_JOB)

  const state: PromImportState = { shopUrl: trimmed, origin, pending, capped, skipExisting, sizeFamilies: {} }
  const [task] = await db
    .insert(importTasks)
    .values({
      fileName: trimmed,
      sourceType: 'prom',
      sourceUrl: trimmed,
      status: 'processing',
      totalItems: pending.length,
      startedAt: new Date(),
      state,
    })
    .returning({ id: importTasks.id })

  return {
    success: true as const,
    taskId: task.id,
    total: pending.length,
    capped,
    shopTotal: first.total,
  }
}

/**
 * Finds or creates ONE category level under `parentId`, serialized against
 * concurrent import workers by a blocking advisory lock on the sibling
 * slot. Without it, two workers SELECT the same siblings, both find no
 * match, and both INSERT — duplicate categories for the same path
 * (categories has no unique constraint on name/slug). The lock is held
 * only for this level's check-then-insert (never nested across levels),
 * so there is no lock-ordering deadlock; a dead holder's session dies
 * with it and the lock is released automatically.
 */
async function ensureCategoryLevel(
  parentId: number | null,
  nameUk: string,
  nameRu: string,
  alias: string,
  levelIndex: number,
): Promise<number> {
  const lockClient = await pool.connect()
  try {
    await lockClient.query('SELECT pg_advisory_lock($1, hashtext($2))', [
      PROM_IMPORT_CATEGORY_LOCK_NS,
      categoryLockKey(parentId, nameUk),
    ])
    try {
      const siblings: { id: number; nameUk: string; nameRu: string | null }[] = await db
        .select({ id: categories.id, nameUk: categories.nameUk, nameRu: categories.nameRu })
        .from(categories)
        .where(parentId === null ? isNull(categories.parentId) : eq(categories.parentId, parentId))
      const aliased = findAliasedCategory(siblings, nameUk)
      if (aliased) return aliased.id
      const bySlug = async (slug: string) =>
        (await db.select({ id: categories.id, nameUk: categories.nameUk }).from(categories).where(eq(categories.slug, slug)).limit(1))[0]
      // The alias is Prom's address of the category. Found under another parent,
      // it was moved there by the admin: the products follow it.
      const moved = alias ? await bySlug(slugify(alias)) : undefined
      if (moved && categoryNamesMatch(moved.nameUk, nameUk)) return moved.id
      // Slugs are unique for the whole tree, names only for one parent: a taken
      // slug used to fail every product of the category.
      const base = slugify(alias || nameUk) || `cat-${Date.now()}-${levelIndex}`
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

/** Finds or creates the category chain for a product's uk/ru breadcrumbs, returns the leaf id. */
async function ensureCategoryPath(
  breadcrumbsUk: { alias: string; caption: string }[],
  breadcrumbsRu: { alias: string; caption: string }[],
): Promise<number | null> {
  let parentId: number | null = null
  let leafId: number | null = null
  for (let i = 0; i < breadcrumbsUk.length; i++) {
    const nameUk = breadcrumbsUk[i].caption
    if (!nameUk) continue
    const nameRu = breadcrumbsRu[i]?.caption || nameUk

    // Match by name within the same parent (categories has no unique
    // constraint on name/slug, so we look it up manually to avoid creating
    // duplicate categories on every re-import). Also accept explicit aliases
    // so Prom "Техніка та електроніка" lands on the seeded "Електроніка" root.
    // Each level is serialized by ensureCategoryLevel, so a concurrent
    // worker racing the same path finds the row the first one inserted
    // instead of inserting a duplicate.
    leafId = await ensureCategoryLevel(parentId, nameUk, nameRu, breadcrumbsUk[i].alias, i)
    parentId = leafId
  }
  return leafId
}

// Ukrainian/Russian attribute names that mean this choice axis is a color
// swatch rather than plain text (e.g. size), matching the admin editor's
// ProductOption.type so imported products get the same swatch UI.
const COLOR_AXIS_NAMES = ['колір', 'цвет', 'color']

// Common Ukrainian/Russian color-value names -> hex, so Prom.ua imports get
// real swatches instead of the generic grey placeholder the admin editor
// falls back to when a color option has no `swatches` entry. Prom.ua sends
// free-text color names (not hex), often with light-/dark- prefixes, so we
// match by substring against a base-color dictionary rather than exact value.
const COLOR_NAME_TO_HEX: [string, string][] = [
  ['чорн', '#1a1a1a'], ['черн', '#1a1a1a'], ['black', '#1a1a1a'],
  ['біл', '#f5f5f5'], ['бел', '#f5f5f5'], ['white', '#f5f5f5'],
  ['червон', '#c62828'], ['красн', '#c62828'], ['red', '#c62828'],
  ['бордов', '#7b1e2b'], ['вишнев', '#7b1e2b'],
  ['рожев', '#ec8fb0'], ['розов', '#ec8fb0'], ['pink', '#ec8fb0'],
  ['фіолетов', '#7e57c2'], ['фиолетов', '#7e57c2'], ['лавандов', '#b9a2e0'], ['purple', '#7e57c2'],
  ['син', '#2455a4'], ['blue', '#2455a4'],
  ['голуб', '#5fb3d9'],
  ['бірюзов', '#1fab8f'], ['бирюзов', '#1fab8f'], ['turquoise', '#1fab8f'],
  ['зелен', '#3c8a3c'], ['green', '#3c8a3c'],
  ['салатов', '#8bc34a'], ['лайм', '#8bc34a'],
  ['хакі', '#6b6d3a'], ['хаки', '#6b6d3a'], ['khaki', '#6b6d3a'],
  ['жовт', '#e8c93a'], ['желт', '#e8c93a'], ['yellow', '#e8c93a'],
  ['оранжев', '#ea7a2c'], ['orange', '#ea7a2c'],
  ['коричнев', '#6b4a30'], ['brown', '#6b4a30'],
  ['бежев', '#d8c5a3'], ['beige', '#d8c5a3'],
  ['сір', '#9a9a9a'], ['сер', '#9a9a9a'], ['gray', '#9a9a9a'], ['grey', '#9a9a9a'],
  ['срібн', '#c0c0c8'], ['серебр', '#c0c0c8'], ['silver', '#c0c0c8'],
  ['золот', '#c9a94a'], ['gold', '#c9a94a'],
]

/** Best-effort hex for a free-text Prom.ua color name; undefined if unrecognized. */
function guessColorHex(value: string): string | undefined {
  const v = value.toLowerCase()
  for (const [needle, hex] of COLOR_NAME_TO_HEX) {
    if (v.includes(needle)) return hex
  }
  return undefined
}

type BuiltVariant = { options: VariantOptions; isInStock: boolean; sortOrder: number }

const SIZE_AXIS_NAMES = ['розмір', 'размер', 'size']

// "Типорозмір акумулятора" (battery standard size, e.g. AA/AAA/C/D) is a
// compatibility spec, never a purchasable choice — it must never become
// variants (same rule as lib/shop/queries.ts NON_CHOICE_AXIS).
const NON_CHOICE_AXIS = /типорозмір|типоразмер/i

function isJunkChoice(value: string): boolean {
  return !value.trim() || /маломір/i.test(value)
}

function splitAttrValues(value: string): string[] {
  return value
    .split(/[,;/|]+/)
    .map((v) => v.trim())
    .filter((v) => !isJunkChoice(v))
}

/** Size values for listing cards (`product.sizes` → «Обрати розмір»). */
function sizesFromOptions(options: ProductOption[]): string[] {
  const sizeOption = options.find(
    (o) => SIZE_AXIS_NAMES.some((n) => o.name.toLowerCase().includes(n)) && !NON_CHOICE_AXIS.test(o.name),
  )
  return (sizeOption?.values ?? []).filter((v) => !isJunkChoice(v))
}

function variantsFromSizeAttribute(
  fetchedInStock: boolean,
  fetchedAttributesUk: { group: string; name: string; value: string }[],
): { options: ProductOption[]; variants: BuiltVariant[]; anyInStock: boolean } | null {
  const sizeAttr = fetchedAttributesUk.find(
    (a) => SIZE_AXIS_NAMES.some((n) => a.name.toLowerCase().includes(n)) && !NON_CHOICE_AXIS.test(a.name),
  )
  const values = sizeAttr ? splitAttrValues(sizeAttr.value) : []
  if (!sizeAttr || values.length <= 1) return null
  const options: ProductOption[] = [{ name: sizeAttr.name, type: 'text', values }]
  const variants: BuiltVariant[] = values.map((value, i) => ({
    options: { [sizeAttr.name]: value },
    isInStock: fetchedInStock,
    sortOrder: i,
  }))
  return { options, variants, anyInStock: fetchedInStock }
}

/**
 * Turns a product's size/color siblings (from ProductVariationQuery, each a
 * separate Prom.ua product id with its own stock) into this store's
 * options/variants shape. Returns empty arrays when there's nothing to
 * choose (most products), so the storefront falls back to the plain
 * single-price/stock display instead of an empty selector.
 */
function buildVariants(
  fetchedPromId: number,
  fetchedInStock: boolean,
  fetchedAttributesUk: { group: string; name: string; value: string }[],
  siblings: PromVariationItem[],
): { options: ProductOption[]; variants: BuiltVariant[]; anyInStock: boolean } {
  if (siblings.length === 0) {
    return (
      variantsFromSizeAttribute(fetchedInStock, fetchedAttributesUk) ?? {
        options: [],
        variants: [],
        anyInStock: fetchedInStock,
      }
    )
  }

  // Siblings only carry the choice axis (e.g. size) that actually varies
  // between them (color etc. stays out since it's identical across sizes).
  const axisNames = Array.from(
    new Set(siblings.flatMap((v) => v.attributes.map((a) => a.name))),
  ).filter((n) => !NON_CHOICE_AXIS.test(n))
  if (axisNames.length === 0) return { options: [], variants: [], anyInStock: fetchedInStock }

  // The scraped page is itself one choice in the group but doesn't repeat
  // its own axis value in `siblings` — it's on the page's own attribute
  // list instead (e.g. "Міжнародний розмір: XL" alongside "Колір: Зелений").
  const selfAttributes = axisNames
    .map((name) => {
      const found = fetchedAttributesUk.find(
        (a) => a.name === name || a.name.toLowerCase() === name.toLowerCase(),
      )
      const value = found ? splitAttrValues(found.value)[0] : undefined
      return found && value ? { name, value } : null
    })
    .filter((a): a is { name: string; value: string } => a !== null)
  const all = [
    { promId: fetchedPromId, inStock: fetchedInStock, attributes: selfAttributes },
    ...siblings.map((v) => ({
      ...v,
      attributes: v.attributes
        .map((a) => ({ ...a, value: splitAttrValues(a.value)[0] ?? a.value }))
        .filter((a) => !isJunkChoice(a.value) && !NON_CHOICE_AXIS.test(a.name)),
    })),
  ]

  const valuesByAxis = new Map<string, string[]>()
  for (const v of all) {
    for (const a of v.attributes) {
      if (isJunkChoice(a.value)) continue
      const list = valuesByAxis.get(a.name) ?? []
      if (!list.includes(a.value)) list.push(a.value)
      valuesByAxis.set(a.name, list)
    }
  }

  const options: ProductOption[] = axisNames.map((name) => {
    const isColor = COLOR_AXIS_NAMES.some((c) => name.toLowerCase().includes(c))
    const values = valuesByAxis.get(name) ?? []
    if (!isColor) return { name, type: 'text' as const, values }
    // Best-effort hex per value so the storefront shows real color swatches
    // instead of the generic grey placeholder used when none is set.
    const swatches: Record<string, string> = {}
    for (const value of values) {
      const hex = guessColorHex(value)
      if (hex) swatches[value] = hex
    }
    return { name, type: 'color' as const, values, swatches }
  })

  const variants: BuiltVariant[] = all
    .filter((v) => v.attributes.length > 0)
    .map((v, i) => ({
      options: Object.fromEntries(v.attributes.map((a) => [a.name, a.value])),
      isInStock: v.inStock,
      sortOrder: i,
    }))

  return { options, variants, anyInStock: all.some((v) => v.inStock) }
}


function sizeHintFromListing(nameUk: string, nameRu: string, urlText: string) {
  return extractSizeFromName(nameUk) || extractSizeFromName(nameRu) || extractSizeFromUrlText(urlText)
}

function stripSizeSuffix(name: string, size: string): string {
  const extracted = extractSizeFromName(name)
  if (extracted && extracted.size === size) return extracted.base
  return name
}

/**
 * Writes the variants of an imported product. Rows with the same options are
 * updated in place: carts and orders refer to variant ids, and a cancelled
 * order could not return its stock to a variant that had been re-created.
 *
 * `family` is set for a product assembled from one listing per size. Its other
 * sizes are not deleted but taken out of stock until their own listings come up
 * in the task, and their stock is returned so that it can be put back.
 */
async function saveVariants(
  productId: number,
  variants: BuiltVariant[],
  price: string,
  oldPrice: string | null,
  family?: { seen: string[] },
): Promise<Record<string, number>> {
  return db.transaction(async (tx) => {
    const stored = await tx
      .select({
        id: productVariants.id,
        options: productVariants.options,
        sku: productVariants.sku,
        quantity: productVariants.quantity,
      })
      .from(productVariants)
      .where(eq(productVariants.productId, productId))
      .orderBy(productVariants.id)
      .for('update')
    const targets = matchVariants(stored, variants)
    let total = 0
    for (const [i, v] of variants.entries()) {
      const target = targets[i]
      const quantity = v.isInStock ? Math.max(1, target?.quantity ?? 0) : 0
      total += quantity
      const row = { options: v.options, price, oldPrice, quantity, isInStock: v.isInStock, sortOrder: v.sortOrder }
      if (target) await tx.update(productVariants).set(row).where(eq(productVariants.id, target.id))
      else await tx.insert(productVariants).values({ productId, ...row })
    }
    const kept = new Set(targets.map((t) => t?.id))
    const stale = stored.filter((v) => !kept.has(v.id))
    const stock: Record<string, number> = {}
    const outdated: number[] = []
    for (const v of stale) {
      const size = family && (v.options as VariantOptions)[SIZE_OPTION_NAME_UK]
      if (size && family.seen.includes(size)) {
        total += v.quantity
        continue
      }
      if (size) stock[size] = v.quantity
      outdated.push(v.id)
    }
    if (outdated.length > 0) {
      const rows = inArray(productVariants.id, outdated)
      if (family) await tx.update(productVariants).set({ quantity: 0, isInStock: false }).where(rows)
      else await tx.delete(productVariants).where(rows)
    }
    if (variants.length > 0) {
      await tx
        .update(products)
        .set({
          quantity: total,
          ...(family
            ? { isInStock: total > 0, stockStatus: total > 0 ? 'В наявності' : 'Немає в наявності' }
            : {}),
        })
        .where(eq(products.id, productId))
    }
    return stock
  })
}

/**
 * Adds one size (from a standalone Prom listing) onto an already-imported
 * canonical product, then retires the duplicate row if this listing was
 * imported as its own product on an earlier run.
 *
 * The whole read-modify-write runs in ONE transaction with the product row
 * locked (SELECT ... FOR UPDATE): two workers merging different sizes into
 * the same product used to read the same options, append their own size in
 * memory, and UPDATE — last writer wins, silently dropping the sibling
 * size while its productVariants row still existed.
 */
async function mergeSizeIntoProduct(opts: {
  productId: number
  size: string
  inStock: boolean
  price: string
  oldPrice: string | null
  /** Stock this size had before the task started. */
  stock?: number
  duplicateProductId?: number
}) {
  await db.transaction(async (tx) => {
    const [row] = await tx
      .select({ options: products.options })
      .from(products)
      .where(eq(products.id, opts.productId))
      .for('update')
      .limit(1)
    if (!row) return
    const options: ProductOption[] = Array.isArray(row.options) ? [...(row.options as ProductOption[])] : []
    let sizeOpt = options.find(
      (o) => SIZE_AXIS_NAMES.some((n) => o.name.toLowerCase().includes(n)) && !NON_CHOICE_AXIS.test(o.name),
    )
    if (!sizeOpt) {
      sizeOpt = { name: SIZE_OPTION_NAME_UK, type: 'text', values: [] }
      options.push(sizeOpt)
    }
    if (!sizeOpt.values.includes(opts.size)) sizeOpt.values = [...sizeOpt.values, opts.size]
    const existingVars = await tx
      .select({ id: productVariants.id, options: productVariants.options, quantity: productVariants.quantity })
      .from(productVariants)
      .where(eq(productVariants.productId, opts.productId))
    const already = existingVars.find((v) => {
      const o = (v.options ?? {}) as Record<string, string>
      return o[sizeOpt!.name] === opts.size
    })
    const quantity = opts.inStock ? Math.max(1, opts.stock ?? already?.quantity ?? 0) : 0
    const fresh = { price: opts.price, oldPrice: opts.oldPrice, quantity, isInStock: opts.inStock }
    if (already) {
      await tx.update(productVariants).set(fresh).where(eq(productVariants.id, already.id))
    } else {
      await tx.insert(productVariants).values({
        productId: opts.productId,
        options: { [sizeOpt.name]: opts.size },
        ...fresh,
        sortOrder: existingVars.length,
      })
    }
    const total = existingVars.reduce((n, v) => n + (v.id === already?.id ? 0 : v.quantity), quantity)
    const anyInStock = total > 0
    await tx
      .update(products)
      .set({
        options,
        sizes: sizesFromOptions(options),
        variantsEnabled: true,
        isInStock: anyInStock,
        quantity: total,
        stockStatus: anyInStock ? 'В наявності' : 'Немає в наявності',
      })
      .where(eq(products.id, opts.productId))
    if (opts.duplicateProductId && opts.duplicateProductId !== opts.productId) {
      await tx
        .update(products)
        .set({ deletedAt: new Date() })
        .where(and(eq(products.id, opts.duplicateProductId), isNull(products.deletedAt)))
    }
  })
}

/**
 * The product that already holds the sizes of this listing. Only its main
 * listing keeps a prom_id, so the others are recognised by the shared name.
 */
async function findSizeFamily(name: string, promId: number) {
  if (!name) return null
  const rows = await db
    .select({ id: products.id, promId: products.promId, options: products.options })
    .from(products)
    .where(
      and(
        eq(products.nameUk, name),
        isNull(products.deletedAt),
        isNotNull(products.promId),
        ne(products.promId, promId),
        eq(products.variantsEnabled, true),
      ),
    )
    .orderBy(products.id)
    .limit(5)
  for (const row of rows) {
    const axis = (Array.isArray(row.options) ? (row.options as ProductOption[]) : []).find(
      (o) => o.name === SIZE_OPTION_NAME_UK,
    )
    if (axis) return { productId: row.id, promId: Number(row.promId), sizes: axis.values }
  }
  return null
}

/** Processes the next small batch of a Prom.ua import job. Call repeatedly until `done: true`. */
export async function continuePromImport(taskId: number) {
  await assertWritePermission('import')
  if (!Number.isInteger(taskId) || taskId < 1) {
    return { success: false as const, error: 'Задача импорта не найдена' }
  }
  // One worker per task. A second tab on the same task would take the batch in
  // progress for one left by a crash and import the same products twice.
  // The lock dies with its session, so a real crash still frees the task.
  const lock = await tryAdvisoryLock(PROM_IMPORT_TASK_LOCK_NS, String(taskId))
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
  // Atomic claim: two parallel polls used to read the same pending slice,
  // import the same products twice, then overwrite each other's state.
  // Lock the row, peel off this batch, write the remainder, then release —
  // FOR UPDATE only holds for the duration of this transaction.
  const client = await pool.connect()
  let batch: PromListItem[] = []
  let rest: PromListItem[] = []
  let state: PromImportState
  let processedBase = 0
  let successBase = 0
  let failedBase = 0
  let totalItems = 0
  try {
    await client.query('BEGIN')
    const claimed = await client.query<{
      processed_items: number | null
      success_items: number | null
      failed_items: number | null
      total_items: number | null
      state: PromImportState | null
    }>(
      `SELECT processed_items, success_items, failed_items, total_items, state
         FROM import_tasks
        WHERE id = $1
          AND source_type = 'prom'
          AND status = 'processing'
        FOR UPDATE SKIP LOCKED`,
      [taskId],
    )
    const row = claimed.rows[0]
    if (!row) {
      await client.query('ROLLBACK')
      const [existing] = await db.select().from(importTasks).where(eq(importTasks.id, taskId)).limit(1)
      if (!existing || existing.sourceType !== 'prom') {
        return { success: false as const, error: 'Задача импорта не найдена' }
      }
      if (existing.status !== 'processing') {
        return { success: true as const, done: true, processed: existing.processedItems ?? 0, total: existing.totalItems ?? 0 }
      }
      return { success: true as const, done: false, processed: existing.processedItems ?? 0, total: existing.totalItems ?? 0 }
    }
    if (!row.state || !Array.isArray(row.state.pending)) {
      await client.query('ROLLBACK')
      return { success: false as const, error: 'Повреждённое состояние задачи импорта' }
    }
    state = row.state
    // BUGFIX: crash recovery. The claim below commits before the batch is
    // processed, so a worker that dies mid-batch (tab closed, deploy, OOM)
    // used to lose those items forever — they were neither in `pending` nor
    // counted. Keep the claimed batch in state.processing; a leftover from a
    // dead worker is re-queued at the front on the next claim. Re-import is
    // idempotent (matches by promId/SKU, updates in place), so reprocessing
    // is safe.
    const leftover = Array.isArray(state.processing) ? (state.processing as PromListItem[]) : []
    const queue = [...leftover, ...state.pending]
    batch = queue.slice(0, BATCH_SIZE)
    rest = queue.slice(BATCH_SIZE)
    processedBase = row.processed_items ?? 0
    successBase = row.success_items ?? 0
    failedBase = row.failed_items ?? 0
    totalItems = row.total_items ?? 0
    await client.query(
      `UPDATE import_tasks SET state = $2, updated_at = NOW() WHERE id = $1`,
      [taskId, { ...state, pending: rest, processing: batch }],
    )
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
  // Non-fatal hygiene flags (e.g. title/body capacity contradiction): the
  // product still imports, but the warning lands in the task log for review.
  const warnings: string[] = []

  for (const item of batch) {
    try {
      // Speedup: check if product already exists BEFORE fetching from Prom.ua.
      // Existing products skip the RU page — halves requests — once their
      // Russian name came: the first time Prom.ua may not have answered.
      const [alreadyExists] = await db
        .select({ nameUk: products.nameUk, nameRu: products.nameRu })
        .from(products)
        .where(and(eq(products.promId, item.id), isNull(products.deletedAt)))
        .limit(1)
      // When skipExisting is on, don't re-fetch or re-process products
      // already in the catalog — count them as skipped, not successful.
      if (state.skipExisting && alreadyExists) {
        skipped++
        continue
      }
      // Same politeness delay as the discovery loop / original scrape script.
      await new Promise((r) => setTimeout(r, 400))
      const hasRussian = Boolean(alreadyExists?.nameRu) && alreadyExists.nameRu !== alreadyExists.nameUk
      const detailed = await fetchProductDetailed(state.origin, item, hasRussian)
      if (!detailed.ok) {
        throw new Error(`не вдалося завантажити сторінку товару (${detailed.reason}: ${detailed.url})`)
      }
      const p = detailed.product
      if (p.price == null) throw new Error('немає ціни')

      // Prom.ua listings are frequently written in Russian or mixed language.
      // Fix unambiguous standalone Russian words in the Ukrainian description
      // at import time instead of scrubbing the catalog by hand afterwards.
      // Specs themselves are never auto-changed: a title/body capacity
      // contradiction is only flagged for human review.
      if (p.descriptionUk) {
        p.descriptionUk = cleanUkrainianDescription(p.descriptionUk).html
        const mismatch = findCapacityMismatch(p.nameUk, p.descriptionUk)
        if (mismatch) {
          warnings.push(
            `⚠ ${item.urlText}: ємність у назві ${mismatch.titleMah} мА·год, а в описі — ${mismatch.bodyMah.join(', ')}`,
          )
        }
      }

      // Some Prom.ua shops publish each size/color choice as its own
      // standalone product page instead of one page with a selector —
      // ProductVariationQuery still lists every sibling's promId in
      // `variationItems`, which is exactly the family buildVariants() below
      // turns into this product's options/variants. Without this check we
      // imported every sibling page as its own separate product (three
      // "identical shirt, different size" entries cluttering the catalog
      // and each other's "Похожие товары"). The lowest promId in the family
      // is always the base listing (no size suffix in its name) in every
      // case observed so far, so it's used as the one canonical product;
      // siblings are skipped entirely — the canonical page's own fetch
      // already captured their size/stock via variationItems.
      const family = [item.id, ...p.variationItems.map((v) => v.promId)]
      const canonicalId = Math.min(...family)
      if (family.length > 1 && canonicalId !== item.id) {
        skipped++
        continue
      }

      const leafCatId = p.breadcrumbsUk.length
        ? await ensureCategoryPath(p.breadcrumbsUk, p.breadcrumbsRu)
        : null

      const sku = p.sku?.trim() || null
      // Prom.ua listing pages don't always show a SKU, so matching on SKU
      // alone missed products that had none — every re-import silently
      // inserted a fresh duplicate for them instead of updating the
      // existing row. item.id (the numeric id in the Prom.ua product URL)
      // is always present, so it's tried first and is the reliable key;
      // SKU is kept as a fallback for rows imported before this field
      // existed.
      const existing = await db
        .select({ ...existingColumns })
        .from(products)
        .where(and(eq(products.promId, item.id), isNull(products.deletedAt)))
        .limit(1)
      const matchedByPromId = existing.length > 0
      if (existing.length === 0 && sku) {
        const bySku = await db
          .select({ ...existingColumns })
          .from(products)
          .where(and(eq(products.sku, sku), isNull(products.deletedAt)))
          .limit(1)
        existing.push(...bySku)
      }
      // BUGFIX: soft-deleted products (in trash) still hold their unique slug.
      // Re-importing them did INSERT instead of UPDATE → duplicate key error.
      // The update path below restores the trashed row (deletedAt: null).
      if (existing.length === 0) {
        const [trashed] = await db
          .select({ ...existingColumns })
          .from(products)
          .where(eq(products.promId, item.id))
          .limit(1)
        if (trashed) existing.push(trashed)
      }

      // Standalone Prom listings that only differ by a size range in the
      // title ("Ролики 29-33" / "Ролики 34-37") are not linked via
      // ProductVariationQuery. Fold them into one product with a size axis
      // so the storefront shows «Обрати розмір» instead of two cards.
      const sizeFamilies = (state.sizeFamilies ??= {})
      const sizeHint = sizeHintFromListing(p.nameUk, p.nameRu, item.urlText)
      if (sizeHint && p.variationItems.length === 0) {
        const key = familyKeyFromParts(sizeHint.base)
        let family: SizeFamilyState | undefined = sizeFamilies[key]
        if (!family && !matchedByPromId) {
          const found = await findSizeFamily(stripSizeSuffix(p.nameUk, sizeHint.size), item.id)
          if (found) {
            if (state.skipExisting && found.sizes.includes(sizeHint.size)) {
              skipped++
              continue
            }
            family = { ...found, size: sizeHint.size, inStock: p.inStock, merged: true }
          }
        }
        // The main listing of the family goes through the full update below.
        const isMain = matchedByPromId && existing[0].id === family?.productId
        if (family?.productId && !isMain) {
          await mergeSizeIntoProduct({
            productId: family.productId,
            size: sizeHint.size,
            inStock: p.inStock,
            price: String(p.price ?? 0),
            oldPrice: p.oldPrice != null ? String(p.oldPrice) : null,
            stock: family.stock?.[sizeHint.size],
            duplicateProductId: existing[0]?.id,
          })
          sizeFamilies[key] = {
            ...family,
            merged: true,
            seen: [...(family.seen ?? []), sizeHint.size],
          }
          success++
          continue
        }
      }

      // Every product needs a working `/product/<slug>` URL — without one,
      // the storefront falls back to the numeric id (see getShopProducts in
      // lib/shop/queries.ts) and the product detail page's legacy-numeric-id
      // redirect immediately bounces back to that same numeric "slug",
      // looping forever instead of showing the page. Re-imports keep the
      // existing slug (so published links/SEO never change); only a
      // genuinely new product or a pre-existing row that never got one
      // generates a fresh slug here.
      const slug =
        existing.length > 0 && existing[0].slug
          ? existing[0].slug
          : await generateUniqueSlug(p.nameUk || p.nameRu || sku || `prom-${item.id}`, item.id, existing[0]?.id)

      // A product with a size/color choice is only "out of stock" if every
      // choice is — otherwise it showed as unavailable just because the one
      // size/color Prom.ua happened to serve us was sold out (see the
      // buildVariants comment).
      let { options, variants, anyInStock } = buildVariants(item.id, p.inStock, p.attributesUk, p.variationItems)
      const familyKey = sizeHint && p.variationItems.length === 0 ? familyKeyFromParts(sizeHint.base) : null
      const oneSizePerListing = sizeHint !== null && familyKey !== null && variants.length === 0
      if (oneSizePerListing) {
        const known = (Array.isArray(existing[0]?.options) ? (existing[0].options as ProductOption[]) : []).find(
          (o) => o.name === SIZE_OPTION_NAME_UK,
        )
        const values = [...new Set([...(known?.values ?? []), sizeHint.size])]
        options = [{ name: SIZE_OPTION_NAME_UK, type: 'text', values }]
        variants = [{ options: { [SIZE_OPTION_NAME_UK]: sizeHint.size }, isInStock: p.inStock, sortOrder: 0 }]
        anyInStock = p.inStock
        p.nameUk = stripSizeSuffix(p.nameUk, sizeHint.size)
        p.nameRu = stripSizeSuffix(p.nameRu, sizeHint.size)
      }
      const isInStock = anyInStock

      // Download images to local /uploads — remote URLs are never stored.
      // A re-import keeps the current photos when any download failed: a
      // network hiccup must not leave a product without its pictures.
      const current = existing[0]
      const oldImages = Array.isArray(current?.images) ? (current.images as string[]) : []
      const downloaded = await downloadImagesLocally(p.images || [], oldImages)
      const keepPhotos =
        downloaded.length < Math.max(1, (p.images || []).length) && (oldImages.length > 0 || Boolean(current?.image))
      const localImages = keepPhotos ? oldImages : [...new Set(downloaded)]

      // A re-import skips the Russian page, so its Russian texts are only
      // Ukrainian copies: they fill empty fields and never replace a translation.
      const ru = (fresh: string, stored: string | null | undefined) =>
        (p.hasRu ? fresh : stored || fresh) || null

      const values = {
        deletedAt: null,
        nameUk: p.nameUk.slice(0, 255) || null,
        nameRu: ru(p.nameRu.slice(0, 255), current?.nameRu),
        // The Merchant feed title is filled from the name only when the
        // product has none yet — a title edited by hand in admin must
        // survive re-imports.
        feedTitleUk: existing[0]?.feedTitleUk || trimFeedTitle(p.nameUk),
        feedTitleRu:
          current?.feedTitleRu && current.feedTitleRu !== current.feedTitleUk ? current.feedTitleRu : trimFeedTitle(p.nameRu),
        slug,
        descriptionUk: p.descriptionUk || null,
        descriptionRu: ru(p.descriptionRu, current?.descriptionRu),
        // Prom.ua's own auto-generated SEO title/description for this
        // listing (scraped from the page's <head>, see extractHeadMeta in
        // lib/prom-import/scraper.ts) — previously left null for every
        // imported product, so imported listings had no SEO text at all.
        // metaTitleUk/Ru are varchar(255) — Prom's rendered <title> includes
        // price/seller/marketplace suffixes and can run past that.
        metaTitleUk: p.metaTitleUk ? p.metaTitleUk.slice(0, 255) : null,
        metaTitleRu: ru(p.metaTitleRu.slice(0, 255), current?.metaTitleRu),
        metaDescriptionUk: p.metaDescriptionUk || null,
        metaDescriptionRu: ru(p.metaDescriptionRu, current?.metaDescriptionRu),
        sku,
        promId: item.id,
        price: String(p.price ?? 0),
        oldPrice: p.oldPrice != null ? String(p.oldPrice) : null,
        currency: 'UAH',
        // Prom.ua doesn't expose exact stock counts, only in-stock/out-of-stock,
        // so 1 (not a made-up large number) is the honest quantity per variant.
        // A real count entered in the admin panel survives a re-import.
        quantity: !isInStock
          ? 0
          : variants.length > 0
            ? 1 // saveVariants sets the sum
            : Math.max(1, current?.quantity ?? 0),
        stockStatus: isInStock ? 'В наявності' : 'Немає в наявності',
        isInStock,
        image: keepPhotos ? (current?.image ?? localImages[0]) : localImages[0] || null,
        images: localImages,
        options,
        sizes: sizesFromOptions(options),
        variantsEnabled: variants.length > 0,
      }

      let productId: number
      if (existing.length > 0) {
        productId = existing[0].id
        if (existing[0].slug) {
          await db.update(products).set(values).where(eq(products.id, productId))
        } else {
          // Self-heal: this row never got a slug, so `values.slug` is
          // freshly generated and can still race another import of a
          // same-name product (23505) — retry the whole UPDATE in a fresh
          // transaction with a bumped suffix, same as createProduct.
          await withSlugRetry(slug, async (candidate) => {
            await withDbClient(async (client) => {
              const tx = dbForClient(client)
              await tx.update(products).set({ ...values, slug: candidate }).where(eq(products.id, productId))
            })
          })
        }
        // Re-imports refresh characteristics/variants from the source
        // rather than appending duplicates.
        await db.delete(productCharacteristics).where(eq(productCharacteristics.productId, productId))
      } else {
        try {
          // The pool-checked slug can still collide with a concurrent
          // import of a same-name product — retry the whole INSERT in a
          // fresh transaction with a bumped suffix instead of failing the
          // row (a failed INSERT aborts its transaction, so the retry can
          // never reuse it).
          const { result } = await withSlugRetry(slug, async (candidate) => {
            return withDbClient(async (client) => {
              const tx = dbForClient(client)
              const insertedRows: { id: number }[] = await tx
                .insert(products)
                .values({ ...values, slug: candidate })
                .returning({ id: products.id })
              return insertedRows[0].id
            })
          })
          productId = result
        } catch (dbError) {
          const msg = dbError instanceof Error ? dbError.message : String(dbError)
          throw new Error(`DB insert failed for "${p.nameUk}" (promId ${item.id}, slug "${slug}"): ${msg}`)
        }
      }

      const seen = (familyKey && sizeFamilies[familyKey]?.seen) || []
      const stock = await saveVariants(
        productId,
        variants,
        values.price,
        values.oldPrice,
        oneSizePerListing ? { seen } : undefined,
      )

      if (sizeHint && familyKey) {
        sizeFamilies[familyKey] = {
          productId,
          promId: item.id,
          size: sizeHint.size,
          inStock: isInStock,
          merged: Boolean(sizeFamilies[familyKey]?.merged),
          seen: [...seen, sizeHint.size],
          stock,
        }
      }

      if (leafCatId) {
        const linked: { id: number }[] = await db
          .select({ id: productCategory.id })
          .from(productCategory)
          .where(and(eq(productCategory.productId, productId), eq(productCategory.categoryId, leafCatId)))
          .limit(1)
        if (linked.length === 0) {
          await db.insert(productCategory).values({ productId, categoryId: leafCatId })
        }
      }

      let order = 0
      for (const attr of p.attributesUk) {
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
      const msg =
        e instanceof Error && !('code' in e) ? e.message.slice(0, 200) : 'помилка збереження'
      if (e instanceof Error && 'code' in e) console.error('[prom-import] item failed:', e)
      errors.push(`${item.urlText}: ${msg}`)
    }
  }

  // The claim transaction already removed this batch from `state.pending`.
  // Never write `{...state, pending: rest}` here: another worker may have
  // claimed the next batch while this one was scraping, and that stale
  // snapshot would put the other batch back into `pending`.
  //
  // Increment counters in SQL and merge size-family additions into the live
  // JSON state. The UPDATE is atomic, so parallel polls cannot lose counters
  // or resurrect already-claimed products. `processing` loses ONLY this
  // worker's batch ids (array subtraction against the live row) — a blind
  // wipe would drop another in-flight worker's crash-recovery marker, and
  // if that worker then died its batch would be in neither `pending` nor
  // `processing` and lost forever. The job completes only when nothing is
  // pending AND nothing is still in flight, so a worker that finishes
  // while another holds the last batch does not flip the task to
  // 'completed' under it.
  // Warnings (hygiene flags) and errors share the task's error_log; warnings
  // are prefixed with ⚠ so they read as "review me", not "failed".
  //
  // The CASE keeps entries without a numeric id instead of dropping them
  // on a cast error, and `<> ALL` keeps entries whose id is not in this
  // batch (vacuously true for an empty batch).
  const removeOwnBatchFromProcessing = `(
    SELECT COALESCE(jsonb_agg(elem), '[]'::jsonb)
      FROM jsonb_array_elements(COALESCE(state->'processing', '[]'::jsonb)) AS elem
     WHERE CASE
       WHEN (elem->>'id') ~ '^[0-9]+$' THEN (elem->>'id')::int <> ALL($7::int[])
       ELSE true
     END
  )`
  const newLog = [...warnings, ...errors].join('\n') || null
  const updated = await pool.query<{
    status: 'processing' | 'completed'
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
            state = jsonb_set(
              jsonb_set(
                COALESCE(state, '{}'::jsonb),
                '{sizeFamilies}',
                COALESCE(state->'sizeFamilies', '{}'::jsonb) || $6::jsonb,
                true
              ),
              '{processing}',
              ${removeOwnBatchFromProcessing},
              true
            ),
            status = CASE
              WHEN jsonb_array_length(COALESCE(state->'pending', '[]'::jsonb)) = 0
               AND jsonb_array_length(${removeOwnBatchFromProcessing}) = 0
                THEN 'completed'
              ELSE 'processing'
            END,
            completed_at = CASE
              WHEN jsonb_array_length(COALESCE(state->'pending', '[]'::jsonb)) = 0
               AND jsonb_array_length(${removeOwnBatchFromProcessing}) = 0
                THEN NOW()
              ELSE NULL
            END,
            updated_at = NOW()
      WHERE id = $1
      RETURNING status, processed_items, success_items, failed_items`,
    [taskId, batch.length, success, failed, newLog, JSON.stringify(state.sizeFamilies ?? {}), batch.map((b) => b.id)],
  )
  const result = updated.rows[0]
  const done = result?.status === 'completed'
  const processedItems = result?.processed_items ?? processedBase + batch.length
  const successItems = result?.success_items ?? successBase + success
  const failedItems = result?.failed_items ?? failedBase + failed

  if (done) {
    revalidatePath('/admin/products')
    revalidatePath('/admin/import')
    revalidatePath('/', 'layout')
  }

  return { success: true as const, done, processed: processedItems, total: totalItems, success_count: successItems, failed_count: failedItems }
}

/** Prom.ua import jobs left mid-way (e.g. tab closed) so the UI can offer a "Продолжить" button. */
export async function getUnfinishedPromImports() {
  await assertPermission('import')
  return db
    .select()
    .from(importTasks)
    .where(and(eq(importTasks.sourceType, 'prom'), eq(importTasks.status, 'processing')))
    .orderBy(desc(importTasks.createdAt))
    .limit(10)
}
