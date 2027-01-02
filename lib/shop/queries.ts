import { preorderTerm } from '@/lib/shop/preorder'
import { toRowId } from '@/lib/shop/row-id'
import 'server-only'
import { unstable_cache } from 'next/cache'
import { singleFlight } from '@/lib/cache/single-flight'
import { and, asc, desc, eq, gt, ilike, inArray, isNotNull, isNull, lte, ne, notInArray, or, sql, type SQL } from 'drizzle-orm'
import type { Locale } from '@/lib/i18n/config'
import { sanitizeSearch } from '@/lib/api/helpers'
import { searchTokens, type CharFilter, type CatalogFacet, type CatalogFacetValue, FURNITURE_KEYS } from '@/lib/shop/catalog-search'
import { productDimensions, sideLabel, sideOfFacet, SIZE_RANGES, SIZE_SIDES, sizeRange, type Dimensions } from '@/lib/shop/dimensions'
import { REVIEWS_SHOWN } from '@/lib/shop/review-summary'
import { DEMO_SLUGS } from '@/lib/demo-catalog'
import { variantSkuMatches } from '@/lib/products/variant-sku-match'
import { normalizeCatalogPaging } from '@/lib/shop/catalog-paging'
import { db } from '@/lib/db'
import {
  products,
  productVariants,
  categories,
  productCategory,
  productCharacteristics,
  productReviews,
  productQuestions,
  deliveryMethods,
  paymentMethods,
  paymentGateways,
  promotions,
  productGroupItems,
  articles,
  pages,
  orders,
  orderItems,
} from '@/lib/db/schema'
import type { ProductOption, VariantOptions } from '@/lib/db/schema'
import { galleryMediaPath, galleryMediaPathList, promMediaPath, promMediaPathList } from '@/lib/shop/own-image-url'
import { realPurchaseCountSql } from '@/lib/shop/purchase-count'
import { saleUnit } from '@/lib/shop/format'
import { decodeHtmlEntities } from '@/lib/html-entities'
import { getStorefrontQueryTtl } from '@/lib/shop/storefront-ttl'

export type { ProductOption, VariantOptions } from '@/lib/db/schema'

/**
 * Cache tags for storefront reads. Admin mutations call `revalidateStorefront()`
 * (see lib/shop/cache.ts) to bust these instantly; otherwise cached entries
 * self-refresh after the storefront TTL (60s, or 1h when the admin enables
 * weak-VPS cache). Admin mutations still bust tags immediately.
 */
export const CACHE_TAGS = {
  catalog: 'shop:catalog',
  categories: 'shop:categories',
  product: (id: number) => `shop:product:${id}`,
  reviews: 'shop:reviews',
  checkout: 'shop:checkout',
}
async function cachedQuery<T>(key: string[], tags: string[], fn: () => Promise<T> | T): Promise<T> {
  const ttl = await getStorefrontQueryTtl()
  const cacheKey = [...key, `ttl:${ttl}`]
  // Single-flight the recompute: when the TTL expires under load, concurrent
  // requests share one DB round-trip instead of stampeding the pool.
  return unstable_cache(() => singleFlight(cacheKey.join('|'), async () => fn()), cacheKey, {
    tags,
    revalidate: ttl,
  })()
}

/** LIKE pattern; `%`/`_` in the query are treated as literals. */
function likePattern(token: string): string {
  return `%${token.replace(/[%_\\]/g, '')}%`
}

/**
 * Full-text search needs at least this many characters to be useful;
 * shorter queries (e.g. "24") keep the legacy ILIKE matching.
 */
const FULLTEXT_MIN_QUERY_LENGTH = 3

/**
 * Strip websearch_to_tsquery operators from the query. Without this,
 * "ABC-123" becomes `'abc' & !'123'` (hyphen = NOT) and never matches —
 * SKUs with hyphens are unfindable. All values stay bound parameters.
 */
function tsQueryText(q: string): string {
  return q.replace(/[-!&|():*]/g, ' ').replace(/\s+/g, ' ').trim()
}

/**
 * to_tsquery text that matches words by their beginning, so results appear
 * while the shopper is still typing ("крос" finds "Кросівки"). Longer Cyrillic
 * words also lose a vowel ending: "кабелі" finds "Кабель". Only letters and
 * digits get through, so the text is always a valid tsquery.
 */
export function prefixTsQuery(q: string): string {
  return (q.toLowerCase().match(/[\p{L}\d]+/gu) ?? [])
    .map((word) => {
      const stem = /^\p{Script=Cyrillic}{5,}$/u.test(word) ? word.replace(/[аеєиіїйоуюяьыэё]{1,2}$/u, '') : word
      return `${stem.length >= 4 ? stem : word}:*`
    })
    .join(' & ')
}

/**
 * Name, SKU, barcode, option JSON, and Prom characteristics — the legacy
 * ILIKE matcher, kept verbatim for short queries (<3 chars) where
 * full-text search is useless. Each token must match at least one of those
 * fields (AND across tokens).
 */
function legacyProductSearchCondition(search: string): SQL | undefined {
  const tokens = searchTokens(search)
  if (tokens.length === 0) return undefined
  const parts = tokens.map((token) => {
    const s = likePattern(token)
    return or(
      ilike(products.nameRu, s),
      ilike(products.nameUk, s),
      ilike(products.sku, s),
      ilike(products.barcode, s),
      variantSkuMatches(s),
      sql`CAST(${products.options} AS text) ILIKE ${s}`,
      sql`EXISTS (
        SELECT 1 FROM product_characteristics pc
        WHERE pc.product_id = ${products.id}
          AND (pc.value ILIKE ${s} OR pc.name ILIKE ${s})
      )`,
    )!
  })
  return parts.length === 1 ? parts[0] : and(...parts)
}

/**
 * Product search: full-text over products.search_vector
 * (websearch_to_tsquery('simple', q), ranked with ts_rank() — see
 * searchRelevanceOrder), word beginnings (prefixTsQuery) and a pg_trgm
 * word_similarity() fallback for typos. Barcode, option JSON and Prom
 * characteristics keep ILIKE matching — short structured values, not prose.
 * Queries shorter than 3 characters use the legacy ILIKE path above.
 */
export function productSearchCondition(search: string): SQL | undefined {
  const tokens = searchTokens(search)
  if (tokens.length === 0) return undefined
  const q = tokens.join(' ')
  if (q.length < FULLTEXT_MIN_QUERY_LENGTH) return legacyProductSearchCondition(search)
  const like = likePattern(q)
  const tsq = tsQueryText(q)
  const prefix = prefixTsQuery(q)
  return or(
    // Full-text hit — ranking is handled by searchRelevanceOrder() via ts_rank().
    // tsq has tsquery operators stripped so hyphenated SKUs don't become NOT queries.
    ...(tsq ? [sql`${products.searchVector} @@ websearch_to_tsquery('simple', ${tsq})`] : []),
    ...(prefix ? [sql`${products.searchVector} @@ to_tsquery('simple', ${prefix})`] : []),
    // Typo-tolerant fallback against the closest part of the name: similarity()
    // compares whole strings, so one word never matched a long product name.
    sql`word_similarity(${q}, coalesce(${products.nameUk}, '')) > 0.5`,
    sql`word_similarity(${q}, coalesce(${products.nameRu}, '')) > 0.5`,
    // SKU: exact-ish ILIKE so "ABC-123" finds the product even when the
    // tsquery path can't express the hyphen.
    ilike(products.sku, like),
    // Barcode / options JSON / characteristics: legacy ILIKE matching.
    ilike(products.barcode, like),
    variantSkuMatches(like),
    sql`CAST(${products.options} AS text) ILIKE ${like}`,
    sql`EXISTS (
      SELECT 1 FROM product_characteristics pc
      WHERE pc.product_id = ${products.id}
        AND (pc.value ILIKE ${like} OR pc.name ILIKE ${like})
    )`,
  )!
}


function characteristicFilterCondition(filters: CharFilter[] | undefined): SQL | undefined {
  if (!filters || filters.length === 0) return undefined
  const byName = new Map<string, string[]>()
  for (const f of filters) {
    const name = f.name.trim()
    const value = f.value.trim()
    if (!name || !value) continue
    const list = byName.get(name) ?? []
    list.push(value)
    byName.set(name, list)
  }
  const parts: SQL[] = []
  for (const [name, values] of byName) {
    // The value comes from the facet list as is: "42" must not match "420".
    const valueMatch = or(...values.map((v) => sql`lower(trim(pc.value)) = lower(${v})`))!
    parts.push(sql`EXISTS (
      SELECT 1 FROM product_characteristics pc
      WHERE pc.product_id = ${products.id}
        AND lower(trim(pc.name)) = lower(${name})
        AND ${valueMatch}
    )`)
  }
  return parts.length === 1 ? parts[0] : and(...parts)
}

/**
 * Relevance ordering for search results. Full-text queries are ranked with
 * ts_rank() (higher = more relevant — rows that matched only via the
 * trigram/ILIKE fallback score 0 and sink below real full-text hits).
 * Short queries keep the legacy CASE ordering. The sort direction is
 * embedded in the fragment, so callers must NOT wrap it in asc()/desc().
 */
export function searchRelevanceOrder(search: string): SQL {
  const tokens = searchTokens(search)
  const q = tokens.join(' ')
  if (q.length >= FULLTEXT_MIN_QUERY_LENGTH) {
    const tsq = tsQueryText(q)
    // A query of only operators (e.g. "---") yields no tsquery — rank by SKU/name instead.
    if (!tsq) {
      const pat = likePattern(q)
      return sql`CASE
        WHEN ${products.sku} ILIKE ${pat} THEN 0
        WHEN ${products.nameUk} ILIKE ${pat} OR ${products.nameRu} ILIKE ${pat} THEN 1
        ELSE 2
      END ASC`
    }
    // The vector mixes names with descriptions; a hit in the name comes first.
    const prefix = prefixTsQuery(q)
    if (!prefix) return sql`ts_rank(${products.searchVector}, websearch_to_tsquery('simple', ${tsq})) DESC`
    return sql`(to_tsvector('simple', coalesce(${products.nameUk}, '') || ' ' || coalesce(${products.nameRu}, '')) @@ to_tsquery('simple', ${prefix})) DESC,
      ts_rank(${products.searchVector}, to_tsquery('simple', ${prefix})) DESC`
  }
  const first = tokens[0] ? likePattern(tokens[0]) : ''
  return sql`CASE
    WHEN ${products.nameUk} ILIKE ${first} OR ${products.nameRu} ILIKE ${first} THEN 0
    WHEN ${products.sku} ILIKE ${first} THEN 1
    ELSE 2
  END ASC`
}

/** Root-ish category so inverters cluster separately from rollers on page 1. */
const categoryClusterSql = sql`COALESCE(
  (
    SELECT COALESCE(parent.parent_id, parent.id, leaf.id)
    FROM product_category pc
    INNER JOIN categories leaf ON leaf.id = pc.category_id
    LEFT JOIN categories parent ON parent.id = leaf.parent_id
    WHERE pc.product_id = ${products.id}
    ORDER BY leaf.sort_order ASC, leaf.id ASC
    LIMIT 1
  ),
  2147483647
)`

export type ProductVariant = {
  id: number
  options: VariantOptions
  sku: string | null
  price: number
  oldPrice: number | null
  quantity: number
  inStock: boolean
  image: string | null
}

export type ShopProduct = {
  id: number
  name: string
  slug: string
  description: string | null
  /** Short title for the Google Merchant feed (null = use the product name). */
  feedTitle: string | null
  price: number
  /** The price is the lowest one: sizes cost differently, or the admin has switched "from" on. */
  priceFrom?: boolean
  /** What the price is for, when it is not a piece. */
  unit?: string | null
  oldPrice: number | null
  currency: string
  quantity: number
  inStock: boolean
  stockStatus: string | null
  image: string | null
  images: string[]
  sizes: string[]
  options: ProductOption[]
  variants: ProductVariant[]
  /** Whether the admin has turned on variant-based pricing/stock for this product. */
  variantsEnabled: boolean
  isPopular: boolean
  sku: string | null
  barcode: string | null
  /** Parcel weight in kg (products.weight). */
  weight: number | null
  metaTitle: string | null
  metaDescription: string | null
  /** Displayed purchase count: derived from real orders at read time
   * (see lib/shop/purchase-count.ts) — cancelled, unpaid-pending and
   * refunded orders never count. The admin-set boost is sort-only and is
   * never added to this number. */
  purchasedCount: number
  /** Admin-set marketing status while quantity is 0 — see schema.ts for details. */
  availabilityMode: 'default' | 'coming_soon' | 'preorder'
  /** True when quantity is 0 but the admin marked it "coming soon" (visible, not purchasable). */
  isComingSoon: boolean
  /** Own days to make the product to order; null = the term of the shop. */
  preorderDays: number | null
  /** True when quantity is 0 but the admin enabled pre-orders (visible, purchasable). */
  isPreorder: boolean
  /**
   * Best active automatic-promotion percentage for this product (3.4.103).
   * The discount is applied at checkout, never to the displayed price — so
   * this is only ever a badge, never a struck-through price. Null when no
   * percentage promotion targets the product.
   */
  promoDiscountPct?: number | null
  /** True when an active fixed-amount automatic promotion targets this product. */
  promoFixed?: boolean
  /**
   * Listing cards strip options/variants to keep the payload small. This flag
   * is computed before that strip: true only when the shopper must pick among
   * more than one variant. A single "34-37" range is not a choice.
   */
  needsSizeChoice?: boolean
}

/**
 * SQL predicate for a plain "no stock" product: quantity is 0 (or
 * isInStock is false) and the admin hasn't marked it coming-soon/preorder.
 * These are the ones we hide from the homepage, exclude from the Google
 * Merchant feed entirely, and push to the very end of catalog/search
 * results.
 */
const plainOutOfStockSql = sql`(${products.isInStock} IS NOT TRUE OR ${products.quantity} <= 0) AND ${products.availabilityMode} = 'default'`

const SIZE_AXIS = /розмір|размер|size/i
const JUNK_SIZE = /маломір/i

// "Типорозмір акумулятора" (battery standard size, e.g. AA/AAA/C/D) is a
// compatibility spec, never a purchasable choice — Prom.ua lists it on
// every charger, and the import used to turn it into variants.
/** True for an option axis a shopper can actually choose (color, size, ...). */
const NON_CHOICE_AXIS = /типорозмір|типоразмер/i
export function isChoiceAxis(name: string): boolean {
  return !NON_CHOICE_AXIS.test(name)
}

function sizesFromOptions(options: ProductOption[]): string[] {
  const sizeOption = options.find((o) => SIZE_AXIS.test(o.name) && isChoiceAxis(o.name))
  return (sizeOption?.values ?? []).filter((v) => v.trim() && !JUNK_SIZE.test(v))
}

function sizesFromCharacteristics(chars: { name: string; value: string }[]): string[] {
  const out: string[] = []
  for (const c of chars) {
    if (!SIZE_AXIS.test(c.name) || !isChoiceAxis(c.name)) continue
    for (const part of c.value.split(/[,;/|]+/)) {
      const v = part.trim()
      if (v && !JUNK_SIZE.test(v)) out.push(v)
    }
  }
  return out
}

function sizesFromVariantRows(variants: ProductVariant[]): string[] {
  const out: string[] = []
  for (const v of variants) {
    for (const [key, val] of Object.entries(v.options ?? {})) {
      if (!val?.trim() || JUNK_SIZE.test(val)) continue
      if (!isChoiceAxis(key)) continue
      if (SIZE_AXIS.test(key) || SIZE_AXIS.test(val)) out.push(val.trim())
    }
  }
  return out
}

function uniqueSizes(...groups: string[][]): string[] {
  const seen = new Set<string>()
  const out: string[] = []
  for (const group of groups) {
    for (const v of group) {
      const key = v.toLocaleLowerCase()
      if (seen.has(key)) continue
      seen.add(key)
      out.push(v)
    }
  }
  return out
}

/** A preorder product sells every variant at zero stock, as checkout does. */
function purchasableVariants(product: ShopProduct, variants: ProductVariant[]): ProductVariant[] {
  return product.availabilityMode === 'preorder' ? variants.map((v) => ({ ...v, inStock: true })) : variants
}

/** Listing cards only look at `sizes` / `variantsEnabled`. Older Prom rows
 *  stored the axis on characteristics or variant keys instead. */
function applySizeFallbacks(
  product: ShopProduct,
  chars: { name: string; value: string }[] = [],
  variants: ProductVariant[] = [],
): ShopProduct {
  // Switched-off variants stay in the table but are not for sale: checkout
  // charges the product price, so the storefront must not show theirs.
  const active = product.variantsEnabled ? purchasableVariants(product, variants) : []
  // products.price is the cheapest variant of all; promise one that can be bought.
  const buyable = active.filter((v) => v.inStock && v.price > 0)
  const cheapest = buyable
    .reduce<ProductVariant | null>((best, v) => (best && best.price <= v.price ? best : v), null)
  return {
    ...product,
    // With sizes their own prices decide, not the switch of the product form.
    ...(active.length > 0 ? { priceFrom: buyable.some((v) => v.price !== buyable[0].price) } : {}),
    ...(cheapest && cheapest.price !== product.price ? { price: cheapest.price, oldPrice: cheapest.oldPrice } : {}),
    sizes: uniqueSizes(product.sizes, sizesFromCharacteristics(chars), sizesFromVariantRows(active)),
    variants: product.variants.length > 0 ? product.variants : active,
  }
}

async function withListingSizes(products: ShopProduct[]): Promise<ShopProduct[]> {
  if (products.length === 0) return products
  const ids = products.map((p) => p.id)
  const [charRows, variantRows] = await Promise.all([
    db
      .select({
        productId: productCharacteristics.productId,
        name: productCharacteristics.name,
        value: productCharacteristics.value,
      })
      .from(productCharacteristics)
      .where(inArray(productCharacteristics.productId, ids)),
    db.select().from(productVariants).where(inArray(productVariants.productId, ids)),
  ])
  const charsByProduct = new Map<number, { name: string; value: string }[]>()
  for (const c of charRows) {
    const arr = charsByProduct.get(c.productId) ?? []
    arr.push({ name: c.name, value: c.value })
    charsByProduct.set(c.productId, arr)
  }
  const variantsByProduct = new Map<number, ProductVariant[]>()
  for (const v of variantRows) {
    const arr = variantsByProduct.get(v.productId) ?? []
    arr.push(mapVariantRow(v))
    variantsByProduct.set(v.productId, arr)
  }
  return products.map((p) => applySizeFallbacks(p, charsByProduct.get(p.id) ?? [], variantsByProduct.get(p.id) ?? []))
}

function toStringArray(v: unknown): string[] {
  if (Array.isArray(v)) return v.filter((x): x is string => typeof x === 'string' && x.length > 0)
  if (typeof v === 'string' && v.trim().startsWith('[')) {
    try {
      const parsed = JSON.parse(v)
      return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : []
    } catch {
      return []
    }
  }
  return []
}

function toOptions(v: unknown): ProductOption[] {
  let arr: unknown = v
  if (typeof v === 'string' && v.trim().startsWith('[')) {
    try {
      arr = JSON.parse(v)
    } catch {
      return []
    }
  }
  if (!Array.isArray(arr)) return []
  return arr
    .filter((o): o is ProductOption => !!o && typeof o === 'object' && Array.isArray((o as ProductOption).values))
    .map((o) => ({
      name: String(o.name ?? ''),
      type: o.type === 'color' ? 'color' : 'text',
      values: o.values.filter((x): x is string => typeof x === 'string'),
      swatches: o.swatches && typeof o.swatches === 'object' ? o.swatches : undefined,
    }))
}

function toShopProduct(r: Record<string, unknown>): ShopProduct {
  const price = Number(r.price ?? 0)
  const oldPrice = r.old_price != null ? Number(r.old_price) : null
  const quantity = Number(r.quantity ?? 0)
  const gallery = toStringArray(r.images)
  // Variant options/prices only apply when the admin has explicitly enabled
  // them for this product — otherwise the base price/quantity are the source
  // of truth and any leftover variant rows are ignored on the storefront.
  const variantsEnabled = Boolean(r.variants_enabled)
  const isInStockFlag = Boolean(r.is_in_stock)
  const rawMode = (r.availability_mode as string) ?? 'default'
  const availabilityMode: ShopProduct['availabilityMode'] =
    rawMode === 'coming_soon' || rawMode === 'preorder' ? rawMode : 'default'
  const genuinelyOutOfStock = !isInStockFlag || quantity <= 0
  // Special modes only change anything once the product is actually out of
  // stock; a product that still has quantity is simply in stock regardless
  // of whatever mode is stored on it.
  const isComingSoon = genuinelyOutOfStock && availabilityMode === 'coming_soon'
  const isPreorder = genuinelyOutOfStock && availabilityMode === 'preorder'
  return {
    id: Number(r.id),
    name: decodeHtmlEntities((r.name as string) ?? 'Товар'),
    // Falls back to the numeric id only for rows created before the slug
    // column existed and not yet backfilled — see db/migrate.sql.
    slug: (r.slug as string) || `${r.id}`,
    description: (r.description as string) ?? null,
    feedTitle: ((r.feed_title as string) || '').trim() || null,
    price,
    priceFrom: Boolean(r.price_from),
    unit: saleUnit(r.unit as string | null),
    oldPrice: oldPrice && oldPrice > price ? oldPrice : null,
    currency: (r.currency as string) ?? 'UAH',
    quantity,
    // Pre-order products stay purchasable even at zero quantity; "coming
    // soon" and plain out-of-stock never are.
    inStock: !genuinelyOutOfStock || isPreorder,
    stockStatus: (r.stock_status as string) ?? null,
    image: promMediaPath((r.image as string) ?? null),
    images: promMediaPathList(gallery),
    sizes: (() => {
      const stored = toStringArray(r.sizes)
      if (stored.length > 0) return stored
      return sizesFromOptions(toOptions(r.options))
    })(),
    options: variantsEnabled ? toOptions(r.options).filter((o) => isChoiceAxis(o.name)) : [],
    variants: [],
    variantsEnabled,
    isPopular: Boolean(r.is_popular),
    sku: (r.sku as string) ?? null,
    barcode: (r.barcode as string) ?? null,
    weight: r.weight != null && r.weight !== '' ? Number(r.weight) : null,
    metaTitle: decodeHtmlEntities((r.meta_title as string) || '') || null,
    metaDescription: decodeHtmlEntities((r.meta_description as string) || '') || null,
    purchasedCount: Number(r.orders_count ?? 0),
    availabilityMode,
    preorderDays: preorderTerm(r.preorder_days),
    isComingSoon,
    isPreorder,
  }
}

/**
 * Slims a product down to what a listing card actually renders.
 *
 * Homepage/catalog grids are client components, so every field we keep is
 * serialized into the response twice (server markup + RSC flight data).
 * Descriptions, full galleries, option axes and variant rows are only needed
 * on the product page — keeping them in listings is what made the homepage
 * ship hundreds of kilobytes of HTML before the first scroll.
 */
export function listingNeedsSizeChoice(p: Pick<ShopProduct, 'variantsEnabled' | 'options' | 'variants'>): boolean {
  return (
    p.variantsEnabled &&
    p.options.some((o) => o.values.length > 1) &&
    p.variants.length > 1
  )
}

export function toListingCard(p: ShopProduct): ShopProduct {
  const hover = p.images.find((url) => url && url !== p.image)
  return {
    ...p,
    needsSizeChoice: listingNeedsSizeChoice(p),
    description: null,
    metaDescription: null,
    // One extra photo is enough: the card only ever shows a single hover image.
    images: hover ? [hover] : [],
    options: [],
    variants: [],
  }
}

function buildProductSelect(locale: Locale = 'uk') {
  const name =
    locale === 'ru'
      ? sql<string>`COALESCE(NULLIF(${products.nameRu}, ''), ${products.nameUk})`
      : sql<string>`COALESCE(NULLIF(${products.nameUk}, ''), ${products.nameRu})`
  const description =
    locale === 'ru'
      ? sql<string>`COALESCE(NULLIF(${products.descriptionRu}, ''), ${products.descriptionUk})`
      : sql<string>`COALESCE(NULLIF(${products.descriptionUk}, ''), ${products.descriptionRu})`
  const metaTitle =
    locale === 'ru'
      ? sql<string>`COALESCE(NULLIF(${products.metaTitleRu}, ''), ${products.metaTitleUk})`
      : sql<string>`COALESCE(NULLIF(${products.metaTitleUk}, ''), ${products.metaTitleRu})`
  const metaDescription =
    locale === 'ru'
      ? sql<string>`COALESCE(NULLIF(${products.metaDescriptionRu}, ''), ${products.metaDescriptionUk})`
      : sql<string>`COALESCE(NULLIF(${products.metaDescriptionUk}, ''), ${products.metaDescriptionRu})`
  // Short title for the Google Merchant feed — see lib/shop/feed-title.ts.
  // NULL/'' falls back to the product name in the feed builder.
  const feedTitle =
    locale === 'ru'
      ? sql<string>`COALESCE(NULLIF(${products.feedTitleRu}, ''), ${products.feedTitleUk})`
      : sql<string>`COALESCE(NULLIF(${products.feedTitleUk}, ''), ${products.feedTitleRu})`
  return {
    id: products.id,
    slug: products.slug,
    name,
    description,
    price: products.price,
    price_from: products.priceFrom,
    unit: products.unit,
    old_price: products.oldPrice,
    currency: products.currency,
    quantity: products.quantity,
    is_in_stock: products.isInStock,
    stock_status: products.stockStatus,
    availability_mode: products.availabilityMode,
    preorder_days: products.preorderDays,
    image: products.image,
    images: products.images,
    sizes: products.sizes,
    options: products.options,
    is_popular: products.isPopular,
    sku: products.sku,
    barcode: products.barcode,
    weight: products.weight,
    meta_title: metaTitle,
    meta_description: metaDescription,
    feed_title: feedTitle,
    // Honest purchase counter (fix #1): derived from real orders at read
    // time — NOT the stored products.orders_count, which fulfillment bumps
    // at order creation and nothing ever decrements (cancelled test orders
    // counted forever). The stored column still feeds the
    // ordersCount + purchasesBoost SORT below; only the displayed count is
    // derived. See lib/shop/purchase-count.ts.
    orders_count: realPurchaseCountSql(),
    purchases_boost: products.purchasesBoost,
    variants_enabled: products.variantsEnabled,
  }
}

const baseWhere = and(sql`${products.deletedAt} IS NULL`, eq(products.isVisible, true))
// Used by homepage widgets (popular/discounted/all-products) and the
// Google Merchant feed: never surface a plain out-of-stock product there,
// only "coming soon"/"preorder" ones or genuinely available stock.
const homeWhere = and(baseWhere, sql`NOT (${plainOutOfStockSql})`)

export type CatalogParams = {
  categoryId?: number
  search?: string
  sort?: 'popular' | 'price_asc' | 'price_desc' | 'new'
  minPrice?: number
  maxPrice?: number
  inStockOnly?: boolean
  discountOnly?: boolean
  /** Only products manually marked as popular in the admin center. */
  popularOnly?: boolean
  /**
   * Fully excludes plain out-of-stock products instead of just sorting them
   * last. Used by the homepage's "all products" widget; the catalog/search
   * page keeps them (sorted last) so shoppers can still find and track them.
   */
  hideOutOfStock?: boolean
  /** Prom characteristic facets, e.g. size / voltage / brand. */
  charFilters?: CharFilter[]
  /** Also offer the filters of a furniture shop (sizes, upholstery, doors). */
  furniture?: boolean
  page?: number
  perPage?: number
  locale?: Locale
}

export function getCatalogProducts(params: CatalogParams = {}) {
  return cachedQuery(['catalog', JSON.stringify(params)], [CACHE_TAGS.catalog], () => _getCatalogProducts(params))
}

/** Everything the shopper filtered by; null conditions mean nothing can match. */
async function catalogConditions(params: CatalogParams): Promise<{ conditions: (SQL | undefined)[] | null; popularFallback: boolean }> {
  const conditions: (SQL | undefined)[] = [params.hideOutOfStock ? homeWhere : baseWhere]

  const search = sanitizeSearch(params.search ?? '')
  const searchWhere = productSearchCondition(search)
  if (searchWhere) conditions.push(searchWhere)
  if (params.minPrice != null) conditions.push(sql`${products.price} >= ${params.minPrice}`)
  if (params.maxPrice != null) conditions.push(sql`${products.price} <= ${params.maxPrice}`)
  if (params.inStockOnly) {
    // Same rule as `inStock` in toShopProduct.
    conditions.push(
      sql`((${products.quantity} > 0 AND ${products.isInStock}) OR ${products.availabilityMode} = 'preorder')`,
    )
  }
  if (params.discountOnly) {
    // "Акції" is not only oldPrice cuts: a product targeted by a live
    // automatic discount gets its discount at checkout (see
    // findBestAutomaticDiscount), so it belongs on the promotions page even
    // when no oldPrice is set. Cart-level rules (min order, usage limit)
    // are enforced at checkout, not here.
    const oldPriceCond = sql`${products.oldPrice} IS NOT NULL AND ${products.oldPrice} > ${products.price}`
    const promos = await _getActiveAutoDiscounts()
    const { all, ids } = await resolvePromoTargetProductIds(promos)
    if (all) {
      // Some live promotion targets every product — the filter is a no-op.
    } else if (ids.size > 0) {
      conditions.push(or(oldPriceCond, inArray(products.id, [...ids])))
    } else {
      conditions.push(oldPriceCond)
    }
  }
  const charWhere = characteristicFilterCondition(params.charFilters?.filter((f) => !sideOfFacet(f.name)))
  if (charWhere) conditions.push(charWhere)
  const sizes = params.charFilters?.filter((f) => sideOfFacet(f.name)) ?? []
  if (sizes.length > 0) {
    const ids = [...(await readDimensions())].filter(([, own]) => hasSizes(own, sizes)).map(([id]) => id)
    if (ids.length === 0) return { conditions: null, popularFallback: false }
    conditions.push(inArray(products.id, ids))
  }

  // "Popular" is meant to be manually curated (admin center), but imports
  // (e.g. Prom.ua) never set this flag, so a strict filter here would leave
  // the "Популярные" link on the homepage pointing at an empty page even
  // though the homepage widget itself always shows something (it falls back
  // to newest products — see _getPopularProducts below). Mirror that same
  // fallback here so the two stay consistent: only apply the strict filter
  // if at least one product is actually marked popular.
  let popularFallback = false
  if (params.popularOnly) {
    const anyPopular = await db
      .select({ id: products.id })
      .from(products)
      .where(and(baseWhere, eq(products.isPopular, true)))
      .limit(1)
    if (anyPopular.length > 0) {
      conditions.push(eq(products.isPopular, true))
    } else {
      popularFallback = true
    }
  }

  let idFilter: number[] | null = null
  if (params.categoryId) {
    // A category page should also include products filed under any of its
    // descendant (sub)categories — the Prom.ua import (and manual category
    // creation) only ever attaches products to the leaf category of a
    // breadcrumb chain, so a parent category would otherwise always render
    // empty even though it visibly "contains" those products in the UI.
    const categoryIds = await getCategoryAndDescendantIds(params.categoryId)
    const rows = await db
      .select({ pid: productCategory.productId })
      .from(productCategory)
      .where(inArray(productCategory.categoryId, categoryIds))
    idFilter = rows.map((r) => r.pid)
    if (idFilter.length === 0) return { conditions: null, popularFallback }
    conditions.push(inArray(products.id, idFilter))
  }
  return { conditions, popularFallback }
}

async function _getCatalogProducts(params: CatalogParams = {}) {
  // The old Math.min(50, page) silently made every product past page 50
  // unreachable — requesting page 51 returned page 50's items again
  // (duplicates in "load more"). The ceiling is now 100, far above the real
  // page count, and normalizeCatalogPaging also rejects NaN/Infinity.
  const { page, perPage } = normalizeCatalogPaging(params.page, params.perPage)
  const productSelect = buildProductSelect(params.locale ?? 'uk')
  const { conditions, popularFallback } = await catalogConditions(params)
  if (!conditions) return { items: [], total: 0, page, perPage }
  const search = sanitizeSearch(params.search ?? '')
  const where = and(...conditions)
  // Plain out-of-stock items always sink to the bottom of the results,
  // whatever sort the shopper picked — "if you search, they're at the very
  // end, marked unavailable" rather than mixed in with buyable products.
  // "Coming soon"/"preorder" products are exempt: they're meant to stay
  // visible in their normal position.
  const outOfStockLast = asc(sql`CASE WHEN (${plainOutOfStockSql}) THEN 1 ELSE 0 END`)
  const primaryOrderBy =
    params.sort === 'price_asc'
      ? [asc(products.price)]
      : params.sort === 'price_desc'
        ? [desc(products.price)]
        : params.sort === 'new'
          ? [desc(products.createdAt)]
          : popularFallback
            ? [asc(categoryClusterSql), desc(products.createdAt)]
            : [
                asc(categoryClusterSql),
                desc(products.isPopular),
                desc(sql`${products.ordersCount} + ${products.purchasesBoost}`),
              ]
  const orderBy = [
    outOfStockLast,
    ...(search ? [searchRelevanceOrder(search)] : []),
    ...primaryOrderBy,
    // BUGFIX: deterministic tiebreaker. Sorts like `popular`
    // (ordersCount+purchasesBoost) or `new` (createdAt) tie constantly; without
    // a unique trailing key, "load more" pagination showed duplicates and
    // skipped products between pages.
    asc(products.id),
  ]

  const [rows, countRes] = await Promise.all([
    db
      .select(productSelect)
      .from(products)
      .where(where)
      .orderBy(...(Array.isArray(orderBy) ? orderBy : [orderBy]))
      .limit(perPage)
      .offset((page - 1) * perPage),
    db.select({ c: sql<number>`count(*)::int` }).from(products).where(where),
  ])

  const items = await withListingSizes(rows.map((r) => toShopProduct(r as Record<string, unknown>)))
  return {
    items: await attachPromoBadges(items),
    total: countRes[0]?.c ?? 0,
    page,
    perPage,
  }
}

/**
 * Min/max price across the products the price filter actually applies to
 * (same visibility + category scope as getCatalogProducts, minus the price
 * filter itself), so the "від"/"до" filter can show real, currently
 * available bounds instead of empty placeholders.
 */
/** Only what filters the list, so that sorting and paging share one cache entry. */
function filterParams({ categoryId, search, charFilters, furniture, minPrice, maxPrice, inStockOnly, discountOnly, popularOnly }: CatalogParams): CatalogParams {
  return { categoryId, search, charFilters, furniture, minPrice, maxPrice, inStockOnly, discountOnly, popularOnly }
}

export function getPriceBounds(params: CatalogParams = {}) {
  const own = filterParams({ ...params, furniture: undefined, minPrice: undefined, maxPrice: undefined })
  return cachedQuery(['price-bounds', JSON.stringify(own)], [CACHE_TAGS.catalog], () => _getPriceBounds(own))
}

export type { CatalogFacet, CatalogFacetValue }

export function getCatalogFacets(params: CatalogParams = {}) {
  const own = filterParams(params)
  return cachedQuery(['catalog-facets', JSON.stringify(own)], [CACHE_TAGS.catalog], () => _getCatalogFacets(own))
}

/**
 * A facet with a chosen value is counted without its own filter: with it, only
 * the chosen value was left in the list and a second one could not be added.
 */
async function _getCatalogFacets(params: CatalogParams = {}): Promise<CatalogFacet[]> {
  const filters = params.charFilters ?? []
  const key = (name: string) => name.trim().toLowerCase()
  const chosen = [...new Set(filters.map((f) => key(f.name)))]
  const [narrowed, ...own] = await Promise.all([
    countFacets(params),
    ...chosen.map(async (name) => {
      const others = filters.filter((f) => key(f.name) !== name)
      const facets = await countFacets({ ...params, charFilters: others })
      return facets.filter((f) => key(f.name) === name)
    }),
  ])
  // Sizes go first, in the order people name them.
  const place = (f: CatalogFacet) => {
    const side = sideOfFacet(f.name)
    return side ? SIZE_SIDES.indexOf(side) : SIZE_SIDES.length
  }
  return [...own.flat(), ...narrowed.filter((f) => !chosen.includes(key(f.name)))].sort(
    (a, b) => place(a) - place(b) || a.name.localeCompare(b.name, 'uk'),
  )
}

const countFacets = async (params: CatalogParams): Promise<CatalogFacet[]> =>
  params.furniture
    ? (await Promise.all([countCatalogFacets(params), countSizeFacets(params)])).flat()
    : countCatalogFacets(params)

/** Sizes of every product that names them; the ways of writing them are read in lib/shop/dimensions.ts. */
async function readDimensions(where?: SQL): Promise<Map<number, Dimensions>> {
  const rows = await db
    .select({ id: products.id, name: productCharacteristics.name, value: productCharacteristics.value })
    .from(productCharacteristics)
    .innerJoin(products, eq(products.id, productCharacteristics.productId))
    .where(and(where ?? baseWhere, sql`${productCharacteristics.name} ~* '(ширина|висота|высота|глибина|глубина|довжина|длина|розмір|размер|габарит)'`))
  const byProduct = new Map<number, { name: string; value: string }[]>()
  for (const { id, ...row } of rows) byProduct.set(id, [...(byProduct.get(id) ?? []), row])
  return new Map([...byProduct].map(([id, list]) => [id, productDimensions(list)]))
}

/** Ranges of one side are alternatives, different sides must all match. */
function hasSizes(own: Dimensions, filters: CharFilter[]): boolean {
  const ofSide = (f: CharFilter) => own[sideOfFacet(f.name)!]
  const matches = (f: CharFilter) => ofSide(f) !== undefined && sizeRange(ofSide(f)!) === f.value
  return filters.every((f) => filters.some((other) => sideOfFacet(other.name) === sideOfFacet(f.name) && matches(other)))
}

async function countSizeFacets(params: CatalogParams): Promise<CatalogFacet[]> {
  const { conditions } = await catalogConditions(params)
  if (!conditions) return []
  const all = [...(await readDimensions(and(...conditions))).values()]
  return SIZE_SIDES.flatMap((side) => {
    const ranges = all.flatMap((own) => (own[side] ? [sizeRange(own[side])] : []))
    const values = SIZE_RANGES.map((value) => ({ value, count: ranges.filter((r) => r === value).length })).filter((v) => v.count > 0)
    return values.length > 0 ? [{ name: sideLabel(side, 'uk'), values }] : []
  })
}

async function countCatalogFacets(params: CatalogParams): Promise<CatalogFacet[]> {
  const { conditions } = await catalogConditions(params)
  if (!conditions) return []
  const where = and(...conditions)
  const rows = await db
    .select({
      name: productCharacteristics.name,
      value: productCharacteristics.value,
      c: sql<number>`count(DISTINCT ${products.id})::int`,
    })
    .from(productCharacteristics)
    .innerJoin(products, eq(products.id, productCharacteristics.productId))
    .where(
      and(
        where,
        sql`lower(${productCharacteristics.name}) IN (
          'розмір','размер','size',
          'напруга','напряжение','voltage',
          'бренд','brand','виробник','производитель',
          'колір','цвет','color',
          'потужність','мощность',
          'матеріал','материал'
          ${params.furniture ? sql`, ${sql.join(FURNITURE_KEYS.map((k) => sql`${k}`), sql`, `)}` : sql``}
        )`,
        sql`${productCharacteristics.value} <> ''`,
      ),
    )
    .groupBy(productCharacteristics.name, productCharacteristics.value)
    .having(sql`count(DISTINCT ${products.id}) >= 2`)
    .orderBy(productCharacteristics.name, desc(sql`count(DISTINCT ${products.id})`), productCharacteristics.value)
    .limit(params.furniture ? 240 : 80)
  const grouped = new Map<string, CatalogFacetValue[]>()
  for (const row of rows) {
    const name = String(row.name ?? '').trim()
    const value = String(row.value ?? '').trim()
    if (!name || !value) continue
    const values = grouped.get(name) ?? []
    values.push({ value, count: Number(row.c ?? 0) })
    grouped.set(name, values)
  }
  return [...grouped.entries()].map(([name, values]) => ({ name, values: values.slice(0, 12) }))
}

async function _getPriceBounds(params: CatalogParams = {}) {
  const { conditions } = await catalogConditions(params)
  if (!conditions) return { min: 0, max: 0 }
  const where = and(...conditions)
  const [row] = await db
    .select({
      min: sql<number>`floor(min(${products.price}))::int`,
      max: sql<number>`ceil(max(${products.price}))::int`,
    })
    .from(products)
    .where(where)
  return { min: row?.min ?? 0, max: row?.max ?? 0 }
}

export function getPopularProducts(limit = 8, locale: Locale = 'uk') {
  return cachedQuery(['popular', String(limit), locale], [CACHE_TAGS.catalog], () => _getPopularProducts(limit, locale))
}

async function _getPopularProducts(limit = 8, locale: Locale = 'uk') {
  const productSelect = buildProductSelect(locale)
  const rows = await db
    .select(productSelect)
    .from(products)
    .where(and(homeWhere, eq(products.isPopular, true)))
    .orderBy(desc(sql`${products.ordersCount} + ${products.purchasesBoost}`))
    .limit(limit)
  if (rows.length > 0)
    return attachPromoBadges(await withListingSizes(rows.map((r) => toShopProduct(r as Record<string, unknown>))))
  // Fallback: newest products if nothing marked popular.
  const fallback = await db
    .select(productSelect)
    .from(products)
    .where(homeWhere)
    .orderBy(desc(products.createdAt))
    .limit(limit)
  return attachPromoBadges(await withListingSizes(fallback.map((r) => toShopProduct(r as Record<string, unknown>))))
}

// Fetch a set of visible products by id, preserving the given id order
// (used by the favorites page which orders by most-recently-added).
export async function getProductsByIds(ids: number[], locale: Locale = 'uk') {
  const clean = Array.from(new Set(ids.filter((n) => Number.isInteger(n) && n > 0)))
  if (clean.length === 0) return []
  const productSelect = buildProductSelect(locale)
  const rows = await db
    .select(productSelect)
    .from(products)
    .where(and(baseWhere, inArray(products.id, clean)))
  const mapped = await withListingSizes(rows.map((r) => toShopProduct(r as Record<string, unknown>)))
  // Favorites / Recently viewed go through here, so badges must be attached
  // here too — getCatalogProducts/getPromotionProducts are not in this path.
  const badged = await attachPromoBadges(mapped)
  const order = new Map(clean.map((id, i) => [id, i]))
  return badged.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0))
}

export type FeedProduct = ShopProduct & { brand: string | null }

/** True when a variant still has at least one purchasable choice axis. */
function hasChoiceOptions(v: ProductVariant): boolean {
  return Object.keys(v.options ?? {}).length > 0
}

function mapVariantRow(v: typeof productVariants.$inferSelect): ProductVariant {
  const vq = Number(v.quantity ?? 0)
  const vp = Number(v.price ?? 0)
  const vop = v.oldPrice != null ? Number(v.oldPrice) : null
  return {
    id: v.id,
    // Drop non-choice axes (e.g. "Типорозмір акумулятора") — a variant left
    // with no choice axis is not a purchasable choice (see hasChoiceOptions).
    options: Object.fromEntries(
      Object.entries((v.options ?? {}) as VariantOptions).filter(([k]) => isChoiceAxis(k)),
    ),
    sku: v.sku ?? null,
    price: vp,
    oldPrice: vop && vop > vp ? vop : null,
    quantity: vq,
    inStock: Boolean(v.isInStock) && vq > 0,
    image: galleryMediaPath(v.image ?? null),
  }
}

// Bulk data for the Google Merchant Center feed (app/feed/google-merchant.xml).
// Products + characteristics + variants — three queries total, not one per
// product. extractBrand() matches the product page's JSON-LD.
export async function getFeedProducts(locale: Locale = 'uk', limit = 20_000): Promise<FeedProduct[]> {
  const { extractBrand } = await import('@/lib/seo')
  const productSelect = buildProductSelect(locale)
  const rows = await db
    .select(productSelect)
    .from(products)
    // Sold-out products are left out here, or they would use up the limit.
    // Demo products are not real goods and must not reach ad platforms.
    .where(and(homeWhere, or(isNull(products.slug), notInArray(products.slug, DEMO_SLUGS))))
    .orderBy(asc(products.id))
    .limit(limit)
  // Google Ads/Merchant Center must never see out-of-stock or "coming soon"
  // items — only genuinely available or explicit pre-order products, so
  // they can never be served in Shopping ads. p.inStock already covers
  // both cases (true for in-stock and preorder, false for coming-soon and
  // plain out-of-stock — see toShopProduct()).
  const mapped = rows.map((r) => toShopProduct(r as Record<string, unknown>)).filter((p) => p.inStock)
  if (mapped.length === 0) return []

  const ids = mapped.map((p) => p.id)
  const variantIds = mapped.filter((p) => p.variantsEnabled).map((p) => p.id)

  const [charRows, variantRows] = await Promise.all([
    db
      .select({
        productId: productCharacteristics.productId,
        name: productCharacteristics.name,
        value: productCharacteristics.value,
      })
      .from(productCharacteristics)
      .where(inArray(productCharacteristics.productId, ids)),
    variantIds.length > 0
      ? db.select().from(productVariants).where(inArray(productVariants.productId, variantIds))
      : Promise.resolve([] as (typeof productVariants.$inferSelect)[]),
  ])

  const charsByProduct = new Map<number, { name: string; value: string }[]>()
  for (const c of charRows) {
    const arr = charsByProduct.get(c.productId) ?? []
    arr.push({ name: c.name, value: c.value })
    charsByProduct.set(c.productId, arr)
  }

  const variantsByProduct = new Map<number, ProductVariant[]>()
  for (const v of variantRows) {
    const arr = variantsByProduct.get(v.productId) ?? []
    arr.push(mapVariantRow(v))
    variantsByProduct.set(v.productId, arr)
  }

  return mapped.map((p) => ({
    ...p,
    brand: extractBrand(charsByProduct.get(p.id) ?? []),
    variants: p.variantsEnabled ? (variantsByProduct.get(p.id) ?? []).filter(hasChoiceOptions) : [],
  }))
}

export function getDiscountedProducts(limit = 8, locale: Locale = 'uk') {
  return cachedQuery(
    ['discounted', String(limit), locale],
    [CACHE_TAGS.catalog],
    () => _getDiscountedProducts(limit, locale),
  )
}

async function _getDiscountedProducts(limit = 8, locale: Locale = 'uk') {
  const productSelect = buildProductSelect(locale)
  // Same predicate as the «Акції» filter in _getCatalogProducts: an
  // oldPrice cut OR a live automatic discount targeting the product. The
  // discount itself is applied at checkout only — the rail shows the real
  // price plus the honest promo badge attached below.
  const oldPriceCond = sql`${products.oldPrice} IS NOT NULL AND ${products.oldPrice} > ${products.price}`
  const promos = await _getActiveAutoDiscounts()
  const { all, ids } = await resolvePromoTargetProductIds(promos)
  const discountWhere = all
    ? homeWhere
    : ids.size > 0
      ? and(homeWhere, or(oldPriceCond, inArray(products.id, [...ids])))
      : and(homeWhere, oldPriceCond)
  const rows = await db
    .select(productSelect)
    .from(products)
    .where(discountWhere)
    .orderBy(desc(products.updatedAt))
    .limit(limit)
  return attachPromoBadges(await withListingSizes(rows.map((r) => toShopProduct(r as Record<string, unknown>))))
}

export function getProductById(id: number, locale: Locale = 'uk') {
  return cachedQuery(
    ['product', String(id), locale],
    [CACHE_TAGS.catalog, CACHE_TAGS.product(id)],
    () => _getProductByWhere(eq(products.id, id), locale),
  )
}

// The product detail page (`/product/[slug]`) resolves by the human-readable
// slug now — see db/migrate.sql for how existing products got one.
export function getProductBySlug(slug: string, locale: Locale = 'uk') {
  return cachedQuery(
    ['product-slug', slug, locale],
    [CACHE_TAGS.catalog],
    // A product without an address of its own is linked by its number.
    () => {
      const id = toRowId(slug)
      const bySlug = eq(products.slug, slug)
      return _getProductByWhere(id ? or(bySlug, and(eq(products.id, id), isNull(products.slug)))! : bySlug, locale)
    },
  )
}

// Resolves a legacy numeric `/product/<id>` link to its current slug, purely
// so the page can 301-redirect old bookmarks/backlinks/indexed URLs instead
// of 404ing them.
export async function getProductSlugById(id: number): Promise<string | null> {
  const [row] = await db
    .select({ slug: products.slug })
    .from(products)
    .where(and(eq(products.id, id), baseWhere))
    .limit(1)
  return row?.slug || (row ? String(id) : null)
}

/**
 * Batch slug lookup for building `/product/<slug>` links out of contexts
 * that only carry productId (order confirmation pages, order emails/Telegram
 * messages, account order history) — used instead of joining products into
 * each of those queries individually. Missing/deleted products are simply
 * absent from the map; callers fall back to the numeric id.
 */
export async function getProductSlugMap(
  productIds: (number | null | undefined)[],
): Promise<Record<number, string>> {
  const ids = [...new Set(productIds.filter((id): id is number => typeof id === 'number'))]
  if (ids.length === 0) return {}
  const rows = await db
    .select({ id: products.id, slug: products.slug })
    .from(products)
    .where(and(inArray(products.id, ids), isNull(products.deletedAt)))
  const map: Record<number, string> = {}
  for (const r of rows) if (r.slug) map[r.id] = r.slug
  return map
}

async function _getProductByWhere(whereClause: SQL | undefined, locale: Locale = 'uk') {
  const productSelect = buildProductSelect(locale)
  const catName =
    locale === 'ru'
      ? sql<string>`COALESCE(NULLIF(${categories.nameRu}, ''), ${categories.nameUk})`
      : sql<string>`COALESCE(NULLIF(${categories.nameUk}, ''), ${categories.nameRu})`
  const [row] = await db.select(productSelect).from(products).where(and(whereClause, baseWhere)).limit(1)
  if (!row) return null
  const id = Number(row.id)
  const [chars, cats, variantRows] = await Promise.all([
    db
      .select({ name: productCharacteristics.name, value: productCharacteristics.value })
      .from(productCharacteristics)
      .where(eq(productCharacteristics.productId, id))
      .orderBy(asc(productCharacteristics.sortOrder)),
    db
      .select({ id: categories.id, name: catName, slug: categories.slug })
      .from(productCategory)
      .innerJoin(categories, eq(productCategory.categoryId, categories.id))
      .where(eq(productCategory.productId, id)),
    db
      .select()
      .from(productVariants)
      .where(eq(productVariants.productId, id))
      .orderBy(asc(productVariants.sortOrder), asc(productVariants.id)),
  ])
  const mappedVariants = variantRows.map(mapVariantRow)
  const product = applySizeFallbacks(toShopProduct(row as Record<string, unknown>), chars, mappedVariants)
  product.image = galleryMediaPath(product.image)
  product.images = galleryMediaPathList(product.images ?? [])
  product.variants = product.variants.filter(hasChoiceOptions)
  return {
    product,
    characteristics: chars,
    categories: cats,
  }
}

export function getRelatedProducts(
  id: number,
  categoryIds: number[],
  limit = 4,
  locale: Locale = 'uk',
  brand?: string | null,
) {
  const brandKey = brand?.trim() || ''
  return cachedQuery(
    ['related', String(id), categoryIds.join('-'), String(limit), locale, brandKey],
    [CACHE_TAGS.catalog],
    () => _getRelatedProducts(id, categoryIds, limit, locale, brandKey),
  )
}

/**
 * "Frequently bought together" — real co-purchase data, not category
 * similarity: counts how often each other product appeared in the same
 * order as `id` (excluding cancelled/unpaid-pending orders), ranked by
 * co-occurrence count. Falls back to nothing (no fabricated guesses) if
 * there isn't enough order history yet.
 */
export function getFrequentlyBoughtTogether(id: number, limit = 4, locale: Locale = 'uk') {
  return cachedQuery(
    ['fbt', String(id), String(limit), locale],
    [CACHE_TAGS.catalog],
    () => _getFrequentlyBoughtTogether(id, limit, locale),
  )
}

async function _getFrequentlyBoughtTogether(id: number, limit = 4, locale: Locale = 'uk') {
  const coOrders = db
    .selectDistinct({ orderId: orderItems.orderId })
    .from(orderItems)
    .innerJoin(orders, eq(orders.id, orderItems.orderId))
    .where(and(eq(orderItems.productId, id), sql`${orders.status} NOT IN ('cancelled', 'pending_payment')`))
    .as('co_orders')

  const counted = await db
    .select({ pid: orderItems.productId, cnt: sql<number>`count(distinct ${orderItems.orderId})`.as('cnt') })
    .from(orderItems)
    .innerJoin(coOrders, eq(coOrders.orderId, orderItems.orderId))
    .where(and(ne(orderItems.productId, id), isNotNull(orderItems.productId)))
    .groupBy(orderItems.productId)
    .orderBy(desc(sql`count(distinct ${orderItems.orderId})`))
    .limit(limit * 2) // headroom for out-of-stock/hidden products filtered below

  const ids = counted.map((r) => r.pid).filter((v): v is number => v != null)
  if (ids.length === 0) return []

  const productSelect = buildProductSelect(locale)
  const rows = await db
    .select(productSelect)
    .from(products)
    .where(and(baseWhere, inArray(products.id, ids)))
    .limit(limit * 2)

  const order = new Map(ids.map((pid, i) => [pid, i]))
  const cards = rows
    .map((r) => toShopProduct(r as Record<string, unknown>))
    .filter((p) => p.inStock)
    .sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0))
    .slice(0, limit)
  // With the variants: the bundle button must skip products that need a size.
  return (await attachPromoBadges(await withListingSizes(cards))).map(toListingCard)
}

async function _getRelatedProducts(
  id: number,
  categoryIds: number[],
  limit = 4,
  locale: Locale = 'uk',
  brand = '',
) {
  const productSelect = buildProductSelect(locale)
  // Never fall back to "popular from the whole shop" — that mixed inverters
  // with rollers. Empty category → no related row, not a random showcase.
  if (categoryIds.length === 0) return []

  // Bounded candidate pool: the old code loaded the WHOLE category (every
  // product id) just to render 4 cards. Brand matches first, then any
  // other product from the same categories — each step LIMITed, so the read
  // stays proportional to the cards, not the category size.
  let brandedIds: number[] = []
  if (brand) {
    const brandRows = await db
      .selectDistinct({ pid: productCategory.productId })
      .from(productCategory)
      .innerJoin(
        productCharacteristics,
        and(
          eq(productCharacteristics.productId, productCategory.productId),
          sql`lower(${productCharacteristics.name}) IN ('бренд','виробник','производитель','марка','brand','manufacturer')`,
          sql`lower(${productCharacteristics.value}) = ${brand.toLowerCase()}`,
        ),
      )
      .innerJoin(products, eq(products.id, productCategory.productId))
      .where(and(inArray(productCategory.categoryId, categoryIds), ne(productCategory.productId, id), homeWhere))
      .limit(limit)
    brandedIds = brandRows.map((r) => r.pid)
  }

  const restRows =
    brandedIds.length < limit
      ? await db
          .selectDistinct({ pid: productCategory.productId })
          .from(productCategory)
          .innerJoin(products, eq(products.id, productCategory.productId))
          .where(
            and(
              homeWhere,
              inArray(productCategory.categoryId, categoryIds),
              ne(productCategory.productId, id),
              brandedIds.length > 0 ? notInArray(productCategory.productId, brandedIds) : undefined,
            ),
          )
          .limit(limit - brandedIds.length)
      : []
  const ids = [...brandedIds, ...restRows.map((r) => r.pid)]
  if (ids.length === 0) return []

  const rows = await db
    .select(productSelect)
    .from(products)
    .where(and(baseWhere, inArray(products.id, ids)))
  const order = new Map(ids.map((pid, i) => [pid, i]))
  const listed = await withListingSizes(
    rows
      .map((r) => toShopProduct(r as Record<string, unknown>))
      .sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0)),
  )
  return attachPromoBadges(listed.slice(0, limit))
}

export function getApprovedReviews(productId: number) {
  return cachedQuery(
    ['reviews', String(productId)],
    [CACHE_TAGS.reviews],
    () =>
      db
        .select()
        .from(productReviews)
        .where(and(eq(productReviews.productId, productId), eq(productReviews.status, 'approved')))
        .orderBy(desc(productReviews.createdAt))
        // Unbounded before: a popular product's review list grew linearly.
        // 100 is far above what the page renders; cache invalidation is unchanged.
        .limit(REVIEWS_SHOWN),
  )
}

/** Rating over every approved review; the list above holds only the newest ones. */
export function getReviewSummary(productId: number) {
  return cachedQuery(['review-summary', String(productId)], [CACHE_TAGS.reviews], async () => {
    const [row] = await db
      .select({ count: sql<number>`count(*)::int`, avg: sql<number>`COALESCE(avg(${productReviews.rating}), 0)::float` })
      .from(productReviews)
      .where(and(eq(productReviews.productId, productId), eq(productReviews.status, 'approved')))
    return { count: row?.count ?? 0, avg: row?.avg ?? 0 }
  })
}

export function getAnsweredQuestions(productId: number) {
  return cachedQuery(
    ['questions', String(productId)],
    [CACHE_TAGS.reviews],
    () =>
      db
        .select()
        .from(productQuestions)
        .where(and(eq(productQuestions.productId, productId), eq(productQuestions.status, 'answered')))
        .orderBy(desc(productQuestions.createdAt))
        .limit(100),
  )
}

export function getShopCategories(locale: Locale = 'uk') {
  return cachedQuery(['shop-categories', locale], [CACHE_TAGS.categories], () => _getShopCategories(locale))
}

async function _getShopCategories(locale: Locale = 'uk') {
  const name =
    locale === 'ru'
      ? sql<string>`COALESCE(NULLIF(${categories.nameRu}, ''), ${categories.nameUk})`
      : sql<string>`COALESCE(NULLIF(${categories.nameUk}, ''), ${categories.nameRu})`
  const allRows = await db
    .select({
      id: categories.id,
      name,
      nameUk: categories.nameUk,
      nameRu: categories.nameRu,
      slug: categories.slug,
      parentId: categories.parentId,
      image: categories.image,
      isVisible: categories.isVisible,
    })
    .from(categories)
    .orderBy(asc(categories.sortOrder), asc(name))
  const byId = new Map(allRows.map((r) => [r.id, r]))
  // A visible category under a hidden parent moves up to the nearest visible
  // one, otherwise nothing in the navigation would lead to it.
  const visibleParent = (parentId: number | null): number | null => {
    const seen = new Set<number>()
    let current = parentId
    while (current != null && !seen.has(current)) {
      seen.add(current)
      const parent = byId.get(current)
      if (!parent) return null
      if (parent.isVisible) return parent.id
      current = parent.parentId
    }
    return null
  }
  const rows = allRows
    .filter((r) => r.isVisible)
    .map(({ isVisible: _visible, ...r }) => ({ ...r, parentId: visibleParent(r.parentId) }))
  const childrenOf = new Map<number, number[]>()
  for (const row of rows) {
    if (row.parentId == null) continue
    const list = childrenOf.get(row.parentId) ?? []
    list.push(row.id)
    childrenOf.set(row.parentId, list)
  }
  // Hide categories with no visible products in their whole subtree: the
  // storefront lists every visible top-level category, so an empty one
  // (e.g. Зоотовари after its only product moved out) would otherwise
  // render as a bare letter tile and a dead nav link. A parent counts its
  // descendants' products, so a parent with no direct products but products
  // in a subcategory stays visible.
  const countRows = await db
    .select({ categoryId: productCategory.categoryId, c: sql<number>`count(*)::int` })
    .from(productCategory)
    .innerJoin(products, eq(products.id, productCategory.productId))
    .where(baseWhere)
    .groupBy(productCategory.categoryId)
  const directCount = new Map<number, number>()
  for (const r of countRows) directCount.set(r.categoryId, r.c)
  const subtreeCount = (id: number): number => {
    let total = 0
    const queue = [id]
    const visited = new Set([id])
    while (queue.length > 0) {
      const current = queue.shift()!
      total += directCount.get(current) ?? 0
      for (const child of childrenOf.get(current) ?? []) {
        if (visited.has(child)) continue
        visited.add(child)
        queue.push(child)
      }
    }
    return total
  }
  const nonEmpty = rows.filter((row) => subtreeCount(row.id) > 0)
  // Fallback: a category without an admin image shows the first product
  // photo from the category itself or any descendant, instead of a bare
  // letter tile. Live categories have no image set, so without this every
  // home tile (and mega-menu thumbnail) is a letter.
  const directImage = new Map<number, string>()
  if (nonEmpty.some((r) => !r.image?.trim())) {
    // In-stock first, but any visible product photo will do for a tile —
    // a category whose only products are out of stock still gets a picture.
    const imageRows = await db
      .select({ categoryId: productCategory.categoryId, image: products.image })
      .from(productCategory)
      .innerJoin(products, eq(products.id, productCategory.productId))
      .where(and(baseWhere, isNotNull(products.image), ne(products.image, '')))
      .orderBy(
        asc(sql`CASE WHEN (${plainOutOfStockSql}) THEN 1 ELSE 0 END`),
        desc(products.isPopular),
        desc(products.ordersCount),
        asc(products.id),
      )
    for (const r of imageRows) {
      if (!directImage.has(r.categoryId) && r.image) directImage.set(r.categoryId, r.image)
    }
  }
  const fallbackImage = (id: number): string | null => {
    // BFS: own products first, then descendants in sort order.
    const queue = [id]
    const visited = new Set([id])
    while (queue.length > 0) {
      const current = queue.shift()!
      const img = directImage.get(current)
      if (img) return img
      for (const child of childrenOf.get(current) ?? []) {
        if (visited.has(child)) continue
        visited.add(child)
        queue.push(child)
      }
    }
    return null
  }
  return nonEmpty.map((row) => ({
    ...row,
    image: promMediaPath(row.image?.trim() ? row.image : fallbackImage(row.id)),
  }))
}

/**
 * Returns [categoryId, ...all descendant category ids] — the category tree
 * is flat (just parentId) so this walks it in app code (BFS) rather than a
 * recursive SQL CTE, which is plenty fast for a shop-sized category count.
 */
export function getCategoryAndDescendantIds(categoryId: number) {
  return cachedQuery(
    ['category-descendants', String(categoryId)],
    [CACHE_TAGS.categories],
    () => _getCategoryAndDescendantIds(categoryId),
  )
}

async function _getCategoryAndDescendantIds(categoryId: number): Promise<number[]> {
  const all = await db.select({ id: categories.id, parentId: categories.parentId }).from(categories)
  const childrenOf = new Map<number, number[]>()
  for (const row of all) {
    if (row.parentId == null) continue
    const list = childrenOf.get(row.parentId) ?? []
    list.push(row.id)
    childrenOf.set(row.parentId, list)
  }
  const result: number[] = [categoryId]
  const queue = [categoryId]
  // BUGFIX: visited set — a parentId cycle in the DB (now rejected at write
  // time, but legacy rows could exist) used to spin this BFS forever and
  // hang the storefront until the serverless timeout.
  const visited = new Set<number>([categoryId])
  while (queue.length > 0) {
    const current = queue.shift()!
    for (const child of childrenOf.get(current) ?? []) {
      if (visited.has(child)) continue
      visited.add(child)
      result.push(child)
      queue.push(child)
    }
  }
  return result
}

export function getCategoryById(id: number, locale: Locale = 'uk') {
  return cachedQuery(['category', String(id), locale], [CACHE_TAGS.categories], async () => {
    const [row] = await db
      .select()
      .from(categories)
      .where(and(eq(categories.id, id), eq(categories.isVisible, true)))
      .limit(1)
    if (!row) return null
    const name =
      locale === 'ru'
        ? row.nameRu || row.nameUk
        : row.nameUk || row.nameRu
    const description =
      locale === 'ru'
        ? row.descriptionRu || row.descriptionUk
        : row.descriptionUk || row.descriptionRu
    return { ...row, name, description }
  })
}

/** Lookup a visible category by its URL slug (preferred public identifier). */
export function getCategoryBySlug(slug: string, locale: Locale = 'uk') {
  return cachedQuery(['category-slug', slug, locale], [CACHE_TAGS.categories], async () => {
    const [row] = await db
      .select()
      .from(categories)
      .where(and(eq(categories.slug, slug), eq(categories.isVisible, true)))
      .limit(1)
    if (!row) return null
    const name =
      locale === 'ru'
        ? row.nameRu || row.nameUk
        : row.nameUk || row.nameRu
    const description =
      locale === 'ru'
        ? row.descriptionRu || row.descriptionUk
        : row.descriptionUk || row.descriptionRu
    return { ...row, name, description }
  })
}

/**
 * Resolve a category route param: try slug first, fall back to numeric id
 * so old /category/123 links keep working.
 */
export async function getCategoryBySlugOrId(param: string, locale: Locale = 'uk') {
  const bySlug = await getCategoryBySlug(param, locale)
  if (bySlug) return bySlug
  const id = toRowId(param)
  return id ? getCategoryById(id, locale) : null
}

/** Minimal product rows for building the sitemap (id + last modified). */
export async function getSitemapProducts() {
  return db
    .select({ id: products.id, slug: products.slug, updatedAt: products.updatedAt })
    .from(products)
    .where(baseWhere)
    .orderBy(desc(products.updatedAt))
    // Two URLs per product: 20 000 stay under the 50 000 a sitemap may hold.
    .limit(20_000)
}

/** Minimal visible category rows for the sitemap. */
export async function getSitemapCategories() {
  return db
    .select({ id: categories.id, slug: categories.slug, updatedAt: categories.updatedAt })
    .from(categories)
    .where(eq(categories.isVisible, true))
    .limit(1000)
}

/** Published article slugs for the sitemap. */
export async function getSitemapArticles() {
  return db
    .select({ slug: articles.slug, updatedAt: articles.updatedAt })
    .from(articles)
    .where(eq(articles.status, 'published'))
    .limit(1000)
}

/** Published static page slugs for the sitemap. */
export async function getSitemapPages() {
  return db
    .select({ slug: pages.slug, updatedAt: pages.updatedAt })
    .from(pages)
    .where(eq(pages.status, 'published'))
    .limit(200)
}

export function getActiveDeliveryMethods() {
  return unstable_cache(
    () =>
      db
        .select()
        .from(deliveryMethods)
        .where(eq(deliveryMethods.isActive, true))
        .orderBy(asc(deliveryMethods.sortOrder)),
    ['delivery-methods'],
    { tags: [CACHE_TAGS.checkout], revalidate: 300 },
  )()
}

export function getActivePaymentMethods() {
  return unstable_cache(
    () =>
      db
        .select()
        .from(paymentMethods)
        .where(eq(paymentMethods.isActive, true))
        .orderBy(asc(paymentMethods.sortOrder)),
    ['payment-methods'],
    { tags: [CACHE_TAGS.checkout], revalidate: 300 },
  )()
}

export function getActiveGateways() {
  return unstable_cache(
    async () => {
      const { isGatewayConfigured } = await import('@/lib/payments/clients')
      const rows = await db
        .select()
        .from(paymentGateways)
        .where(eq(paymentGateways.isActive, true))
        .orderBy(asc(paymentGateways.sortOrder))
      return rows.filter((g) => !g.isTestMode && isGatewayConfigured(g.code, g.config))
    },
    ['payment-gateways'],
    { tags: [CACHE_TAGS.checkout], revalidate: 300 },
  )()
}

/** What a buyer can really choose: paying online needs a gateway too. */
export async function getOfferedMethods() {
  const [delivery, payment, gateways] = await Promise.all([getActiveDeliveryMethods(), getActivePaymentMethods(), getActiveGateways()])
  return { delivery, payment: payment.filter((m) => m.code !== 'online' || gateways.length > 0) }
}

// The currently-active automatic "Акція" (type: 'discount') promotion
// targeting this product (all products / this specific product / a group the
// product belongs to), soonest-ending first. Used on the product page: a
// promo WITH a deadline powers the "Акція діє ще: HH:MM:SS" countdown, while
// an open-ended promo (endsAt null) is still returned — with endsAt null —
// so the page can show it honestly without a countdown instead of hiding it.
// Returns null only when no live promotion targets this product at all.
export async function getProductPromotionDeadline(
  productId: number,
  categoryIds: number[] = [],
): Promise<{ name: string; endsAt: string | null } | null> {
  const candidates = await db
    .select()
    .from(promotions)
    .where(
      and(
        activeAutoDiscountWhere(),
        or(
          eq(promotions.targetType, 'all'),
          and(
            eq(promotions.targetType, 'products'),
            sql`${promotions.targetProductIds} @> ${JSON.stringify([productId])}::jsonb`,
          ),
          eq(promotions.targetType, 'groups'),
        ),
        sql`(NOT ${promotions.excludeWholesale} OR NOT EXISTS (
          SELECT 1 FROM products w WHERE w.id = ${productId} AND w.sales_type = 'wholesale'))`,
      ),
    )
  if (candidates.length === 0) return null

  const allCandidates = candidates.filter((p) => p.targetType === 'all')
  const productCandidates = candidates.filter((p) => p.targetType === 'products')
  const groupTargeted = candidates.filter((p) => p.targetType === 'groups')
  let groupCandidates: typeof candidates = []
  if (groupTargeted.length > 0) {
    const groupIds = Array.from(
      new Set(groupTargeted.flatMap((p) => (p.targetGroupIds as number[]) ?? [])),
    )
    if (groupIds.length > 0) {
      const memberRows = await db
        .select({ groupId: productGroupItems.groupId })
        .from(productGroupItems)
        .where(and(eq(productGroupItems.productId, productId), inArray(productGroupItems.groupId, groupIds)))
      const memberGroupIds = new Set(memberRows.map((r) => r.groupId))
      groupCandidates = groupTargeted.filter((p) =>
        ((p.targetGroupIds as number[]) ?? []).some((g) => memberGroupIds.has(g)),
      )
    }
  }
  void categoryIds // reserved: promotions don't currently target categories directly

  const matches = [...allCandidates, ...productCandidates, ...groupCandidates]
  if (matches.length === 0) return null

  // A dated promo wins (the page shows its countdown); an open-ended promo
  // is the fallback and is returned with endsAt null — never with a
  // fabricated deadline. Among open-ended promos the biggest discount wins.
  const dated = matches.filter((p) => p.endsAt != null)
  if (dated.length > 0) {
    const soonest = dated.reduce(
      (best, p) => (new Date(p.endsAt as Date) < new Date(best.endsAt as Date) ? p : best),
      dated[0],
    )
    return { name: soonest.name, endsAt: new Date(soonest.endsAt as Date).toISOString() }
  }
  const openEnded = [...matches].sort(
    (a, b) => Number(b.discountValue) - Number(a.discountValue) || a.id - b.id,
  )[0]
  return { name: openEnded.name, endsAt: null }
}

// ---------------------------------------------------------------------------
// Promotions showcase (3.4.103)
//
// Honesty rule for everything below: an automatic ("Скидка") promotion
// changes ONLY the checkout total — findBestAutomaticDiscount evaluates cart
// lines with DB prices and createStorefrontOrder subtracts the result from
// the order total; displayed product prices (cards, product page) are never
// rewritten. So a percentage promotion gives a real "−N%" badge (that % of
// the eligible base comes off at checkout), a fixed-amount promotion gets a
// generic badge (its per-product % would depend on the rest of the cart),
// and no struck-through "discounted price" is ever shown for an
// auto-discount-only product.
// ---------------------------------------------------------------------------

export type ActivePromotion = {
  id: number
  name: string
  discountType: 'percentage' | 'fixed'
  discountValue: number
  targetType: 'all' | 'groups' | 'products'
  targetGroupIds: number[]
  targetProductIds: number[]
  startsAt: string
  endsAt: string | null
  /** The cart must reach this sum; null: no condition. */
  minOrderAmount: number | null
  excludeWholesale: boolean
}

function toActivePromotion(row: typeof promotions.$inferSelect): ActivePromotion {
  return {
    id: row.id,
    name: row.name,
    discountType: row.discountType as 'percentage' | 'fixed',
    discountValue: Number(row.discountValue),
    targetType: row.targetType as 'all' | 'groups' | 'products',
    targetGroupIds: (row.targetGroupIds as number[]) ?? [],
    targetProductIds: (row.targetProductIds as number[]) ?? [],
    startsAt: new Date(row.startsAt).toISOString(),
    endsAt: row.endsAt ? new Date(row.endsAt).toISOString() : null,
    minOrderAmount: Number(row.minOrderAmount) > 0 ? Number(row.minOrderAmount) : null,
    excludeWholesale: Boolean(row.excludeWholesale),
  }
}

// An automatic promotion that is live right now: active, started, not ended
// (an endsAt of null means open-ended). Display-time targeting deliberately
// ignores cart-level rules (minOrderAmount, excludeWholesale):
// those are enforced authoritatively at checkout, so a product shown as
// "on promotion" is one the promotion CAN apply to, not a promise about a
// specific cart.
function activeAutoDiscountWhere() {
  const now = new Date()
  return and(
    eq(promotions.type, 'discount'),
    eq(promotions.isActive, true),
    lte(promotions.startsAt, now),
    or(isNull(promotions.endsAt), gt(promotions.endsAt, now)),
    // A used-up promotion gives nothing at checkout.
    sql`(${promotions.usageLimit} IS NULL OR ${promotions.usedCount} < ${promotions.usageLimit})`,
  )
}

async function _getActiveAutoDiscounts(): Promise<ActivePromotion[]> {
  const rows = await db
    .select()
    .from(promotions)
    .where(activeAutoDiscountWhere())
    .orderBy(sql`${promotions.endsAt} ASC NULLS LAST`, desc(promotions.discountValue), asc(promotions.id))
  return rows.map(toActivePromotion)
}

// Whether a promotion is live at `now`: started and not yet ended (an
// endsAt of null means open-ended). Mirrors activeAutoDiscountWhere() — the
// cached entries below can outlive a campaign's end inside the cache TTL,
// so callers filter at read time instead of trusting the cached rows.
export function isPromotionLiveNow(promo: ActivePromotion, now: Date): boolean {
  if (new Date(promo.startsAt) > now) return false
  if (promo.endsAt == null) return true
  return new Date(promo.endsAt) > now
}

/** Drop promotions that are no longer live at `now` (stale cached entries). */
export function filterLivePromotions(promos: ActivePromotion[], now: Date): ActivePromotion[] {
  return promos.filter((promo) => isPromotionLiveNow(promo, now))
}

/** All currently-active automatic discounts, soonest-ending first. */
export async function getActivePromotions(): Promise<ActivePromotion[]> {
  const promos = await cachedQuery(['active-promotions'], [CACHE_TAGS.catalog], () =>
    _getActiveAutoDiscounts(),
  )
  return filterLivePromotions(promos, new Date())
}

/** The active automatic discount with the soonest future deadline, if any. */
export async function getSoonestEndingPromotion(): Promise<ActivePromotion | null> {
  const promo = await cachedQuery(['soonest-promotion'], [CACHE_TAGS.catalog], async () => {
    const rows = await db
      .select()
      .from(promotions)
      .where(and(activeAutoDiscountWhere(), isNotNull(promotions.endsAt)))
      .orderBy(asc(promotions.endsAt))
      .limit(1)
    return rows.length > 0 ? toActivePromotion(rows[0]) : null
  })
  return promo != null && isPromotionLiveNow(promo, new Date()) ? promo : null
}

// Product IDs a set of active auto-discounts can apply to. all=true means
// some promotion targets every product, so no ID list is needed.
async function resolvePromoTargetProductIds(
  promos: ActivePromotion[],
): Promise<{ all: boolean; ids: Set<number> }> {
  if (promos.some((p) => p.targetType === 'all')) return { all: true, ids: new Set() }
  const ids = new Set<number>()
  for (const promo of promos) {
    if (promo.targetType === 'products') {
      for (const id of promo.targetProductIds) ids.add(id)
    }
  }
  const groupIds = [...new Set(promos.flatMap((p) => (p.targetType === 'groups' ? p.targetGroupIds : [])))]
  if (groupIds.length > 0) {
    const memberRows = await db
      .select({ productId: productGroupItems.productId })
      .from(productGroupItems)
      .where(inArray(productGroupItems.groupId, groupIds))
    for (const row of memberRows) ids.add(row.productId)
  }
  return { all: false, ids }
}

// Attaches honest promo badges to listing products (see the honesty rule
// above). Best percentage across all promotions targeting the product wins;
// a fixed-amount promotion only sets the generic flag.
export async function attachPromoBadges(items: ShopProduct[]): Promise<ShopProduct[]> {
  if (items.length === 0) return items
  const promos = await _getActiveAutoDiscounts()
  if (promos.length === 0) return items
  const ids = items.map((p) => p.id)
  const memberships = new Map<number, Set<number>>()
  const memberRows = await db
    .select({ productId: productGroupItems.productId, groupId: productGroupItems.groupId })
    .from(productGroupItems)
    .where(inArray(productGroupItems.productId, ids))
  for (const row of memberRows) {
    const set = memberships.get(row.productId) ?? new Set<number>()
    set.add(row.groupId)
    memberships.set(row.productId, set)
  }
  const wholesale = promos.some((p) => p.excludeWholesale)
    ? new Set(
        (
          await db
            .select({ id: products.id })
            .from(products)
            .where(and(inArray(products.id, ids), eq(products.salesType, 'wholesale')))
        ).map((r) => r.id),
      )
    : new Set<number>()
  const targets = (promo: ActivePromotion, productId: number): boolean => {
    if (promo.excludeWholesale && wholesale.has(productId)) return false
    if (promo.targetType === 'all') return true
    if (promo.targetType === 'products') return promo.targetProductIds.includes(productId)
    if (promo.targetType === 'groups') {
      const groups = memberships.get(productId)
      return groups ? promo.targetGroupIds.some((g) => groups.has(g)) : false
    }
    return false
  }
  return items.map((item) => {
    let pct: number | null = null
    let fixed = false
    for (const promo of promos) {
      if (!targets(promo, item.id)) continue
      // A percent the product alone does not reach is only an «Акція» mark.
      if (promo.discountType === 'percentage' && item.price >= (promo.minOrderAmount ?? 0)) {
        pct = pct == null ? promo.discountValue : Math.max(pct, promo.discountValue)
      } else {
        fixed = true
      }
    }
    return { ...item, promoDiscountPct: pct, promoFixed: fixed }
  })
}

function wholesaleRule(promo: ActivePromotion) {
  return promo.excludeWholesale ? sql`${products.salesType} IS DISTINCT FROM 'wholesale'` : undefined
}

/** The campaign to announce: the soonest-ending one that has something to buy. */
export async function getPromotionToAnnounce(): Promise<ActivePromotion | null> {
  const promo = await cachedQuery(['promotion-to-announce'], [CACHE_TAGS.catalog], async () => {
    for (const candidate of await _getActiveAutoDiscounts()) {
      const [first] = await getPromotionProducts(candidate, 1)
      if (first?.inStock) return candidate
    }
    return null
  })
  return promo && isPromotionLiveNow(promo, new Date()) ? promo : null
}

/** Up to `limit` visible products under one promotion (for the /promotions page). */
export async function getPromotionProducts(
  promo: ActivePromotion,
  limit = 8,
  locale: Locale = 'uk',
): Promise<ShopProduct[]> {
  const productSelect = buildProductSelect(locale)
  const orderByPopularity = [desc(products.isPopular), desc(products.ordersCount), asc(products.id)]
  if (promo.targetType === 'all') {
    const rows = await db
      .select(productSelect)
      .from(products)
      .where(and(baseWhere, sql`${products.quantity} > 0`, wholesaleRule(promo)))
      .orderBy(...orderByPopularity)
      .limit(limit)
    return attachPromoBadges(await withListingSizes(rows.map((r) => toShopProduct(r as Record<string, unknown>))))
  }
  const { ids } = await resolvePromoTargetProductIds([promo])
  if (ids.size === 0) return []
  const rows = await db
    .select(productSelect)
    .from(products)
    .where(and(baseWhere, inArray(products.id, [...ids]), wholesaleRule(promo)))
    .orderBy(desc(sql`${products.quantity} > 0`), ...orderByPopularity)
    .limit(limit)
  return attachPromoBadges(await withListingSizes(rows.map((r) => toShopProduct(r as Record<string, unknown>))))
}

export type DealOfTheDay = {
  product: ShopProduct
  promotion: ActivePromotion
}

/** "Товар дня": one product under the biggest active discount that has a real deadline. Null when none exists — the section stays hidden, never faked. */
export function getDealOfTheDay(locale: Locale = 'uk'): Promise<DealOfTheDay | null> {
  return cachedQuery(['deal-of-the-day', locale], [CACHE_TAGS.catalog], () => _getDealOfTheDay(locale))
}

async function _getDealOfTheDay(locale: Locale): Promise<DealOfTheDay | null> {
  const promos = await _getActiveAutoDiscounts()
  const withDeadline = promos.filter((p) => p.endsAt != null)
  // Biggest percentage first (a real per-product %); fixed-amount promos
  // only as a fallback.
  const ordered = [...withDeadline].sort((a, b) => {
    const aPct = a.discountType === 'percentage' ? 1 : 0
    const bPct = b.discountType === 'percentage' ? 1 : 0
    if (aPct !== bPct) return bPct - aPct
    return b.discountValue - a.discountValue
  })
  for (const promo of ordered) {
    const product = await findDealProduct(promo, locale)
    if (product) return { product, promotion: promo }
  }
  return null
}

async function findDealProduct(promo: ActivePromotion, locale: Locale): Promise<ShopProduct | null> {
  let candidateIds: number[] | null = null
  if (promo.targetType === 'products') {
    candidateIds = promo.targetProductIds
  } else if (promo.targetType === 'groups') {
    if (promo.targetGroupIds.length === 0) return null
    const memberRows = await db
      .select({ productId: productGroupItems.productId })
      .from(productGroupItems)
      .where(inArray(productGroupItems.groupId, promo.targetGroupIds))
    candidateIds = [...new Set(memberRows.map((r) => r.productId))]
  }
  // 'all' (candidateIds null) → any visible in-stock product, most popular first.
  const conditions = [baseWhere, sql`${products.quantity} > 0`, wholesaleRule(promo)]
  if (candidateIds) {
    if (candidateIds.length === 0) return null
    conditions.push(inArray(products.id, candidateIds))
  }
  const productSelect = buildProductSelect(locale)
  const rows = await db
    .select(productSelect)
    .from(products)
    .where(and(...conditions))
    .orderBy(desc(products.isPopular), desc(products.ordersCount), asc(products.id))
    .limit(1)
  if (rows.length === 0) return null
  const [product] = await withListingSizes(rows.map((r) => toShopProduct(r as Record<string, unknown>)))
  const [badged] = await attachPromoBadges([product])
  return badged
}
