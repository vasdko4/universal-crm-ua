import type { Metadata } from 'next'
import { PageBlocks } from '@/components/shop/blocks/page-blocks'
import { infoPage } from '@/lib/design/pages'
import { notFound, permanentRedirect, redirect } from 'next/navigation'
import sanitizeHtml from 'sanitize-html'
import { RICH_TEXT_SANITIZE_OPTIONS, textStart } from '@/lib/shop/sanitize'
import { getPageBySlug, pageTwinOf } from '@/lib/shop/pages'
import { getProductBySlug } from '@/lib/shop/queries'
import { getServerDictionary } from '@/lib/i18n/server'
import { localizedPath, type Locale } from '@/lib/i18n/config'
import { canonicalUrl, getCanonicalSiteUrl } from '@/lib/seo'

export const dynamic = 'force-dynamic'

/** An address without a page: its twin, a product under its old address, or a real 404. */
async function goElsewhere(slug: string, locale: Locale): Promise<never> {
  const twin = await pageTwinOf(slug)
  // Browsers remember a 308 for good: it is only for the address the page is going to keep.
  if (twin) (twin.main ? permanentRedirect : redirect)(localizedPath(`/${twin.slug}`, locale))
  // Legacy /p/<product-slug> links land here through the proxy's /p/ → /<slug>
  // canonicalization, and a product slug has no info page. 308 and not redirect() (307):
  // with a temporary one Google kept the old URL indexed as "Page with redirect".
  const data = await getProductBySlug(slug, locale)
  if (data) permanentRedirect(localizedPath(`/product/${data.product.slug || slug}`, locale), 'replace')
  notFound()
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const { locale } = await getServerDictionary()
  const page = await getPageBySlug(slug, locale)
  if (!page) {
    return goElsewhere(slug, locale)
  }
  const path = `/${slug}`
  const siteUrl = await getCanonicalSiteUrl()
  const description = page.metaDescription || textStart(page.content)
  return {
    title: page.metaTitle || page.title,
    description,
    alternates: {
      canonical: await canonicalUrl(localizedPath(path, locale)),
      languages: { uk: path, ru: localizedPath(path, 'ru'), 'x-default': path },
    },
    openGraph: {
      title: page.metaTitle || page.title,
      description,
      type: 'website',
      url: `${siteUrl}${localizedPath(path, locale)}`,
    },
  }
}

export default async function InfoPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const { dict, locale } = await getServerDictionary()
  const page = await getPageBySlug(slug, locale)
  if (!page) {
    return goElsewhere(slug, locale)
  }

  const html = sanitizeHtml(page.content || '', RICH_TEXT_SANITIZE_OPTIONS)

  return (
    <PageBlocks page={infoPage(slug)} locale={locale}>
      <div className="container mx-auto max-w-3xl px-4 py-8">
        <h1 className="mb-6 text-2xl font-bold sm:text-3xl">{page.title}</h1>
        <div
          className="prose prose-sm max-w-none sm:prose-base dark:prose-invert"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      </div>
    </PageBlocks>
  )
}
