import type { Metadata } from 'next'
import { type CSSProperties, type ReactNode } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { ArrowRight, BadgePercent, ChevronRight, Flame, LayoutGrid, Truck, ShieldCheck, CreditCard, Headphones } from 'lucide-react'
import { ProductCard } from '@/components/shop/product-card'
import { PromoTimer } from '@/components/shop/promo-timer'
import { PhotoFill } from '@/components/shop/photo-fill'
import { HomeHero } from '@/components/shop/home-hero'
import { resolveHeroSlides } from '@/lib/shop/home-hero-slides'
import { socialHrefs } from '@/lib/shop/contact-links'
import { BlockFrame } from '@/components/shop/blocks/frame'
import { DesignBlock } from '@/components/shop/blocks'
import { isSection, isShown, type Block } from '@/lib/design/blocks'
import { getDesign } from '@/lib/design/current'
import { reader } from '@/lib/design/fields'
import { pickHeroProducts } from '@/lib/shop/hero-products'
import { heroTexts } from '@/lib/shop/hero-inherited'
import { CATEGORY_COLUMNS, balancedColumns, endCategories, homeRowSize, unseenFirst, type HomeSectionId } from '@/lib/shop/home-layout'
import { InfiniteProducts } from '@/components/shop/infinite-products'
import { JsonLd } from '@/components/shop/json-ld'
import {
  getPopularProducts,
  getProductsByIds,
  getDiscountedProducts,
  getShopCategories,
  getCatalogProducts,
  getSoonestEndingPromotion,
  getDealOfTheDay,
  toListingCard,
} from '@/lib/shop/queries'
import { formatPrice } from '@/lib/shop/format'
import { getStoreSettingsInternal } from '@/lib/store-settings'
import { getLocale, getServerDictionary } from '@/lib/i18n/server'
import { localizedPath } from '@/lib/i18n/config'
import { getCanonicalSiteUrl, toAbsolute } from '@/lib/seo'
import { cn } from '@/lib/utils'
import { isProxiedMedia } from '@/lib/shop/own-image-url'

export const dynamic = 'force-dynamic'

const HOME_CONTENT = {
  uk: {
    spotlight: 'У центрі уваги',
    // The page's single h1 (prefixed with the store name). Slide headlines are
    // h2 so the homepage has exactly one top-level heading.
    pageHeading: 'інтернет-магазин електроніки та аксесуарів з доставкою по Україні',
    categories: 'Категорії',
    popular: 'Популярні товари',
    discounts: 'Знижки',
    dealOfDay: 'Товар дня',
    campaignCta: 'Дивитись акцію',
    dealCta: 'Дивитись товар',
    viewPromotions: 'Усі акції',
    allProducts: 'Усі товари',
    viewAll: 'Дивитися всі',
    // The two "Дивитися всі" links point to different destinations
    // (/catalog?popular=1 vs /catalog?discount=1), so they need distinct accessible
    // names — otherwise Lighthouse flags identical links.
    viewAllPopular: 'Дивитися всі популярні товари',
    viewAllDiscounts: 'Дивитися всі товари зі знижками',
    viewAllCategories: 'Дивитися всі категорії',
    noPhoto: 'Немає фото',
    benefits: [
      { title: 'Швидка доставка', text: 'Нова Пошта по всій Україні' },
      { title: 'Гарантія якості', text: 'Обмін і повернення протягом 14 днів' },
      { title: 'Зручна оплата', text: 'Накладений платіж або за реквізитами' },
      { title: 'Підтримка', text: "Допоможемо з вибором і замовленням" },
    ],
  },
  ru: {
    spotlight: 'В центре внимания',
    // The page's single h1 (prefixed with the store name). Slide headlines are
    // h2 so the homepage has exactly one top-level heading.
    pageHeading: 'интернет-магазин электроники и аксессуаров с доставкой по Украине',
    categories: 'Категории',
    popular: 'Популярные товары',
    discounts: 'Скидки',
    dealOfDay: 'Товар дня',
    campaignCta: 'Смотреть акцию',
    dealCta: 'Смотреть товар',
    viewPromotions: 'Все акции',
    allProducts: 'Все товары',
    viewAll: 'Смотреть все',
    // The two "Смотреть все" links point to different destinations
    // (/catalog?popular=1 vs /catalog), so they need distinct accessible
    // names — otherwise Lighthouse flags identical links.
    viewAllPopular: 'Смотреть все популярные товары',
    viewAllDiscounts: 'Смотреть все товары со скидками',
    viewAllCategories: 'Смотреть все категории',
    noPhoto: 'Нет фото',
    benefits: [
      { title: 'Быстрая доставка', text: 'Нова Пошта по всей Украине' },
      { title: 'Гарантия качества', text: 'Обмен и возврат в течение 14 дней' },
      { title: 'Удобная оплата', text: 'Наложенный платёж или по реквизитам' },
      { title: 'Поддержка', text: 'Поможем с выбором и заказом' },
    ],
  },
} as const

export async function generateMetadata(): Promise<Metadata> {
  // Set here, not in the root layout: every page without its own canonical
  // would inherit it and be dropped from search as a copy of the home page.
  return {
    alternates: {
      canonical: localizedPath('/', await getLocale()),
      languages: { uk: '/', ru: '/ru', 'x-default': '/' },
    },
  }
}

export default async function HomePage() {
  const { locale, dict } = await getServerDictionary()
  const c = HOME_CONTENT[locale]
  // Plain out-of-stock products never show up on the homepage — only in
  // the catalog/search page, where they're sorted to the bottom instead.
  // Above-the-fold budget: the homepage used to server-render 12 popular + 12
  // discounted + 24 "all products" cards (~48 cards, ~75 images, ~543 KB of
  // HTML) before a shopper scrolled anywhere. Each block now ships one short
  // row and the rest arrives through "Показати ще" (server pagination).
  const [settings, design] = await Promise.all([getStoreSettingsInternal().catch(() => null), getDesign()])
  const { template, layout } = design
  const now = new Date()
  // The preview shows scheduled blocks too, hidden ones never.
  const blocks = design.blocks.filter((b) => (design.preview ? !b.hidden : isShown(b, now)))
  /** What the owner changed in a ready-made section; 0 and '' mean "as in the template". */
  const own = (id: HomeSectionId | 'hero') => reader(blocks.find((b) => b.type === id)?.values ?? {}, locale)
  const isClassic = template.style === 'classic'
  const HOME_ROW_SIZE = homeRowSize(template.style)
  const HOME_CATALOG_PAGE_SIZE = 12
  const allProductsParams = {
    sort: 'popular' as const,
    page: 1,
    perPage: HOME_CATALOG_PAGE_SIZE,
    locale,
    hideOutOfStock: true as const,
  }
  const chosen = own('hero').ids('products')
  const discountRow = own('discounts').num('count') || HOME_ROW_SIZE
  const [popular, discountPool, categories, allProducts, campaign, deal, heroChosen] = await Promise.all([
    getPopularProducts(own('popular').num('count') || HOME_ROW_SIZE, locale),
    getDiscountedProducts(isClassic ? discountRow : discountRow * 2, locale),
    getShopCategories(locale),
    getCatalogProducts(allProductsParams),
    // Live campaign banner (3.4.103): the soonest-ending active automatic
    // discount, if any — never a fabricated promotion.
    getSoonestEndingPromotion(),
    getDealOfTheDay(locale),
    chosen.length > 0 ? getProductsByIds(chosen, locale) : [],
  ])
  // The same goods in both rows look like a shop with nothing to sell.
  const discounted = isClassic ? discountPool : unseenFirst(discountPool, popular, discountRow)
  const room = layout?.card === 'room'
  const topCategories = (room ? endCategories(categories) : categories.filter((cat) => !cat.parentId)).slice(0, 12)
  const categoryTiles = topCategories.slice(0, own('categories').num('count') || 12)

  // Admin-configured hero content (Настройки → Главная страница) overrides
  // the template and the built-in defaults per field.
  const standard = heroTexts(template.id, settings?.homeHero, locale)
  const hero = {
    badge: own('hero').text('badge') || standard.badge,
    heroTitle: own('hero').text('title') || standard.title,
    heroText: own('hero').text('text') || standard.text,
    toCatalog: own('hero').text('button') || standard.button,
    href: own('hero').str('link'),
    toDiscounts: discounted.length > 0 && !own('hero').on('noDiscounts') ? c.discounts : null,
  }
  const rawHeroImage = settings?.homeHero?.imageUrl?.trim() || ''
  const ownImage = own('hero').str('image')
  const heroImageUrl = ownImage ||
    (rawHeroImage && !/hero-electronics/i.test(rawHeroImage) ? rawHeroImage : undefined)

  // Admin-configured benefit cards (Настройки → Главная страница) override
  // the built-in defaults per field; empty title/text fall back to
  // HOME_CONTENT so a fresh install (or partially filled admin form) still
  // shows complete cards.
  const benefitIcons = [Truck, ShieldCheck, CreditCard, Headphones]
  const benefitOverrides = settings?.homeBenefits?.[locale]
  const benefits = c.benefits.map((b, i) => ({
    title: benefitOverrides?.[i]?.title?.trim() || b.title,
    text: benefitOverrides?.[i]?.text?.trim() || b.text,
    icon: benefitIcons[i],
    iconUrl: benefitOverrides?.[i]?.iconUrl?.trim() || '',
  }))

  // Listing grids only need card fields — drop descriptions, galleries,
  // option axes and variant rows from the homepage payload.
  const popularCards = popular.map(toListingCard)
  const discountedCards = discounted.map(toListingCard)
  const allProductCards = allProducts.items.map(toListingCard)

  // Photos for the first screen come from the shop's own best products.
  const withPhoto = [...popular, ...discounted, ...allProducts.items].filter(
    (p, i, list) => p.image && list.findIndex((x) => x.id === p.id) === i,
  )
  // Goods chosen in the constructor first, the best ones after them.
  const heroOwn = heroChosen.filter((p) => p.image).slice(0, 4)
  // Under a photo over the whole screen: the dearest of the best sellers, usually a set in an interior.
  const heroPool = layout?.hero === 'room' ? [...popular].filter((p) => p.image).sort((a, b) => b.price - a.price) : withPhoto
  const heroProducts = [...heroOwn, ...pickHeroProducts(heroPool.filter((p) => !heroOwn.some((o) => o.image === p.image)), 4 - heroOwn.length)]
  const heroPhotos = new Set(heroProducts.map((p) => p.image))
  const inRows = new Set([...popular, ...discounted].map((p) => p.id))
  const spotlightPool = withPhoto.filter((p) => !heroPhotos.has(p.image) && p.id !== deal?.product.id)
  const spotlight = spotlightPool.find((p) => !inRows.has(p.id)) ?? spotlightPool[0] ?? null
  const hasCustomSlides = (settings?.homeHero?.slides ?? []).some((s) =>
    [s.image, s.href, ...Object.values(s.uk ?? {}), ...Object.values(s.ru ?? {})].some((v) => v?.trim()),
  )

  // Classic shows slides only: a title or a photo from the constructor becomes the slide.
  const slides = isClassic && (ownImage || own('hero').text('title'))
    ? [{
        badge: hero.badge, title: hero.heroTitle, text: hero.heroText, cta: hero.toCatalog, href: hero.href || '/catalog',
        tone: 'catalog' as const, image: ownImage || '/images/hero-sales.jpg',
      }]
    : resolveHeroSlides(locale, hero.toCatalog, settings?.homeHero?.slides)

  const storeName = settings?.storeName || 'Інтернет-магазин'
  const lp = (path: string) => localizedPath(path, locale)
  const siteUrl = await getCanonicalSiteUrl()

  // Build Organization with trust signals: contact point, social profiles,
  // and address help Google verify the business (E-E-A-T).
  const phones = (settings?.contact?.phones || []).filter((p: string) => p?.trim())
  // sameAs takes web pages only, not viber:// chats.
  const socialLinks = Object.values(socialHrefs(settings?.social)).filter((u) => u.startsWith('http'))
  // Prefer the monitored contact-widget email over the transactional sender
  // (noreply@) — same preference as the footer in layout.tsx. Google Merchant
  // Center treats a noreply address as "no way to contact the business".
  const widgetEmail = settings?.contact?.widget?.channels?.email
  const contactEmail =
    (widgetEmail?.value?.trim() ? widgetEmail.value.trim() : null) ??
    settings?.emailSettings?.fromEmail?.trim()

  const organization: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: storeName,
    url: siteUrl,
    logo: toAbsolute(siteUrl, settings?.logoUrl || '/hero-electronics.png'),
  }
  if (phones.length > 0 || contactEmail) {
    organization.contactPoint = {
      '@type': 'ContactPoint',
      ...(phones[0] ? { telephone: phones[0] } : {}),
      ...(contactEmail ? { email: contactEmail } : {}),
      contactType: 'customer service',
      availableLanguage: ['uk', 'ru'],
    }
  }
  if (socialLinks.length > 0) organization.sameAs = socialLinks
  const addressStr = settings?.contact?.address?.trim()
  if (addressStr) {
    organization.address = {
      '@type': 'PostalAddress',
      streetAddress: addressStr,
    }
  }

  const structuredData = [
    organization,
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: storeName,
      url: siteUrl,
      potentialAction: {
        '@type': 'SearchAction',
        target: { '@type': 'EntryPoint', urlTemplate: `${siteUrl}/catalog?search={search_term_string}` },
        'query-input': 'required name=search_term_string',
      },
    },
  ]

  const sections: Record<HomeSectionId, ReactNode> = {
    // Categories — Prom-style tiles, top-level categories only
    categories: categoryTiles.length > 0 && (
        <section className="tpl-section tpl-section-categories mx-auto max-w-7xl px-3 py-4 sm:px-4 lg:px-8 lg:py-8">
          <div className="tpl-head mb-4 flex items-center justify-between lg:mb-5">
            <div className="flex items-center gap-2.5">
              <span className="tpl-head-icon flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary lg:size-9">
                <LayoutGrid className="size-4 lg:size-5" />
              </span>
              <h2 className="text-lg font-bold tracking-tight text-foreground lg:text-2xl">{own('categories').text('title') || c.categories}</h2>
            </div>
            <Link href={lp('/catalog')} aria-label={c.viewAllCategories} className="tpl-head-link flex items-center gap-1 text-sm font-medium text-primary hover:underline">
              {c.viewAll} <ArrowRight className="size-4" />
            </Link>
          </div>
          <div
          className="tpl-cats grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6"
          style={isClassic ? undefined : ({ '--cols': balancedColumns(categoryTiles.length, CATEGORY_COLUMNS[template.style] ?? [3, 4, 5, 6]) } as CSSProperties)}
        >
            {categoryTiles.map((cat) => (
              <Link
                key={cat.id}
                href={lp(cat.slug ? `/category/${cat.slug}` : '/catalog')}
                className="tpl-cat group overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-foreground/20 hover:shadow-md"
              >
                <div className="tpl-cat-media relative aspect-square overflow-hidden bg-primary/10">
                  {cat.image ? (
                    <>
                    <PhotoFill src={cat.image} />
                    <Image
                      src={cat.image}
                      alt=""
                      fill
                      sizes={isClassic ? '(max-width: 640px) 33vw, (max-width: 1024px) 25vw, 16vw' : '(max-width: 1024px) 50vw, 320px'}
                      unoptimized={isProxiedMedia(cat.image)}
                      className={cn('object-contain transition duration-500 group-hover:scale-[1.03]', !room && 'bg-white')}
                    />
                    </>
                  ) : (
                    <span className="flex h-full items-center justify-center text-3xl font-bold text-primary">
                      {cat.name.charAt(0).toUpperCase()}
                    </span>
                  )}
                </div>
                <div className="tpl-cat-label flex items-start justify-between gap-1 px-3 py-2.5">
                  <span className="min-w-0 line-clamp-2 text-sm font-semibold leading-snug text-foreground group-hover:text-primary">
                    {cat.name}
                  </span>
                  <ChevronRight className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                </div>
              </Link>
            ))}
          </div>
        </section>
      ),
    // Benefits — one compact row on mobile, 4-col grid on desktop
    benefits: (
      <section className="tpl-section tpl-section-benefits mx-auto max-w-7xl px-3 py-3 sm:px-4 lg:px-8 lg:py-10">
        <div className="tpl-benefits -mx-3 flex flex-nowrap gap-2 overflow-x-auto px-3 pb-1 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-4 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-4 [&::-webkit-scrollbar]:hidden">
          {benefits.map((b, i) => (
            <div key={i} className="tpl-benefit flex min-w-[210px] shrink-0 items-center gap-2.5 rounded-2xl border border-border/70 bg-card/80 p-3 shadow-[0_1px_0_rgba(15,23,42,0.04)] sm:min-w-0 sm:items-start sm:gap-3 sm:p-4">
              <div className="tpl-benefit-icon flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-primary/10 text-primary sm:size-12">
                {b.iconUrl ? (
                  <Image src={b.iconUrl} alt={b.title} width={48} height={48} unoptimized={isProxiedMedia(b.iconUrl)} className="size-full object-cover" />
                ) : (
                  <b.icon className="size-5 sm:size-6" />
                )}
              </div>
              <div className="min-w-0">
                <h3 className="truncate text-sm font-semibold text-foreground">{b.title}</h3>
                <p className="line-clamp-1 text-xs text-muted-foreground sm:line-clamp-none sm:text-sm">{b.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    ),
    // Popular
    popular: popularCards.length > 0 && (
        <section className="tpl-section tpl-section-popular mx-auto max-w-7xl px-3 py-4 sm:px-4 lg:px-8 lg:py-8">
          <div className="tpl-head mb-4 flex items-center justify-between lg:mb-5">
            <div className="flex items-center gap-2.5">
              <span className="tpl-head-icon flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary lg:size-9">
                <Flame className="size-4 lg:size-5" />
              </span>
              <h2 className="text-lg font-bold tracking-tight text-foreground lg:text-2xl">
                <Link href={lp('/catalog?popular=1')} className="hover:text-primary">
                  {own('popular').text('title') || c.popular}
                </Link>
              </h2>
            </div>
            <Link href={lp('/catalog?popular=1')} aria-label={c.viewAllPopular} className="tpl-head-link flex items-center gap-1 text-sm font-medium text-primary hover:underline">
              {c.viewAll} <ArrowRight className="size-4" />
            </Link>
          </div>
          <div className="product-grid">
            {popularCards.map((p, i) => (
              // Only the first row is eager: everything below the fold is
              // lazy-loaded by next/image. On mobile the grid is 2 columns,
              // so 2 priority images cover the first row — preloading 4
              // competed with the hero (LCP) image for bandwidth.
              <ProductCard key={p.id} product={p} priority={i < 2} />
            ))}
          </div>
        </section>
      ),
    // Discounts
    discounts: discountedCards.length > 0 && (
        <section className="tpl-section tpl-section-discounts mx-auto max-w-7xl px-3 py-4 sm:px-4 lg:px-8 lg:py-8">
          <div className="tpl-head mb-4 flex items-center justify-between lg:mb-5">
            <div className="flex items-center gap-2.5">
              <span className="tpl-head-icon flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary lg:size-9">
                <BadgePercent className="size-4 lg:size-5" />
              </span>
              <h2 className="text-lg font-bold tracking-tight text-foreground lg:text-2xl">{own('discounts').text('title') || c.discounts}</h2>
            </div>
            <Link href={lp('/catalog?discount=1')} aria-label={c.viewAllDiscounts} className="tpl-head-link flex items-center gap-1 text-sm font-medium text-primary hover:underline">
              {c.viewAll} <ArrowRight className="size-4" />
            </Link>
          </div>
          <div className="product-grid">
            {discountedCards.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      ),
    // Deal of the day (3.4.103): one product under the biggest active
    // discount with a real deadline. Hidden entirely when no such deal
    // exists — never a fabricated "deal". The discount is applied at
    // checkout, so the block shows the real price plus the promo badge,
    // timer and the checkout hint.
    deal: deal && (
        <section className="tpl-section tpl-section-deal mx-auto max-w-7xl px-3 py-4 sm:px-4 lg:px-8 lg:py-8">
          <div className="tpl-head mb-4 flex items-center justify-between lg:mb-5">
            <div className="flex items-center gap-2.5">
              <span className="tpl-head-icon flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary lg:size-9">
                <Flame className="size-4 lg:size-5" />
              </span>
              <h2 className="text-lg font-bold tracking-tight text-foreground lg:text-2xl">
                {own('deal').text('title') || c.dealOfDay}
              </h2>
            </div>
            <Link
              href={lp('/promotions')}
              aria-label={c.viewPromotions}
              className="tpl-head-link flex items-center gap-1 text-sm font-medium text-primary hover:underline"
            >
              {c.viewAll} <ArrowRight className="size-4" />
            </Link>
          </div>
          <div className="tpl-deal flex flex-col gap-4 rounded-2xl border border-border bg-card p-4 shadow-sm sm:flex-row sm:gap-6 sm:p-6">
            <Link
              href={lp(`/product/${deal.product.slug}`)}
              className="tpl-deal-media relative mx-auto block aspect-square w-full max-w-[280px] shrink-0 overflow-hidden rounded-xl bg-white sm:mx-0 sm:w-64"
            >
              {deal.product.image ? (
                <Image
                  src={deal.product.image}
                  alt={deal.product.name}
                  fill
                  sizes="280px"
                  unoptimized={isProxiedMedia(deal.product.image)}
                  className="object-contain"
                />
              ) : (
                <span className="flex h-full items-center justify-center text-3xl font-bold text-primary">
                  {deal.product.name.charAt(0).toUpperCase()}
                </span>
              )}
            </Link>
            <div className="flex min-w-0 flex-1 flex-col gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded bg-destructive px-2 py-1 text-sm font-bold text-destructive-foreground">
                  {deal.promotion.discountType === 'percentage'
                    ? `−${deal.promotion.discountValue}%`
                    : `−${formatPrice(deal.promotion.discountValue, 'UAH', locale)}`}
                </span>
                <span className="text-sm font-medium text-muted-foreground">
                  {deal.promotion.name}
                </span>
              </div>
              <Link
                href={lp(`/product/${deal.product.slug}`)}
                className="text-lg font-bold leading-snug text-foreground hover:text-primary lg:text-xl"
              >
                {deal.product.name}
              </Link>
              <div className="flex items-end gap-3">
                {deal.product.oldPrice && (
                  <span className="text-base text-muted-foreground line-through">
                    {formatPrice(deal.product.oldPrice, deal.product.currency, locale)}
                  </span>
                )}
                <span className="text-2xl font-bold text-foreground lg:text-3xl">
                  {formatPrice(deal.product.price, deal.product.currency, locale)}
                </span>
              </div>
              {deal.promotion.endsAt && (
                <div>
                  <PromoTimer endsAt={deal.promotion.endsAt} label={dict.product.promoTimerLabel} locale={locale} />
                </div>
              )}
              <p className="text-xs text-muted-foreground">{dict.product.promoCheckoutHint}</p>
              <div>
                <Link
                  href={lp(`/product/${deal.product.slug}`)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
                >
                  {c.dealCta} <ArrowRight className="size-4" />
                </Link>
              </div>
            </div>
          </div>
        </section>
      ),
    // One product shown large between the grids. Not part of the classic page.
    spotlight: spotlight && (
      <section className="tpl-section tpl-section-spotlight mx-auto max-w-7xl px-3 py-4 sm:px-4 lg:px-8 lg:py-8">
        <div className="tpl-spotlight">
          <Link href={lp(`/product/${spotlight.slug}`)} className="tpl-spotlight-media group">
            <PhotoFill src={spotlight.image} />
            <Image
              src={spotlight.image || '/placeholder.svg'}
              alt={spotlight.name}
              fill
              sizes="(max-width: 1024px) 100vw, 640px"
              unoptimized={isProxiedMedia(spotlight.image)}
              className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
            />
          </Link>
          <div className="tpl-spotlight-body">
            <p className="tpl-eyebrow">{own('spotlight').text('title') || c.spotlight}</p>
            <h2 className="tpl-spotlight-title">
              <Link href={lp(`/product/${spotlight.slug}`)}>{spotlight.name}</Link>
            </h2>
            <p className="flex flex-wrap items-baseline gap-x-3">
              <span className="text-2xl font-bold lg:text-3xl">
                {formatPrice(spotlight.price, spotlight.currency, locale)}
              </span>
              {spotlight.oldPrice && spotlight.oldPrice > spotlight.price && (
                <span className="text-base line-through opacity-70">
                  {formatPrice(spotlight.oldPrice, spotlight.currency, locale)}
                </span>
              )}
            </p>
            <Link href={lp(`/product/${spotlight.slug}`)} className="tpl-btn tpl-btn-main mt-3">
              {c.dealCta} <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    ),
    // All products — infinite scroll
    all: allProductCards.length > 0 && (
        <section className="tpl-section tpl-section-all mx-auto max-w-7xl px-3 py-4 sm:px-4 lg:px-8 lg:py-8">
          <div className="tpl-head mb-4 flex items-center gap-2.5 lg:mb-5">
            <span className="tpl-head-icon flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary lg:size-9">
              <LayoutGrid className="size-4 lg:size-5" />
            </span>
            <h2 className="text-lg font-bold tracking-tight text-foreground lg:text-2xl">{own('all').text('title') || c.allProducts}</h2>
          </div>
          <InfiniteProducts
            key={locale}
            initialItems={allProductCards}
            total={allProducts.total}
            params={allProductsParams}
            gridClassName="product-grid"
            priorityInitialImages={false}
          />
        </section>
      ),
  }

  // The layout of the first screen depends on the template.
  const heroBlock = (
    <HomeHero
      style={template.style}
      layout={layout?.hero ?? null}
      content={hero}
      imageUrl={heroImageUrl}
      slides={slides}
      hasCustomSlides={hasCustomSlides}
      products={heroProducts}
      categories={topCategories.map((cat) => ({
        id: cat.id,
        name: cat.name,
        slug: cat.slug,
        image: cat.image,
      }))}
      ticker={benefits.map((b) => b.title)}
      locale={locale}
    />
  )

  const content = (block: Block): ReactNode => {
    if (block.type === 'hero') return heroBlock
    return isSection(block.type) ? sections[block.type] : <DesignBlock block={block} locale={locale} />
  }

  return (
    <div>
      <JsonLd data={structuredData} />
      {/* The homepage's only h1: what this shop is and what it offers. Hero
          slides and section titles are h2 (they used to each render an h1,
          which left the page with several competing top-level headings).
          Visually hidden (sr-only) per store owner request — kept in the DOM
          for SEO and screen readers. */}
      <h1 className="sr-only">
        {storeName} — {c.pageHeading}
      </h1>
      {/* Live campaign banner (3.4.103): only when a real automatic discount
          is active right now; otherwise the page starts with the hero as before. */}
      {campaign && (
        <div className="tpl-campaign border-b border-border bg-card">
          <Link
            href={lp('/promotions')}
            className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-2 px-3 py-3 sm:px-4 lg:px-8"
          >
            <span className="rounded bg-destructive px-2 py-1 text-xs font-bold text-destructive-foreground">
              {campaign.discountType === 'percentage'
                ? `−${campaign.discountValue}%`
                : `−${formatPrice(campaign.discountValue, 'UAH', locale)}`}
            </span>
            <span className="min-w-0 flex-1 truncate text-sm font-semibold text-foreground hover:text-primary">
              {campaign.name}
            </span>
            {campaign.endsAt && (
              <PromoTimer endsAt={campaign.endsAt} label={dict.product.promoTimerLabel} locale={locale} />
            )}
            <span className="flex shrink-0 items-center gap-1 text-sm font-medium text-primary hover:underline">
              {c.campaignCta} <ArrowRight className="size-4" />
            </span>
          </Link>
        </div>
      )}
      {blocks.map((block) => (
        <BlockFrame key={block.id} block={block} preview={design.preview} locale={locale} counted={design.ownHome}>
          {content(block)}
        </BlockFrame>
      ))}
    </div>
  )
}
