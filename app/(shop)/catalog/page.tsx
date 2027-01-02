import type { Metadata } from 'next'
import { PageBlocks } from '@/components/shop/blocks/page-blocks'
import Link from 'next/link'
import { CatalogView } from '@/components/shop/catalog-view'
import { getDesign } from '@/lib/design/current'
import { JsonLd } from '@/components/shop/json-ld'
import { getCatalogProducts, getCatalogFacets, getPriceBounds, getShopCategories, type CatalogParams } from '@/lib/shop/queries'
import { catalogSearchQuery, parseCharFilters } from '@/lib/shop/catalog-search'
import { getServerDictionary, getLocale } from '@/lib/i18n/server'
import { getDictionary } from '@/lib/i18n/dictionaries'
import { localizedPath } from '@/lib/i18n/config'
import { getCanonicalSiteUrl, toAbsolute, buildBreadcrumbLd } from '@/lib/seo'

export const dynamic = 'force-dynamic'

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}): Promise<Metadata> {
  const locale = await getLocale()
  const dict = getDictionary(locale)
  const sp = await searchParams
  const get = (k: string) => (Array.isArray(sp[k]) ? sp[k]?.[0] : sp[k]) as string | undefined
  // Search, filter and paginated views are near-duplicates of the canonical
  // catalog — keep them out of the index while still following links.
  // isFiltered must cover every param parseParams() applies to the selection
  // (discount, popular, price bounds, characteristics, sort), not just search
  // and stock — otherwise filtered URLs stay indexed as duplicates.
  const search = catalogSearchQuery(get)
  const isFiltered =
    Boolean(
      search ||
        get('inStock') ||
        get('discount') === '1' ||
        get('popular') === '1' ||
        get('minPrice') ||
        get('maxPrice') ||
        get('chars') ||
        (get('sort') && get('sort') !== 'popular'),
    ) || Number(get('page') ?? 1) > 1
  // The shop's own categories: it may sell anything.
  const goods = (await getShopCategories(locale).catch(() => [])).filter((c) => !c.parentId).slice(0, 6).map((c) => c.name)
  const title = search ? `${dict.catalog.resultsFor}: «${search}»` : dict.catalog.title
  return {
    title,
    description:
      (locale === 'ru' ? 'Каталог товаров с доставкой по Украине' : 'Каталог товарів з доставкою по Україні') +
      (goods.length > 0 ? `: ${goods.join(', ')}.` : '.'),
    alternates: {
      canonical: localizedPath('/catalog', locale),
      languages: { uk: '/catalog', ru: localizedPath('/catalog', 'ru'), 'x-default': '/catalog' },
    },
    ...(isFiltered ? { robots: { index: false, follow: true } } : {}),
  }
}

function parseParams(sp: Record<string, string | string[] | undefined>): CatalogParams {
  const get = (k: string) => (Array.isArray(sp[k]) ? sp[k]?.[0] : sp[k]) as string | undefined
  const sort = get('sort') as CatalogParams['sort']
  const toPrice = (v: string | undefined) => {
    const n = Number(v)
    return v != null && Number.isFinite(n) && n >= 0 ? n : undefined
  }
  return {
    search: catalogSearchQuery(get) || undefined,
    sort: sort ?? 'popular',
    inStockOnly: get('inStock') === '1',
    discountOnly: get('discount') === '1',
    popularOnly: get('popular') === '1',
    minPrice: toPrice(get('minPrice')),
    maxPrice: toPrice(get('maxPrice')),
    charFilters: parseCharFilters(get('chars')),
    page: Number(get('page') ?? 1),
    perPage: 24,
  }
}

export default async function CatalogPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const sp = await searchParams
  const { locale, dict } = await getServerDictionary()
  const params = { ...parseParams(sp), page: 1 }
  const { shop } = await getDesign()
  const [{ items, total, page, perPage }, categories, priceBounds, facets] = await Promise.all([
    getCatalogProducts({ ...params, locale }),
    getShopCategories(locale),
    getPriceBounds(params),
    getCatalogFacets({ ...params, furniture: shop.ctFurniture === true }),
  ])
  const topCategories = shop.ctNoChips === true ? [] : categories.filter((c) => !c.parentId)

  // Admin SEO settings (if configured) take priority over env vars, matching
  // the domain used by sitemap.xml / robots.txt / metadataBase.
  const siteUrl = await getCanonicalSiteUrl()
  const abs = (path: string) => toAbsolute(siteUrl, path)
  const lp = (path: string) => localizedPath(path, locale)
  const breadcrumbLd = buildBreadcrumbLd(
    [
      { name: dict.common.home, path: lp('/') },
      { name: dict.common.catalog, path: lp('/catalog') },
    ],
    siteUrl,
  )
  const itemListLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    numberOfItems: items.length,
    itemListElement: items.map((p, i) => ({
      '@type': 'ListItem',
      position: (page - 1) * perPage + i + 1,
      url: abs(lp(`/product/${p.slug}`)),
      name: p.name,
    })),
  }

  return (
    <PageBlocks page="catalog" locale={locale}>
      <div className="mx-auto max-w-7xl px-3 py-4 sm:px-4 lg:px-8 lg:py-8">
        <JsonLd data={[breadcrumbLd, itemListLd]} />
        <nav className="mb-3 hidden text-sm text-muted-foreground lg:block">
          <Link href={lp('/')} className="hover:text-primary">{dict.common.home}</Link>
          <span className="mx-2">/</span>
          <span className="text-foreground">{dict.common.catalog}</span>
        </nav>
        <h1 className="mb-4 text-xl font-bold tracking-tight text-foreground lg:mb-6 lg:text-3xl">
          {params.search
            ? `${dict.catalog.resultsFor}: «${params.search}»`
            : params.popularOnly
              ? dict.home.popular
              : params.discountOnly
                ? dict.catalog.discountOnly
                : dict.catalog.title}
        </h1>
        {params.discountOnly && (
          <p className="mb-4 -mt-2 text-sm text-muted-foreground">
            <Link href={lp('/promotions')} className="font-medium text-primary hover:underline">
              {dict.catalog.viewAllPromotions} →
            </Link>
          </p>
        )}

        {topCategories.length > 0 && (
          <div className="-mx-3 mb-4 flex flex-nowrap gap-2 overflow-x-auto px-3 pb-1 [scrollbar-width:none] sm:-mx-4 sm:px-4 lg:hidden [&::-webkit-scrollbar]:hidden">
            {topCategories.map((cat) => (
              <Link
                key={cat.id}
                href={lp(`/category/${cat.slug}`)}
                className="shrink-0 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground"
              >
                {cat.name}
              </Link>
            ))}
          </div>
        )}

        <div className="space-y-6">
          {topCategories.length > 0 && (
            <div className="hidden flex-nowrap gap-2 overflow-x-auto pb-1 [scrollbar-width:none] lg:flex [&::-webkit-scrollbar]:hidden">
              {topCategories.map((cat) => (
                <Link
                  key={cat.id}
                  href={lp(`/category/${cat.slug}`)}
                  className="shrink-0 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground"
                >
                  {cat.name}
                </Link>
              ))}
            </div>
          )}

          <CatalogView
            total={total}
            priceBounds={priceBounds}
            facets={facets}
            items={items}
            params={{ ...params, page: undefined, perPage, locale }}
            gridClassName="product-grid"
            listKey={`${locale}|${params.search ?? ''}|${params.sort}|${params.inStockOnly}|${params.discountOnly}|${params.popularOnly}|${params.minPrice ?? ''}|${params.maxPrice ?? ''}|${JSON.stringify(params.charFilters ?? [])}`}
          />
        </div>
      </div>
    </PageBlocks>
  )
}
