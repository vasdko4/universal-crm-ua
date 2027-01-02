import 'server-only'
import { and, asc, eq, inArray } from 'drizzle-orm'
import { db } from '@/lib/db'
import { pages } from '@/lib/db/schema'
import { ownMeta, pickLocalized, type Locale } from '@/lib/i18n/config'

/**
 * RU copy for the Universal Magazine demo pages that were seeded without title_ru /
 * content_ru, and with Russian titles in the Ukrainian column (`seeded`). Only applied when the stored UK body still matches the seed, so
 * a merchant who rewrote those pages is never overwritten.
 */
const DEMO_RU_PAGES: Record<string, { seeded: string; titleUk: string; contentNeedle: string; titleRu: string; contentRu: string }> = {
  about: {
    seeded: 'О компании',
    titleUk: 'Про компанію',
    contentNeedle: 'Ми продаємо якісну електроніку з 2015 року',
    titleRu: 'О компании',
    contentRu: '<h2>О нашем магазине</h2><p>Мы продаём качественную электронику с 2015 года.</p>',
  },
  'delivery-payment': {
    seeded: 'Доставка и оплата',
    titleUk: 'Доставка та оплата',
    contentNeedle: 'Доставляємо Новою Поштою та Укрпоштою',
    titleRu: 'Доставка и оплата',
    contentRu: '<h2>Условия доставки</h2><p>Доставляем Новой Почтой и Укрпочтой по всей Украине.</p>',
  },
  contacts: {
    seeded: 'Контакты',
    titleUk: 'Контакти',
    contentNeedle: 'Наші контакти',
    titleRu: 'Контакты',
    contentRu: '<h2>Наши контакты</h2><p>Телефон: +380 44 123 45 67</p>',
  },
}

function demoRu(slug: string, title: string | null | undefined, content: string | null | undefined) {
  const demo = DEMO_RU_PAGES[slug]
  if (!demo) return null
  if (title !== demo.seeded && title !== demo.titleUk) return null
  if (!(content ?? '').includes(demo.contentNeedle)) return null
  return demo
}

export async function getPublishedLegalPages(locale: Locale) {
  const rows = await db
    .select({
      slug: pages.slug,
      title: pages.title,
      titleRu: pages.titleRu,
    })
    .from(pages)
    .where(and(eq(pages.status, 'published'), eq(pages.showInFooter, true)))
    .orderBy(asc(pages.sortOrder), asc(pages.id))

  return rows.map((r) => ({ slug: r.slug, title: pickLocalized(locale, r.title, r.titleRu) }))
}

/** Pages with "Show in menu" on. The menu title is a single field, in Ukrainian. */
export async function getMenuPages(locale: Locale) {
  const rows = await db
    .select({ slug: pages.slug, title: pages.title, titleRu: pages.titleRu, menuTitle: pages.menuTitle })
    .from(pages)
    .where(and(eq(pages.status, 'published'), eq(pages.showInMenu, true)))
    .orderBy(asc(pages.sortOrder), asc(pages.id))

  return rows.map((r) => {
    const demo = DEMO_RU_PAGES[r.slug]
    const menuTitle = r.menuTitle?.trim() || r.title
    // Titles nobody touched since the demo data was put in.
    if (demo && r.title === demo.seeded && !r.titleRu) {
      return { slug: r.slug, title: locale === 'ru' ? demo.titleRu : menuTitle === demo.seeded ? demo.titleUk : menuTitle }
    }
    return { slug: r.slug, title: pickLocalized(locale, menuTitle, r.titleRu) }
  })
}

export async function getPageBySlug(slug: string, locale: Locale) {
  const [row] = await db.select().from(pages).where(eq(pages.slug, slug)).limit(1)
  if (!row || row.status !== 'published') return null
  const demo = demoRu(row.slug, row.title, row.content)
  const titleRu = row.titleRu || demo?.titleRu || null
  const contentRu = row.contentRu || demo?.contentRu || null
  return {
    slug: row.slug,
    title: pickLocalized(locale, demo?.titleUk ?? row.title, titleRu),
    content: pickLocalized(locale, row.content, contentRu),
    // The demo page's own meta title starts with its Russian title.
    metaTitle: demo && row.metaTitle?.startsWith(demo.seeded) ? null : ownMeta(locale, row.metaTitle, titleRu),
    metaDescription: ownMeta(locale, row.metaDescription, titleRu) || pickLocalized(locale, row.excerpt, row.excerptRu) || null,
    updatedAt: row.updatedAt,
  }
}

/**
 * One page under different addresses: shops differ in which of them they have, while links of the
 * checkout and of ready-made blocks know only the first one.
 */
export const PAGE_TWINS = {
  contacts: ['kontakty', 'contacts'],
  returns: ['povernennya', 'returns'],
  delivery: ['dostavka-i-oplata', 'delivery-payment', 'delivery'],
} as const

async function firstPublished(slugs: readonly string[]): Promise<string | null> {
  const rows = await db
    .select({ slug: pages.slug })
    .from(pages)
    .where(and(eq(pages.status, 'published'), inArray(pages.slug, [...slugs])))
  return slugs.find((slug) => rows.some((r) => r.slug === slug)) ?? null
}

/** Address of the contacts, returns or delivery page of this shop, null when it has none. */
export async function twinPage(kind: keyof typeof PAGE_TWINS): Promise<string | null> {
  return firstPublished(PAGE_TWINS[kind])
}

/** For an address without a page: the same page under the address this shop has it at. */
export async function pageTwinOf(slug: string): Promise<{ slug: string; main: boolean } | null> {
  const twins = Object.values(PAGE_TWINS).find((group) => (group as readonly string[]).includes(slug))
  const found = twins ? await firstPublished(twins) : null
  return twins && found && found !== slug ? { slug: found, main: found === twins[0] } : null
}
