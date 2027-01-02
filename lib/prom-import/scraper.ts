// Scrapes a Prom.ua seller's storefront (all products, photos, descriptions,
// categories, characteristics) directly from the public HTML — Prom.ua's
// Next-like frontend embeds the full page data as `window.ApolloCacheState`,
// so no login/API key is needed. Ported from the one-off
// scripts/prom-scrape-v2.mjs + prom-import-v2.mjs used to seed this store's
// own demo catalog from https://prom.ua/c4207182-powerfox.html, generalized
// to work for any Prom.ua shop URL.
//
// Two query shapes matter:
//  - CompanyListingQuery on the shop's catalog page (`?page=N`): gives a
//    paginated list of ProductItem summaries (id, urlText, price, image...)
//    and the shop's total product count.
//  - ProductCardPageQuery on an individual product page: gives the full
//    description, image gallery, breadcrumb category path and attributes
//    (characteristics) — the listing summary doesn't include these.

import { decodeHtmlEntities } from '@/lib/html-entities'
import { fetchWithTimeout } from '@/lib/http'
import { stripEdgeDashes, stripTrailingChars } from '@/lib/text'

const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36'
const MAX_REDIRECTS = 5
/**
 * Largest Prom.ua page the scraper will buffer. Listing/product pages with
 * their ApolloCacheState blob are normally well under 1MB; 5MB leaves ample
 * headroom while a single 100MB page can no longer OOM the import worker.
 */
export const MAX_SCRAPED_HTML_BYTES = 5 * 1024 * 1024

/** Thrown when a scraped page exceeds MAX_SCRAPED_HTML_BYTES. Distinct from
 *  network/timeout failures so the import can report it as 'page_too_large'
 *  instead of a generic fetch failure. */
export class PageTooLargeError extends Error {
  readonly url: string
  readonly bytes: number
  constructor(url: string, bytes: number) {
    super(`Prom page too large: ${url} exceeded ${MAX_SCRAPED_HTML_BYTES} bytes (saw ${bytes})`)
    this.name = 'PageTooLargeError'
    this.url = url
    this.bytes = bytes
  }
}

/**
 * Reads a fetch Response body as text with a hard byte cap. Checks
 * Content-Length up front when the header is present, then reads the stream
 * chunk by chunk and cancels it once the accumulated bytes exceed the cap —
 * so a lying or missing Content-Length cannot bypass the limit. Throws
 * PageTooLargeError above the cap; pages under the cap read exactly as
 * res.text() would.
 */
export async function readCappedText(
  res: Response,
  url: string,
  maxBytes: number = MAX_SCRAPED_HTML_BYTES,
): Promise<string> {
  const contentLength = res.headers.get('content-length')
  if (contentLength != null) {
    const n = Number(contentLength)
    if (Number.isFinite(n) && n > maxBytes) throw new PageTooLargeError(url, n)
  }
  const body = res.body
  if (!body) return res.text()
  const reader = body.getReader()
  const decoder = new TextDecoder()
  const chunks: string[] = []
  let total = 0
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      total += value.byteLength
      if (total > maxBytes) {
        await reader.cancel()
        throw new PageTooLargeError(url, total)
      }
      chunks.push(decoder.decode(value, { stream: true }))
    }
  } finally {
    reader.releaseLock()
  }
  chunks.push(decoder.decode())
  return chunks.join('')
}
const SAFE_PATH = /^\/[A-Za-z0-9/._\-]*$/
const SAFE_SEARCH = /^\?[A-Za-z0-9=&._\-]*$/

/**
 * Rebuild a Prom.ua URL from host *literals* (never interpolate the parsed
 * hostname). CodeQL treats `https://${userHost}` as SSRF even after an
 * allowlist check; returning only `'https://prom.ua' + path` severs the taint.
 */
export function sanitizePromUrl(value: string): string | null {
  let parsed: URL
  try {
    parsed = new URL(value)
  } catch {
    return null
  }
  if (parsed.protocol !== 'https:') return null
  if (parsed.username || parsed.password) return null
  if (parsed.port && parsed.port !== '443') return null
  const path = parsed.pathname.startsWith('/') ? parsed.pathname : `/${parsed.pathname}`
  if (!SAFE_PATH.test(path)) return null
  const search = parsed.search
  if (search && !SAFE_SEARCH.test(search)) return null
  switch (parsed.hostname.toLowerCase()) {
    case 'prom.ua':
      return `https://prom.ua${path}${search}`
    case 'www.prom.ua':
      return `https://www.prom.ua${path}${search}`
    case 'my.prom.ua':
      return `https://my.prom.ua${path}${search}`
    case 'seller.prom.ua':
      return `https://seller.prom.ua${path}${search}`
    default:
      return null
  }
}

export function isAllowedPromUrl(value: string): boolean {
  return sanitizePromUrl(value) != null
}

export type PromListItem = { id: number; urlText: string }

// One sibling of a size/color choice group, e.g. the "XL" or "Blue" listing
// of the same shirt — each is a *separate* Prom.ua product id, not an
// attribute on the page we fetched.
export type PromVariationItem = {
  promId: number
  inStock: boolean
  attributes: { name: string; value: string }[]
}

export type PromProduct = {
  promId: number
  nameUk: string
  nameRu: string
  descriptionUk: string
  descriptionRu: string
  price: number | null
  oldPrice: number | null
  sku: string
  inStock: boolean
  images: string[]
  breadcrumbsUk: { alias: string; caption: string }[]
  breadcrumbsRu: { alias: string; caption: string }[]
  attributesUk: { group: string; name: string; value: string }[]
  // Sibling size/color choices for this product (from ProductVariationQuery),
  // excluding this product itself. Empty when the product has no variants.
  variationItems: PromVariationItem[]
  // Prom.ua's own auto-generated `<title>`/`<meta name="description">` for
  // this listing (per language) — not present in the ApolloCacheState blob,
  // only in the rendered `<head>`, so these are pulled straight from the
  // fetched HTML. Used to seed this store's SEO meta fields instead of
  // leaving them empty for every imported product.
  metaTitleUk: string
  metaTitleRu: string
  metaDescriptionUk: string
  metaDescriptionRu: string
  /** False when the Russian page was not read: the *Ru fields are then Ukrainian copies. */
  hasRu: boolean
}

/** Fetch a Prom.ua URL as a signed-out browser, validating every redirect. */
async function fetchHtml(url: string, lang = 'uk,ru;q=0.9'): Promise<{ html: string; finalUrl: string } | null> {
  // 5 attempts (was 3) with longer backoff — a small share of product pages
  // (~1-3%) were coming back as transient network/5xx failures against
  // Prom.ua from some hosts, permanently failing that item for the whole
  // import even though the page loads fine seconds later. Failed items are
  // safe to retry here since nothing has been written to the DB yet.
  for (let attempt = 1; attempt <= 5; attempt++) {
    try {
      let currentUrl = url
      for (let redirects = 0; redirects <= MAX_REDIRECTS; redirects++) {
        const safeUrl = sanitizePromUrl(currentUrl)
        if (!safeUrl) return null

        // 20s per attempt — a hung page must not stall the whole import.
        const res = await fetchWithTimeout(safeUrl, {
          headers: { 'user-agent': USER_AGENT, 'accept-language': lang },
          redirect: 'manual',
          timeoutMs: 20_000,
          label: 'Prom import fetch',
        })

        if (res.status >= 300 && res.status < 400) {
          const location = res.headers.get('location')
          if (!location || redirects === MAX_REDIRECTS) return null
          currentUrl = new URL(location, safeUrl).toString()
          continue
        }

        if (res.ok) return { html: await readCappedText(res, safeUrl), finalUrl: safeUrl }
        if (res.status === 404) return null
        break
      }
    } catch (e) {
      // A too-large page will never succeed on retry — surface it at once
      // instead of re-downloading up to the cap 5 times.
      if (e instanceof PageTooLargeError) throw e
      // fall through to retry
    }
    await new Promise((r) => setTimeout(r, 1500 * attempt))
  }
  return null
}

/** Extracts the `window.ApolloCacheState = {...}` object embedded in a Prom.ua page. */
function extractApolloState(html: string): Record<string, unknown> | null {
  const i = html.indexOf('window.ApolloCacheState')
  if (i === -1) return null
  const start = html.indexOf('{', i)
  if (start === -1) return null
  let depth = 0
  let inStr = false
  let esc = false
  for (let j = start; j < html.length; j++) {
    const c = html[j]
    if (inStr) {
      if (esc) esc = false
      else if (c === '\\') esc = true
      else if (c === '"') inStr = false
      continue
    }
    if (c === '"') inStr = true
    else if (c === '{') depth++
    else if (c === '}') {
      depth--
      if (depth === 0) {
        try {
          return JSON.parse(html.slice(start, j + 1))
        } catch {
          return null
        }
      }
    }
  }
  return null
}

function fastCache(state: Record<string, unknown>): Record<string, any> {
  return (state as any)._FAST_CACHE ?? state
}

/** Reads one page of a shop's catalog listing (CompanyListingQuery). */
export async function fetchListingPage(
  url: string,
): Promise<{ items: PromListItem[]; total: number; finalUrl: string } | null> {
  let fetched: { html: string; finalUrl: string } | null
  try {
    fetched = await fetchHtml(url)
  } catch (e) {
    // A too-large listing page is unrecoverable, same as any other fetch
    // failure for the caller — keep the null contract.
    if (e instanceof PageTooLargeError) return null
    throw e
  }
  if (!fetched) return null
  const state = extractApolloState(fetched.html)
  if (!state) return null
  const fc = fastCache(state)
  const key = Object.keys(fc).find((k) => k.startsWith('CompanyListingQuery'))
  if (!key) return null
  const page = fc[key]?.result?.listing?.page
  const rawProducts: any[] = page?.products ?? []
  const items: PromListItem[] = rawProducts
    .map((p) => p?.product)
    .filter((p) => p && typeof p.id === 'number' && typeof p.urlText === 'string')
    .map((p) => ({ id: p.id, urlText: p.urlText }))
  return { items, total: Number(page?.total ?? items.length), finalUrl: fetched.finalUrl }
}

/** Builds the next page URL for a shop catalog page (Prom.ua uses `?page=N`, 1-based). */
export function withPage(url: string, page: number): string {
  const u = new URL(url)
  u.searchParams.set('page', String(page))
  return u.toString()
}

function getProductCard(state: Record<string, unknown>) {
  const fc = fastCache(state)
  const key = Object.keys(fc).find((k) => k.startsWith('ProductCardPageQuery'))
  return key ? fc[key]?.result?.product : null
}

// Reads the size/color siblings from `window.ApolloCacheState`'s
// ProductVariationQuery, embedded on every product page that has a choice
// (e.g. clothing sizes). Each sibling is its own Prom.ua product id with its
// own `presence.isAvailable` — the base ProductCardPageQuery only reflects
// stock for the *one* size/color that happened to be fetched, which is why
// products with a choice looked "out of stock" when just one variant was.
function getVariationItems(state: Record<string, unknown>): PromVariationItem[] {
  const fc = fastCache(state)
  const key = Object.keys(fc).find((k) => k.startsWith('ProductVariationQuery'))
  const items: any[] = key ? fc[key]?.result?.variationItems ?? [] : []
  return items
    .map((it) => {
      const product = it?.productItem?.product
      if (!product || typeof product.id !== 'number') return null
      const attributes = (it.attributes || [])
        .filter((a: any) => a?.name)
        .map((a: any) => ({
          name: a.name as string,
          value: (a.values || []).map((v: any) => v.value).join(', '),
        }))
      return {
        promId: product.id as number,
        inStock: product.presence?.isAvailable !== false,
        attributes,
      }
    })
    .filter((v): v is PromVariationItem => v !== null)
}

function parseProductCard(p: any) {
  if (!p) return null
  const images: string[] = (p.images || [])
    .filter((im: unknown): im is string => typeof im === 'string' && im.length > 0)
    .map((im: string) => im.replace(/_w\d+_h\d+_/, '_w2000_h2000_'))
  const breadcrumbs = (p.breadCrumbs?.items || [])
    .filter((b: any) => b.type === 'categoryListing')
    .map((b: any) => ({ alias: b.params?.alias || '', caption: b.caption || '' }))
  const attributes = (p.attributes || []).map((a: any) => ({
    group: a.group || 'Основні',
    name: a.name,
    value: (a.values || []).map((v: any) => v.value).join(', '),
  }))
  const price = toSafePrice(p.hasDiscount ? (p.discountedPrice ?? p.price) : (p.price ?? p.priceOriginal))
  const rawOld = p.hasDiscount && p.priceOriginal ? toSafePrice(p.priceOriginal) : null
  const oldPrice = honestOldPrice(price, rawOld != null && rawOld !== price ? rawOld : null)
  return {
    promId: p.id as number,
    name: decodeHtmlEntities((p.name || '') as string),
    description: (p.descriptionFull || p.descriptionPlain || '') as string,
    price,
    oldPrice,
    sku: (p.sku || '') as string,
    inStock: p.presence?.isAvailable !== false,
    images,
    breadcrumbs,
    attributes,
  }
}

/**
 * Safe price from an untrusted Prom.ua payload: finite, >= 0 and inside
 * numeric(10,2) (< 100M). Anything else (NaN, Infinity, negative, huge,
 * non-numeric strings) is null so the importer can fail the item with a
 * clear message instead of importing a 0/NaN price or 500ing on insert.
 */
export function toSafePrice(v: unknown): number | null {
  const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v) : Number.NaN
  if (!Number.isFinite(n) || n < 0 || n >= 100_000_000) return null
  return n
}

/**
 * Prom.ua listing "discounts" are often a doubled strike-through (exactly 2×).
 * Keep a compare-at only when the markdown looks like a real, smaller cut.
 */
export function honestOldPrice(price: number | null, oldPrice: number | null): number | null {
  if (price == null || oldPrice == null) return null
  if (!(oldPrice > price) || price <= 0) return null
  const ratio = oldPrice / price
  if (ratio >= 1.9 && ratio <= 2.1) return null
  return oldPrice
}

/** Drop Prom.ua marketplace leftovers from <title> / meta description. */
function cutPromCta(s: string): string {
  const lower = s.toLowerCase()
  for (const needle of ['купити на prom.ua', 'купить на prom.ua']) {
    const i = lower.lastIndexOf(needle)
    if (i >= 0) return s.slice(0, i)
  }
  return s
}

function splitTitleParts(s: string): string[] {
  const seps = new Set('|·•')
  const parts: string[] = []
  let cur = ''
  for (const ch of s) {
    if (seps.has(ch)) {
      const t = cur.trim()
      if (t) parts.push(t)
      cur = ''
    } else {
      cur += ch
    }
  }
  const t = cur.trim()
  if (t) parts.push(t)
  return parts
}

export function stripPromMarketplaceCopy(text: string): string {
  let s = cutPromCta(text)
  // Продавец: MR.VOLT / Продавець: MR.VOLT — подпись продавца с маркетплейса,
  // встречается в импортированных meta description целым куском.
  s = s.replace(/продаве[цц]ь?\s*:\s*[^|·•,;]+/gi, '')
  const junk = /prom\.ua|mrvolt|купити на|купить на|україна|украина|київ|киев/i
  const parts = splitTitleParts(s)
    .map((p) => cutPromCta(p).trim())
    .filter((p) => p.length > 0 && !junk.test(p))
  s = parts.join(' ').replace(/\s{2,}/g, ' ').trim()
  const lower = s.toLowerCase()
  for (const label of ['ціна', 'цена']) {
    const i = lower.lastIndexOf(label)
    if (i >= 0 && i >= s.length - 40) {
      s = s.slice(0, i)
      break
    }
  }
  return stripTrailingChars(s, '|:·•, \t').trim()
}

/** The text ends at the quote it began with: an apostrophe inside ("м'яч") belongs to it. */
export function metaDescription(html: string): string {
  const match = html.match(/<meta[^>]+name=["']description["'][^>]*content=(?:"([^"]*)"|'([^']*)')/i)
  return decodeHtmlEntities(match?.[1] ?? match?.[2] ?? '').trim()
}

/** Pulls the rendered `<title>` and `<meta name="description">` out of a fetched product page. */
function extractHeadMeta(html: string): { title: string; description: string } {
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/)
  return {
    title: stripPromMarketplaceCopy(titleMatch ? decodeHtmlEntities(titleMatch[1]).trim() : ''),
    description: stripPromMarketplaceCopy(metaDescription(html)),
  }
}

/** Product path as used on listing pages, e.g. `/ua/p3064633501-slug.html`. */
export function productPath(item: PromListItem): string {
  return `/ua/p${item.id}-${item.urlText}.html`
}

/**
 * Fetches one product's full detail (uk + ru) by its listing item. Returns
 * null if the uk page couldn't be loaded/parsed (ru falls back to uk).
 */
export type FetchProductResult =
  | { ok: true; product: PromProduct }
  | { ok: false; reason: string; url: string }

export async function fetchProduct(origin: string, item: PromListItem): Promise<PromProduct | null> {
  const result = await fetchProductDetailed(origin, item)
  return result.ok ? result.product : null
}

/** Same as fetchProduct but returns the failure reason for logging.
 *  skipRu: for re-imports of existing products, skip the RU page fetch
 *  (it's only a fallback for name/description) to halve the requests. */
export async function fetchProductDetailed(origin: string, item: PromListItem, skipRu = false): Promise<FetchProductResult> {
  const urlUk = `${origin}${productPath(item)}`
  let fetchedUk: { html: string; finalUrl: string } | null
  try {
    fetchedUk = await fetchHtml(urlUk)
  } catch (e) {
    if (e instanceof PageTooLargeError) return { ok: false, reason: 'page_too_large', url: urlUk }
    throw e
  }
  if (!fetchedUk) return { ok: false, reason: 'fetch_failed', url: urlUk }
  const stateUk = extractApolloState(fetchedUk.html)
  if (!stateUk) return { ok: false, reason: 'no_apollo_state', url: fetchedUk.finalUrl }
  const pUk = parseProductCard(getProductCard(stateUk))
  if (!pUk) return { ok: false, reason: 'parse_failed', url: fetchedUk.finalUrl }
  const variationItems = stateUk ? getVariationItems(stateUk).filter((v) => v.promId !== pUk.promId) : []

  // RU page is only a fallback for name/description — skip it on re-imports
  // of existing products to halve the HTTP requests. An oversized RU page
  // is not fatal either: fall back to the UK data, same as any RU failure.
  const urlRu = `${origin}${productPath(item).replace(/^\/ua/, '')}`
  let fetchedRu: { html: string; finalUrl: string } | null = null
  if (!skipRu) {
    try {
      fetchedRu = await fetchHtml(urlRu, 'ru,uk;q=0.8')
    } catch (e) {
      if (e instanceof PageTooLargeError) fetchedRu = null
      else throw e
    }
  }
  const pRu = fetchedRu ? parseProductCard(getProductCard(extractApolloState(fetchedRu.html) ?? {})) : null

  const metaUk = extractHeadMeta(fetchedUk.html)
  const metaRu = fetchedRu ? extractHeadMeta(fetchedRu.html) : { title: '', description: '' }

  return {
    ok: true,
    product: {
    promId: pUk.promId,
    nameUk: pUk.name,
    nameRu: pRu?.name || pUk.name,
    descriptionUk: pUk.description,
    descriptionRu: pRu?.description || pUk.description,
    price: pUk.price,
    oldPrice: pUk.oldPrice,
    sku: pUk.sku,
    inStock: pUk.inStock,
    images: pUk.images,
    breadcrumbsUk: pUk.breadcrumbs,
    breadcrumbsRu: pRu?.breadcrumbs || pUk.breadcrumbs,
    attributesUk: pUk.attributes,
    variationItems,
    metaTitleUk: metaUk.title,
    metaTitleRu: metaRu.title || metaUk.title,
    metaDescriptionUk: metaUk.description,
    metaDescriptionRu: metaRu.description || metaUk.description,
    hasRu: pRu !== null,
    },
  }
}

/** Ukrainian-aware slugify, matching scripts/prom-import-v2.mjs so re-imports stay consistent. */
export function slugify(s: string): string {
  const map: Record<string, string> = {
    а: 'a', б: 'b', в: 'v', г: 'h', ґ: 'g', д: 'd', е: 'e', є: 'ie', ж: 'zh', з: 'z',
    и: 'y', і: 'i', ї: 'i', й: 'i', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p',
    р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'kh', ц: 'ts', ч: 'ch', ш: 'sh',
    щ: 'shch', ь: '', ю: 'iu', я: 'ia', ы: 'y', э: 'e', ё: 'e', ъ: '',
  }
  return stripEdgeDashes(
    s
      .toLowerCase()
      .split('')
      .map((c) => map[c] ?? c)
      .join('')
      .replace(/[^a-z0-9]+/g, '-'),
  ).slice(0, 200)
}
