import type { MetadataRoute } from 'next'
import {
  getSitemapProducts,
  getSitemapCategories,
  getSitemapArticles,
  getSitemapPages,
} from '@/lib/shop/queries'
import { getCanonicalSiteUrl } from '@/lib/seo'
import { getStoreSettingsOrNull } from '@/lib/store-settings'
import { localizedPath } from '@/lib/i18n/config'

// Sitemap must always reflect the current store domain from DB settings.
// Use force-dynamic so a stale cached sitemap never serves localhost URLs.
export const dynamic = 'force-dynamic'

type Entry = MetadataRoute.Sitemap[number]

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Honor the same global "hide from search engines" switch as robots.txt
  // and the Merchant feed. Unreadable settings are a 500, see robots.ts.
  const s = await getStoreSettingsOrNull()
  if (s == null) throw new Error('Store settings are unreadable')
  if (s.seo?.indexingEnabled === false) return []
  const now = new Date()
  // Uses the domain configured in store settings (falls back to env/auto).
  const base = await getCanonicalSiteUrl()
  const abs = (path: string) => `${base}${path}`

  // The store is bilingual: 'uk' is served unprefixed (the default locale),
  // 'ru' under a /ru prefix (see proxy.ts). Every content URL below is listed
  // twice — once per language — each pointing at the other via
  // `alternates.languages` (hreflang) so search engines can index and rank
  // both language versions independently instead of only ever seeing
  // whichever one a stateless crawl request happens to render.
  function bilingual(path: string, rest: Omit<Entry, 'url' | 'alternates'>): Entry[] {
    const ukUrl = abs(path)
    const ruUrl = abs(localizedPath(path, 'ru'))
    const languages = { uk: ukUrl, ru: ruUrl, 'x-default': ukUrl }
    return [
      { ...rest, url: ukUrl, alternates: { languages } },
      { ...rest, url: ruUrl, alternates: { languages } },
    ]
  }

  const staticRoutes: MetadataRoute.Sitemap = [
    ...bilingual('/', { lastModified: now, changeFrequency: 'daily', priority: 1 }),
    ...bilingual('/catalog', { lastModified: now, changeFrequency: 'daily', priority: 0.9 }),
    ...bilingual('/promotions', { lastModified: now, changeFrequency: 'daily', priority: 0.7 }),
    ...bilingual('/articles', { lastModified: now, changeFrequency: 'weekly', priority: 0.6 }),
  ]

  // A failed read throws: search engines keep the previous sitemap on a 500,
  // while a shorter one tells them the missing pages are gone.
  const [products, categories, articleRows, pageRows] = await Promise.all([
    getSitemapProducts(),
    getSitemapCategories(),
    getSitemapArticles(),
    getSitemapPages(),
  ])

  const categoryRoutes: MetadataRoute.Sitemap = categories.flatMap((c) =>
    bilingual(`/category/${c.slug || c.id}`, {
      lastModified: c.updatedAt ?? now,
      changeFrequency: 'weekly',
      priority: 0.7,
    }),
  )

  const productRoutes: MetadataRoute.Sitemap = products.flatMap((p) =>
    bilingual(`/product/${p.slug || p.id}`, {
      lastModified: p.updatedAt ?? now,
      changeFrequency: 'weekly',
      priority: 0.8,
    }),
  )

  const articleRoutes: MetadataRoute.Sitemap = articleRows.flatMap((a) =>
    bilingual(`/articles/${a.slug}`, {
      lastModified: a.updatedAt ?? now,
      changeFrequency: 'monthly',
      priority: 0.5,
    }),
  )

  const pageRoutes: MetadataRoute.Sitemap = pageRows.flatMap((p) =>
    bilingual(`/${p.slug}`, {
      lastModified: p.updatedAt ?? now,
      changeFrequency: 'monthly',
      priority: 0.4,
    }),
  )

  return [...staticRoutes, ...categoryRoutes, ...productRoutes, ...articleRoutes, ...pageRoutes]
}
