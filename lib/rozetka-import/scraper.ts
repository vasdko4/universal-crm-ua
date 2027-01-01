// Imports a Rozetka seller's products
// (https://rozetka.com.ua/ua/seller/<slug>/goods/). No login/API key.
//
// Primary path is Rozetka's public JSON backends, which answer from
// datacenter IPs where the storefront HTML is Cloudflare-challenged
// (verified live 2027-01-01, seller kraftdm; endpoint shapes cross-checked
// against the MIT-licensed rozetka-mcp project, github.com/sdziupin):
//   search.rozetka.com.ua/<lang>/search/api/v6/  — goods ids; the seller
//     filter is the numeric seller_id (slug alone does not resolve), and a
//     non-empty text query is required, so seller goods are enumerated by
//     a dictionary of broad terms and deduped by id.
//   product-api.rozetka.com.ua/v4/goods/get-main | get-goods-description |
//     get-characteristic — title/price/old price/sell_status/isPreorder/
//     images/breadcrumbs/seller_id, description, characteristics.
// Language is the lang query parameter (ua|ru) on product-api and the
// /ua|/ru path segment on search; both locales are fetched, ru falls back
// to uk when missing. xl-catalog-api/common-api are Cloudflare-challenged
// from datacenter IPs (403 live) and are not used.
//
// HTML scraping of the storefront (JSON-LD Product, price blocks, gallery,
// dt/dd characteristics) stays as fallback when the JSON API fails, and
// as the seller_id resolver: one listing product id -> get-main seller_id.
// A seller URL may also carry ?seller_id=<id> explicitly.

import { decodeHtmlEntities } from '@/lib/html-entities'
import { fetchWithTimeout } from '@/lib/http'
import { readCappedText, slugify, toSafePrice, honestOldPrice } from '@/lib/prom-import/scraper'

export { slugify }

const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36'
const MAX_REDIRECTS = 5

const SAFE_PATH = /^\/[A-Za-z0-9/._\-]*$/
const SAFE_SEARCH = /^\?[A-Za-z0-9=&._\-+%]*$/

/**
 * Rebuild a Rozetka URL from host literals (never interpolate the parsed
 * hostname) — same SSRF pattern as sanitizePromUrl.
 */
export function sanitizeRozetkaUrl(value: string): string | null {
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
    case 'rozetka.com.ua':
      return `https://rozetka.com.ua${path}${search}`
    case 'www.rozetka.com.ua':
      return `https://www.rozetka.com.ua${path}${search}`
    // Public JSON backends only; xl-catalog-api/common-api stay out
    // (Cloudflare-challenged from datacenter IPs anyway).
    case 'search.rozetka.com.ua':
      return `https://search.rozetka.com.ua${path}${search}`
    case 'product-api.rozetka.com.ua':
      return `https://product-api.rozetka.com.ua${path}${search}`
    default:
      return null
  }
}

export function isAllowedRozetkaUrl(value: string): boolean {
  return sanitizeRozetkaUrl(value) != null
}

/** Seller goods URL: /ua/seller/<slug>/goods/ or /seller/<slug>/goods/. */
export function isRozetkaSellerGoodsUrl(value: string): boolean {
  const safe = sanitizeRozetkaUrl(value)
  if (!safe) return false
  return /^\/(ua\/)?seller\/[A-Za-z0-9._\-]+\/goods\/?$/.test(new URL(safe).pathname)
}

export type RozetkaListItem = { id: number; path: string }

export type RozetkaAvailability = 'in_stock' | 'preorder' | 'out_of_stock'

export type RozetkaProduct = {
  rozetkaId: number
  nameUk: string
  nameRu: string
  descriptionUk: string
  descriptionRu: string
  price: number | null
  oldPrice: number | null
  availability: RozetkaAvailability
  images: string[]
  /** Breadcrumb category names, root first, product itself excluded. */
  categoriesUk: string[]
  categoriesRu: string[]
  brand: string
  attributesUk: { name: string; value: string }[]
  /** Same characteristics in Russian; the DB stores one language (uk). */
  attributesRu: { name: string; value: string }[]
  metaTitleUk: string
  metaDescriptionUk: string
  hasRu: boolean
}

/** SKU the importer stores: stable dedup key across re-imports. */
export function rozetkaSku(id: number): string {
  return `RZ-${id}`
}

async function fetchHtml(url: string, lang = 'uk,ru;q=0.9'): Promise<{ html: string; finalUrl: string } | null> {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      let currentUrl = url
      for (let redirects = 0; redirects <= MAX_REDIRECTS; redirects++) {
        const safeUrl = sanitizeRozetkaUrl(currentUrl)
        if (!safeUrl) return null
        const res = await fetchWithTimeout(safeUrl, {
          headers: { 'user-agent': USER_AGENT, 'accept-language': lang },
          redirect: 'manual',
          timeoutMs: 20_000,
          label: 'Rozetka import fetch',
        })
        if (res.status >= 300 && res.status < 400) {
          const location = res.headers.get('location')
          if (!location || redirects === MAX_REDIRECTS) return null
          currentUrl = new URL(location, safeUrl).toString()
          continue
        }
        if (res.ok) return { html: await readCappedText(res, safeUrl), finalUrl: safeUrl }
        if (res.status === 404) return null
        // 403 = Cloudflare challenge from this host; retrying rarely helps,
        // but one spaced retry is cheap. The caller reports the failure.
        break
      }
    } catch {
      // fall through to retry
    }
    await new Promise((r) => setTimeout(r, 1500 * attempt))
  }
  return null
}

/**
 * Product links on a listing page. Rozetka product URL: /ua/<id>/p<id>/
 * (uk) or /<id>/p<id>/ (ru); some links carry a slug segment before p<id>.
 */
export function parseListingHtml(html: string): RozetkaListItem[] {
  const seen = new Map<number, RozetkaListItem>()
  const re = /href="((?:https:\/\/rozetka\.com\.ua)?\/(?:ua\/)?[A-Za-z0-9._\-]*\/?p(\d+)\/?)"/g
  for (const m of html.matchAll(re)) {
    const id = Number(m[2])
    if (!Number.isSafeInteger(id) || id <= 0 || seen.has(id)) continue
    let path = m[1].replace(/^https:\/\/rozetka\.com\.ua/, '')
    if (!path.endsWith('/')) path += '/'
    seen.set(id, { id, path })
  }
  return Array.from(seen.values())
}

/** Next listing page URLs to try, most likely first. */
export function listingPageUrls(baseUrl: string, page: number): string[] {
  const u = new URL(baseUrl)
  const path = u.pathname.endsWith('/') ? u.pathname : `${u.pathname}/`
  const segment = `${u.origin}${path.replace(/page=\d+\/$/, '')}page=${page}/`
  const query = new URL(baseUrl)
  query.searchParams.set('page', String(page))
  return [segment, query.toString()]
}

export async function fetchListingPage(
  url: string,
): Promise<{ items: RozetkaListItem[]; finalUrl: string } | null> {
  const fetched = await fetchHtml(url).catch(() => null)
  if (!fetched) return null
  return { items: parseListingHtml(fetched.html), finalUrl: fetched.finalUrl }
}

// ---------- product page parsing (pure, unit-tested) ----------

function stripTags(html: string): string {
  return decodeHtmlEntities(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(p|div|li|h[1-6])>/gi, '\n')
      .replace(/<[^>]+>/g, ' '),
  )
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s*\n+/g, '\n')
    .trim()
}

function paragraphsToHtml(text: string): string {
  if (!text) return ''
  if (/<(p|ul|ol|div|br)\b/i.test(text)) return text
  return text
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => `<p>${p}</p>`)
    .join('')
}

/** All JSON-LD blocks of the page, flattened (arrays and @graph included). */
export function extractJsonLd(html: string): Record<string, unknown>[] {
  const out: Record<string, unknown>[] = []
  const re = /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi
  for (const m of html.matchAll(re)) {
    try {
      const parsed = JSON.parse(m[1].trim())
      const items = Array.isArray(parsed) ? parsed : [parsed]
      for (const item of items) {
        if (item && typeof item === 'object') {
          out.push(item as Record<string, unknown>)
          const graph = (item as Record<string, unknown>)['@graph']
          if (Array.isArray(graph)) {
            for (const g of graph) if (g && typeof g === 'object') out.push(g as Record<string, unknown>)
          }
        }
      }
    } catch {
      // broken block — other fallbacks still apply
    }
  }
  return out
}

function asRecord(v: unknown): Record<string, unknown> | null {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : null
}

function jsonLdProduct(html: string): Record<string, unknown> | null {
  return (
    extractJsonLd(html).find((b) => {
      const t = b['@type']
      return t === 'Product' || (Array.isArray(t) && t.includes('Product'))
    }) ?? null
  )
}

function jsonLdBreadcrumbs(html: string): string[] {
  const block = extractJsonLd(html).find((b) => b['@type'] === 'BreadcrumbList')
  const items = Array.isArray(block?.itemListElement) ? block.itemListElement : []
  return items
    .map((it) => {
      const r = asRecord(it)
      const item = asRecord(r?.item)
      return String(r?.name ?? item?.name ?? '').trim()
    })
    .filter(Boolean)
}

export function parsePriceText(text: string): number | null {
  const cleaned = text.replace(/[\s  ]/g, '').replace(',', '.').replace(/[^\d.]/g, '')
  return toSafePrice(cleaned === '' ? null : Number(cleaned))
}

export function availabilityFromText(text: string): RozetkaAvailability | null {
  const t = text.toLowerCase()
  if (/передзамовлення|предзаказ|preorder|pre-order/.test(t)) return 'preorder'
  if (/немає в наявності|нет в наличии|закінчився|закончился|outofstock|out of stock|soldout/.test(t)) {
    return 'out_of_stock'
  }
  if (/є в наявності|есть в наличии|в наявності|instock|in stock/.test(t)) return 'in_stock'
  return null
}

/** Gallery images on Rozetka's content CDN, largest known size, deduped. */
export function parseGalleryImages(html: string): string[] {
  const seen = new Map<string, string>()
  const re = /https:\/\/content\d*\.rozetka\.com\.ua\/goods\/images\/(?:big_tile|big|original|preview|small)\/(\d+)\.(jpg|jpeg|png|webp)/gi
  for (const m of html.matchAll(re)) {
    const key = m[1]
    if (!seen.has(key)) {
      seen.set(key, m[0].replace(/\/goods\/images\/(?:big_tile|preview|small)\//, '/goods/images/big/'))
    }
  }
  return Array.from(seen.values())
}

/** Characteristics from dt/dd pairs or name/value list items. */
export function parseCharacteristics(html: string): { name: string; value: string }[] {
  const out: { name: string; value: string }[] = []
  const seen = new Set<string>()
  const push = (name: string, value: string) => {
    const n = stripTags(name).replace(/:$/, '').trim()
    const v = stripTags(value).trim()
    if (!n || !v || n.length > 120 || v.length > 500 || seen.has(n.toLowerCase())) return
    seen.add(n.toLowerCase())
    out.push({ name: n, value: v })
  }
  for (const m of html.matchAll(/<dt[^>]*>([\s\S]*?)<\/dt>\s*<dd[^>]*>([\s\S]*?)<\/dd>/gi)) push(m[1], m[2])
  if (out.length === 0) {
    const re = /characteristics[^"]*"[^>]*>[\s\S]*?<(?:span|div)[^>]*class="[^"]*(?:name|label)[^"]*"[^>]*>([\s\S]*?)<\/(?:span|div)>[\s\S]*?<(?:span|div)[^>]*class="[^"]*value[^"]*"[^>]*>([\s\S]*?)<\/(?:span|div)>/gi
    for (const m of html.matchAll(re)) push(m[1], m[2])
  }
  return out.slice(0, 60)
}

function htmlPrice(html: string, classNeedle: string): number | null {
  const re = new RegExp(`class="[^"]*${classNeedle}[^"]*"[^>]*>([\\s\\S]*?)<`, 'i')
  const m = html.match(re)
  return m ? parsePriceText(stripTags(m[1])) : null
}

export type ParsedRozetkaPage = Omit<
  RozetkaProduct,
  'nameRu' | 'descriptionRu' | 'categoriesRu' | 'attributesRu' | 'hasRu'
> & { name: string; description: string; categories: string[] }

/** Parse one product page (either language) into the shared shape. */
export function parseProductHtml(html: string, fallbackId: number): ParsedRozetkaPage | null {
  const ld = jsonLdProduct(html)
  const offersRaw = ld?.offers
  const offers = asRecord(Array.isArray(offersRaw) ? offersRaw[0] : offersRaw)

  const titleTag = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? ''
  const h1 = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1] ?? ''
  const name = decodeHtmlEntities(
    String(ld?.name ?? stripTags(h1) ?? '').trim() ||
      stripTags(titleTag).replace(/\s*[–—-]\s*купити.*$/i, '').trim(),
  )
  if (!name) return null

  const codeMatch = html.match(/(?:Код|код)\s*[:：]?\s*(\d{6,})/)
  const rozetkaId = Number(ld?.sku ?? ld?.mpn ?? codeMatch?.[1] ?? fallbackId) || fallbackId

  let price = toSafePrice(offers?.price as number | string | undefined)
  if (price == null) {
    price =
      htmlPrice(html, 'product-prices__big') ??
      htmlPrice(html, 'goods-tile__price-value') ??
      htmlPrice(html, 'price-value')
  }
  let oldPrice =
    htmlPrice(html, 'product-prices__small') ??
    htmlPrice(html, 'goods-tile__price--old') ??
    htmlPrice(html, 'price--old')
  oldPrice = honestOldPrice(price, oldPrice)

  const availability =
    availabilityFromText(String(offers?.availability ?? '')) ??
    availabilityFromText(stripTags(html.slice(0, 200_000))) ??
    'out_of_stock'

  const ldImages = (Array.isArray(ld?.image) ? ld.image : ld?.image ? [ld.image] : [])
    .map((im) => (typeof im === 'string' ? im : String(asRecord(im)?.url ?? '')))
    .filter((u) => u.startsWith('https://content'))
  const images = Array.from(new Set([...parseGalleryImages(html), ...ldImages])).slice(0, 20)

  const descriptionRaw = String(ld?.description ?? '')
  const description = paragraphsToHtml(
    descriptionRaw.includes('<') ? descriptionRaw : stripTags(descriptionRaw),
  )

  const brandRaw = ld?.brand
  const brand = String(asRecord(brandRaw)?.name ?? (typeof brandRaw === 'string' ? brandRaw : '')).trim()

  const crumbs = jsonLdBreadcrumbs(html)
  // Last breadcrumb is the product itself; first is usually the home page.
  const categories = crumbs
    .slice(0, -1)
    .filter((c) => !/^(rozetka|головна|главная)$/i.test(c))
    .slice(-3)

  const metaDescription =
    html.match(/<meta[^>]+name=["']description["'][^>]*content=["']([^"']*)["']/i)?.[1] ?? ''

  return {
    rozetkaId,
    name,
    nameUk: name,
    description,
    descriptionUk: description,
    price,
    oldPrice,
    availability,
    images,
    categories,
    categoriesUk: categories,
    brand,
    attributesUk: parseCharacteristics(html),
    metaTitleUk: stripTags(titleTag).replace(/\s*[–—-]\s*купити.*$/i, '').slice(0, 255),
    metaDescriptionUk: decodeHtmlEntities(metaDescription).trim(),
  }
}

// ---------- public JSON API (primary path) ----------

export type RozetkaLang = 'ua' | 'ru'

function apiUrl(host: 'search.rozetka.com.ua' | 'product-api.rozetka.com.ua', path: string, params: Record<string, string>): string {
  const qs = new URLSearchParams({ 'front-type': 'xl', country: 'UA', ...params })
  return `https://${host}${path}?${qs.toString()}`
}

async function fetchJson(url: string): Promise<unknown | null> {
  const safeUrl = sanitizeRozetkaUrl(url)
  if (!safeUrl) return null
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const res = await fetchWithTimeout(safeUrl, {
        headers: {
          'user-agent': USER_AGENT,
          accept: 'application/json',
          referer: 'https://rozetka.com.ua/ua/',
        },
        redirect: 'manual',
        timeoutMs: 20_000,
        label: 'Rozetka import API fetch',
      })
      if (res.ok) return JSON.parse(await readCappedText(res, safeUrl)) as unknown
      if (res.status === 404 || res.status === 400) return null
    } catch {
      // retry once below
    }
    await new Promise((r) => setTimeout(r, 1000 * attempt))
  }
  return null
}

function dataRecord(json: unknown): Record<string, unknown> | null {
  const root = asRecord(json)
  return asRecord(root?.data) ?? root
}

/** Goods ids + pagination from one search API response. */
export function parseSearchApiResponse(json: unknown): { ids: number[]; totalPages: number; found: number } {
  const data = dataRecord(json)
  const goods = Array.isArray(data?.goods) ? data.goods : []
  const ids = goods
    .map((g) => Number(asRecord(g)?.id))
    .filter((id) => Number.isSafeInteger(id) && id > 0)
  const pagination = asRecord(data?.pagination)
  const quantities = asRecord(data?.quantities)
  return {
    ids,
    totalPages: Number(pagination?.total_pages) || 0,
    found: Number(quantities?.goods_quantity_found) || ids.length,
  }
}

export function availabilityFromApi(main: Record<string, unknown>): RozetkaAvailability {
  if (main.isPreorder === true) return 'preorder'
  const sell = String(main.sell_status ?? '').toLowerCase()
  if (sell === 'available') return 'in_stock'
  if (sell === 'preorder' || sell === 'pre_order') return 'preorder'
  return 'out_of_stock'
}

export type ParsedRozetkaApiMain = {
  rozetkaId: number
  sellerId: number | null
  name: string
  price: number | null
  oldPrice: number | null
  availability: RozetkaAvailability
  images: string[]
  categories: string[]
  brand: string
}

/** product-api get-main payload (one language). */
export function parseProductApiMain(json: unknown, fallbackId: number): ParsedRozetkaApiMain | null {
  const d = dataRecord(json)
  if (!d) return null
  const name = String(d.title ?? '').trim()
  if (!name) return null
  const price = toSafePrice(d.price as number | string | undefined)
  const images: string[] = []
  for (const im of Array.isArray(d.images) ? d.images : []) {
    const rec = asRecord(im)
    const url = String(asRecord(rec?.original)?.url ?? asRecord(rec?.big)?.url ?? '')
    if (/^https:\/\/content\d*\.rozetka\.com\.ua\//.test(url) && !images.includes(url)) images.push(url)
  }
  const crumbs = (Array.isArray(d.breadcrumbs) ? d.breadcrumbs : [])
    .map((c) => String(asRecord(c)?.title ?? '').trim())
    .filter(Boolean)
  return {
    rozetkaId: Number(d.id) || fallbackId,
    sellerId: Number(d.seller_id) || null,
    name,
    price,
    oldPrice: honestOldPrice(price, toSafePrice(d.old_price as number | string | undefined)),
    availability: availabilityFromApi(d),
    images: images.slice(0, 20),
    // Breadcrumbs are root-first category names (no product at the end).
    categories: crumbs.filter((c) => !/^(rozetka|головна|главная)$/i.test(c)).slice(-3),
    brand: String(d.brand_name ?? d.brand ?? '').trim(),
  }
}

/** product-api get-goods-description payload -> description HTML. */
export function parseProductApiDescription(json: unknown): string {
  const text = String(dataRecord(json)?.text ?? '').trim()
  return text ? paragraphsToHtml(text.includes('<') ? text : stripTags(text)) : ''
}

/** product-api get-characteristic payload -> name/value pairs. */
export function parseProductApiCharacteristics(json: unknown): { name: string; value: string }[] {
  const root = asRecord(json)
  const groups = Array.isArray(root?.data) ? root.data : []
  const out: { name: string; value: string }[] = []
  const seen = new Set<string>()
  for (const group of groups) {
    for (const option of Array.isArray(asRecord(group)?.options) ? (asRecord(group)!.options as unknown[]) : []) {
      const o = asRecord(option)
      const name = String(o?.title ?? '').trim()
      const values = (Array.isArray(o?.values) ? o.values : [])
        .map((v) => String(asRecord(v)?.title ?? '').trim())
        .filter(Boolean)
      const value = values.join(', ')
      if (!name || !value || seen.has(name.toLowerCase())) continue
      seen.add(name.toLowerCase())
      out.push({ name, value })
    }
  }
  return out.slice(0, 60)
}

async function fetchProductApiMain(id: number, lang: RozetkaLang): Promise<ParsedRozetkaApiMain | null> {
  const json = await fetchJson(
    apiUrl('product-api.rozetka.com.ua', '/v4/goods/get-main', { lang, goodsId: String(id) }),
  )
  return json ? parseProductApiMain(json, id) : null
}

/** Numeric seller_id for one known product id (slug alone does not resolve). */
export async function resolveRozetkaSellerId(productId: number): Promise<number | null> {
  return (await fetchProductApiMain(productId, 'ua'))?.sellerId ?? null
}

/** Explicit ?seller_id=<id> on the seller URL, when the admin added it. */
export function sellerIdFromUrl(value: string): number | null {
  const safe = sanitizeRozetkaUrl(value)
  if (!safe) return null
  const id = Number(new URL(safe).searchParams.get('seller_id'))
  return Number.isSafeInteger(id) && id > 0 ? id : null
}

// Search requires a non-empty text query even with seller_id, so seller
// goods are enumerated with broad terms and deduped. Furniture-heavy
// (the known seller) plus generic catalogue words; each term paginates.
export const SELLER_SEARCH_TERMS = [
  'меблів', 'диван', 'ліжко', 'крісло', 'комплект', 'стіл', 'стілець', 'шафа',
  'комод', 'тумба', 'куточок', 'тахта', 'пуф', 'матрац', 'полиця', 'дзеркало',
  'стелаж', 'вішалка', 'велюр', 'см', 'механізм', 'розкладний', 'спальне',
  'кухонний', 'товар', 'набір', 'модель', 'колір', 'розмір', 'матеріал',
]

/**
 * All product ids of a seller via the search API (ids only; details come
 * from product-api). Returns [] when the API does not answer.
 */
export async function fetchSellerProductIdsViaApi(
  sellerId: number,
  maxProducts: number,
): Promise<RozetkaListItem[]> {
  const seen = new Map<number, RozetkaListItem>()
  for (const term of SELLER_SEARCH_TERMS) {
    if (seen.size >= maxProducts) break
    for (let page = 1; page <= 20 && seen.size < maxProducts; page++) {
      const json = await fetchJson(
        apiUrl('search.rozetka.com.ua', '/ua/search/api/v6/', {
          lang: 'ua',
          page: String(page),
          seller_id: String(sellerId),
          text: term,
          redirected: '1',
        }),
      )
      if (!json) break
      const { ids, totalPages } = parseSearchApiResponse(json)
      for (const id of ids) {
        if (!seen.has(id)) seen.set(id, { id, path: `/ua/${id}/p${id}/` })
      }
      if (page >= totalPages || ids.length === 0) break
      await new Promise((r) => setTimeout(r, 250))
    }
    await new Promise((r) => setTimeout(r, 250))
  }
  return Array.from(seen.values()).slice(0, maxProducts)
}

/** One product via product-api in both locales; null when API fails. */
async function fetchRozetkaProductViaApi(
  item: RozetkaListItem,
  skipRu: boolean,
): Promise<RozetkaProduct | null> {
  const [mainUk, descUkJson, charsUkJson] = await Promise.all([
    fetchProductApiMain(item.id, 'ua'),
    fetchJson(apiUrl('product-api.rozetka.com.ua', '/v4/goods/get-goods-description', { lang: 'ua', goodsId: String(item.id) })),
    fetchJson(apiUrl('product-api.rozetka.com.ua', '/v4/goods/get-characteristic', { lang: 'ua', goodsId: String(item.id) })),
  ])
  if (!mainUk) return null

  let mainRu: ParsedRozetkaApiMain | null = null
  let descriptionRu = ''
  let attributesRu: { name: string; value: string }[] = []
  if (!skipRu) {
    const [ruMain, descRuJson, charsRuJson] = await Promise.all([
      fetchProductApiMain(item.id, 'ru'),
      fetchJson(apiUrl('product-api.rozetka.com.ua', '/v4/goods/get-goods-description', { lang: 'ru', goodsId: String(item.id) })),
      fetchJson(apiUrl('product-api.rozetka.com.ua', '/v4/goods/get-characteristic', { lang: 'ru', goodsId: String(item.id) })),
    ])
    mainRu = ruMain
    descriptionRu = descRuJson ? parseProductApiDescription(descRuJson) : ''
    attributesRu = charsRuJson ? parseProductApiCharacteristics(charsRuJson) : []
  }

  const descriptionUk = descUkJson ? parseProductApiDescription(descUkJson) : ''
  const attributesUk = charsUkJson ? parseProductApiCharacteristics(charsUkJson) : []
  const hasRu = mainRu !== null && mainRu.name !== mainUk.name
  return {
    rozetkaId: mainUk.rozetkaId || item.id,
    nameUk: mainUk.name,
    nameRu: mainRu?.name || mainUk.name,
    descriptionUk,
    descriptionRu: descriptionRu || descriptionUk,
    price: mainUk.price,
    oldPrice: mainUk.oldPrice,
    availability: mainUk.availability,
    images: mainUk.images,
    categoriesUk: mainUk.categories,
    categoriesRu: mainRu?.categories?.length ? mainRu.categories : mainUk.categories,
    brand: mainUk.brand,
    attributesUk,
    attributesRu: attributesRu.length ? attributesRu : attributesUk,
    metaTitleUk: mainUk.name.slice(0, 255),
    metaDescriptionUk: stripTags(descriptionUk).slice(0, 300),
    hasRu,
  }
}

export type FetchRozetkaResult =
  | { ok: true; product: RozetkaProduct }
  | { ok: false; reason: string; url: string }

/**
 * Fetches one product (uk + ru): JSON API first, storefront HTML as
 * fallback. The uk path comes from the listing; the ru page is the same
 * path without the /ua prefix.
 */
export async function fetchRozetkaProductDetailed(
  item: RozetkaListItem,
  skipRu = false,
): Promise<FetchRozetkaResult> {
  const viaApi = await fetchRozetkaProductViaApi(item, skipRu).catch(() => null)
  if (viaApi) return { ok: true, product: viaApi }

  const ukPath = item.path.startsWith('/ua/') ? item.path : `/ua${item.path}`
  const urlUk = `https://rozetka.com.ua${ukPath}`
  const fetchedUk = await fetchHtml(urlUk).catch(() => null)
  if (!fetchedUk) return { ok: false, reason: 'fetch_failed', url: urlUk }
  const uk = parseProductHtml(fetchedUk.html, item.id)
  if (!uk) return { ok: false, reason: 'parse_failed', url: fetchedUk.finalUrl }

  // Characteristics often live on their own tab; merge if the main page
  // carried none. Best-effort: a missing tab never fails the product.
  let attributes = uk.attributesUk
  if (attributes.length === 0) {
    const chars = await fetchHtml(`${urlUk}characteristics/`).catch(() => null)
    if (chars) attributes = parseCharacteristics(chars.html)
  }

  let ru: ParsedRozetkaPage | null = null
  if (!skipRu) {
    const urlRu = `https://rozetka.com.ua${ukPath.replace(/^\/ua/, '')}`
    const fetchedRu = await fetchHtml(urlRu, 'ru,uk;q=0.8').catch(() => null)
    if (fetchedRu) ru = parseProductHtml(fetchedRu.html, item.id)
  }

  return {
    ok: true,
    product: {
      rozetkaId: uk.rozetkaId || item.id,
      nameUk: uk.name,
      nameRu: ru?.name || uk.name,
      descriptionUk: uk.description,
      descriptionRu: ru?.description || uk.description,
      price: uk.price,
      oldPrice: uk.oldPrice,
      availability: uk.availability,
      images: uk.images,
      categoriesUk: uk.categories,
      categoriesRu: ru?.categories?.length ? ru.categories : uk.categories,
      brand: uk.brand,
      attributesUk: attributes,
      attributesRu: attributes,
      metaTitleUk: uk.metaTitleUk,
      metaDescriptionUk: uk.metaDescriptionUk,
      hasRu: ru !== null,
    },
  }
}
