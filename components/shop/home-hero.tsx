import type { ReactNode } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { ArrowRight, ChevronRight } from 'lucide-react'
import type { TemplateStyle } from '@/lib/shop/templates'
import { localizedPath, type Locale } from '@/lib/i18n/config'
import { HomeHeroCarousel } from '@/components/shop/home-hero-carousel'
import type { HeroSlide } from '@/lib/shop/home-hero-slides'
import type { ShopProduct } from '@/lib/shop/queries'
import { formatPrice } from '@/lib/shop/format'
import { isProxiedMedia } from '@/lib/shop/own-image-url'
import { cn } from '@/lib/utils'

export type HeroContent = {
  badge: string
  heroTitle: string
  heroText: string
  toCatalog: string
  /** Label of the second button; null when nothing is discounted. */
  toDiscounts: string | null
}

export type HeroCategory = {
  id: number
  name: string
  slug?: string | null
  image: string | null
}

type HeroProps = {
  content: HeroContent
  locale: Locale
  /** Admin-configured hero image (Настройки → Главная); replaces the first product photo. */
  imageUrl?: string
  products: ShopProduct[]
  categories: HeroCategory[]
  /** Short phrases for the running line of the bold style. */
  ticker: string[]
}

/**
 * Home page first screen. Every art direction has its own composition, built
 * from the shop's own products so it fits any niche without stock photos.
 * Slides the owner has edited are never lost: classic and market show them in
 * the banner itself, the other styles right below the first screen.
 */
export function HomeHero({
  style,
  slides,
  hasCustomSlides,
  ...props
}: HeroProps & { style: TemplateStyle; slides: HeroSlide[]; hasCustomSlides: boolean }) {
  if (style === 'classic') return <HomeHeroCarousel slides={slides} />
  if (style === 'market') return <MarketHero {...props} slides={hasCustomSlides ? slides : null} />
  const Hero = HEROES[style]
  return (
    <>
      <Hero {...props} />
      {hasCustomSlides && <HomeHeroCarousel slides={slides} />}
    </>
  )
}

const HEROES: Record<Exclude<TemplateStyle, 'classic' | 'market'>, (props: HeroProps) => ReactNode> = {
  editorial: EditorialHero,
  soft: SoftHero,
  tech: TechHero,
  bold: BoldHero,
  natural: NaturalHero,
  minimal: MinimalHero,
}

function HeroActions({ content: c, locale, className }: Pick<HeroProps, 'content' | 'locale'> & { className?: string }) {
  return (
    <div className={cn('tpl-actions flex flex-wrap items-center gap-3', className)}>
      <Link href={localizedPath('/catalog', locale)} className="tpl-btn tpl-btn-main">
        {c.toCatalog} <ArrowRight className="size-4" aria-hidden="true" />
      </Link>
      {c.toDiscounts && (
        <Link href={localizedPath('/catalog?discount=1', locale)} className="tpl-btn tpl-btn-alt">
          {c.toDiscounts}
        </Link>
      )}
    </div>
  )
}

/** Photo tile: the owner's hero image, or a product with a link to it. */
function Shot({
  product,
  imageUrl,
  locale,
  className,
  sizes,
  priority = false,
  caption = false,
}: {
  product?: ShopProduct
  imageUrl?: string
  locale: Locale
  className?: string
  sizes: string
  priority?: boolean
  caption?: boolean
}) {
  const src = imageUrl || product?.image
  if (!src) return null
  const image = (
    <Image
      src={src}
      alt={imageUrl ? '' : (product?.name ?? '')}
      fill
      priority={priority}
      // `priority` alone does not render fetchpriority on the <img>.
      fetchPriority={priority ? 'high' : undefined}
      sizes={sizes}
      unoptimized={isProxiedMedia(src)}
      className="object-cover transition-transform duration-700 group-hover:scale-[1.04]"
    />
  )
  if (imageUrl || !product) {
    return <div className={cn('tpl-shot relative block overflow-hidden', className)}>{image}</div>
  }
  return (
    <Link
      href={localizedPath(`/product/${product.slug}`, locale)}
      className={cn('tpl-shot group relative block overflow-hidden', className)}
    >
      {image}
      {caption && (
        <span className="tpl-shot-caption">
          <span className="line-clamp-1">{product.name}</span>
          <strong>{formatPrice(product.price, product.currency, locale)}</strong>
        </span>
      )}
    </Link>
  )
}

const hasMain = (p: Pick<HeroProps, 'imageUrl' | 'products'>) => Boolean(p.imageUrl || p.products[0])

/* Magazine spread: text on the left, a tall photo to the page edge. */
function EditorialHero({ content: c, locale, imageUrl, products }: HeroProps) {
  const [main, second] = products
  const photo = hasMain({ imageUrl, products })
  return (
    <section className={cn('grid border-b border-border', photo && 'lg:min-h-[min(44rem,82vh)] lg:grid-cols-2')}>
      <div className="order-2 flex flex-col items-center justify-center px-6 py-10 text-center lg:order-1 lg:items-start lg:px-12 lg:py-16 lg:text-left xl:pl-[max(3rem,calc((100vw-80rem)/2+2rem))]">
        <p className="tpl-eyebrow">{c.badge}</p>
        <h2 className="tpl-headline mt-5">{c.heroTitle}</h2>
        <p className="mt-5 max-w-md text-pretty text-base text-muted-foreground lg:text-lg">{c.heroText}</p>
        <HeroActions content={c} locale={locale} className="mt-8 justify-center lg:justify-start" />
      </div>
      {photo && (
        <div className="relative order-1 lg:order-2">
          <Shot
            product={main}
            imageUrl={imageUrl}
            locale={locale}
            priority
            caption
            sizes="(max-width: 1024px) 100vw, 50vw"
            className="aspect-[5/6] max-h-[42svh] w-full lg:absolute lg:inset-0 lg:aspect-auto lg:max-h-none"
          />
          {second && (
            <Shot
              product={second}
              locale={locale}
              sizes="220px"
              className="!absolute -left-16 bottom-14 hidden aspect-[4/5] w-44 border-8 border-background xl:block"
            />
          )}
        </div>
      )}
    </section>
  )
}

/* Rounded pastel panel with a photo bubble. */
function SoftHero({ content: c, locale, imageUrl, products }: HeroProps) {
  const [main, second, third] = products
  const photo = hasMain({ imageUrl, products })
  return (
    <section className="mx-auto max-w-7xl px-3 pt-2 sm:px-4 lg:px-8 lg:pt-5">
      <div className="tpl-soft-panel relative isolate grid items-center gap-6 overflow-hidden px-5 pb-8 pt-7 text-center sm:px-10 lg:grid-cols-[1.1fr_1fr] lg:gap-10 lg:px-16 lg:py-14 lg:text-left">
        <div className="relative z-10 order-2 flex flex-col items-center lg:order-1 lg:items-start">
          <p className="tpl-eyebrow">{c.badge}</p>
          <h2 className="tpl-headline mt-4">{c.heroTitle}</h2>
          <p className="mt-4 max-w-md text-pretty text-base text-muted-foreground lg:text-lg">{c.heroText}</p>
          <HeroActions content={c} locale={locale} className="mt-6 justify-center lg:mt-8 lg:justify-start" />
        </div>
        {photo && (
          <div className="relative order-1 mx-auto w-[min(62vw,17rem)] lg:order-2 lg:w-[min(100%,26rem)]">
            <Shot
              product={main}
              imageUrl={imageUrl}
              locale={locale}
              priority
              sizes="(max-width: 1024px) 62vw, 420px"
              className="tpl-bubble aspect-square w-full"
            />
            {second && (
              <Shot product={second} locale={locale} sizes="130px" className="tpl-bubble !absolute -left-8 bottom-0 aspect-square w-[32%] lg:-left-12" />
            )}
            {third && (
              <Shot product={third} locale={locale} sizes="110px" className="tpl-bubble !absolute -right-6 top-2 aspect-square w-[27%] lg:-right-8" />
            )}
          </div>
        )}
      </div>
    </section>
  )
}

/* Bento grid: one text block and product tiles of different sizes. */
function TechHero({ content: c, locale, imageUrl, products }: HeroProps) {
  const [main, second, third] = products
  const photo = hasMain({ imageUrl, products })
  const pair = second && third
  return (
    <section className="mx-auto max-w-7xl px-3 pt-3 sm:px-4 lg:px-8 lg:pt-6">
      <div
        className={cn(
          'grid grid-cols-2 gap-3 lg:gap-4',
          photo && (pair ? 'lg:h-[34rem] lg:grid-cols-4 lg:grid-rows-2' : 'lg:h-[30rem] lg:grid-cols-3 lg:grid-rows-1'),
        )}
      >
        <div className={cn('tpl-tech-panel col-span-2 flex flex-col justify-end p-6 sm:p-8 lg:p-10', pair && 'lg:row-span-2')}>
          <p className="tpl-eyebrow">{c.badge}</p>
          <h2 className="tpl-headline mt-4">{c.heroTitle}</h2>
          <p className="mt-4 max-w-md text-pretty text-base text-muted-foreground">{c.heroText}</p>
          <HeroActions content={c} locale={locale} className="mt-6 lg:mt-8" />
        </div>
        {photo && (
          <Shot
            product={main}
            imageUrl={imageUrl}
            locale={locale}
            priority
            caption
            sizes="(max-width: 1024px) 100vw, 320px"
            className={cn('tpl-tile col-span-2 aspect-[4/3] sm:aspect-[16/8] lg:col-span-1 lg:aspect-auto', pair && 'lg:row-span-2')}
          />
        )}
        {pair &&
          [second, third].map((p) => (
            <Shot key={p.id} product={p} locale={locale} caption sizes="(max-width: 1024px) 50vw, 320px" className="tpl-tile aspect-square lg:aspect-auto" />
          ))}
      </div>
    </section>
  )
}

/* Poster: huge headline on a dark field, a slanted photo and a running line. */
function BoldHero({ content: c, locale, imageUrl, products, ticker }: HeroProps) {
  const photo = hasMain({ imageUrl, products })
  return (
    <section>
      <div className="tpl-bold-field overflow-hidden">
        <div className={cn('mx-auto grid max-w-7xl items-center lg:px-8', photo && 'lg:min-h-[36rem] lg:grid-cols-[1.15fr_1fr]')}>
          <div className="relative z-10 order-2 px-5 pb-10 pt-6 lg:order-1 lg:px-0 lg:py-16">
            <p className="tpl-eyebrow">{c.badge}</p>
            <h2 className="tpl-headline mt-4">{c.heroTitle}</h2>
            <p className="mt-5 max-w-md text-pretty text-base opacity-80 lg:text-lg">{c.heroText}</p>
            <HeroActions content={c} locale={locale} className="mt-7" />
          </div>
          {photo && (
            <Shot
              product={products[0]}
              imageUrl={imageUrl}
              locale={locale}
              priority
              sizes="(max-width: 1024px) 100vw, 620px"
              className="tpl-slant order-1 aspect-[5/4] w-full sm:aspect-[16/9] lg:order-2 lg:aspect-auto lg:h-full lg:w-[calc(100%+max(2rem,(100vw-80rem)/2+2rem))]"
            />
          )}
        </div>
      </div>
      {ticker.length > 0 && (
        <div className="tpl-ticker" aria-hidden="true">
          {[0, 1].map((copy) => (
            <div key={copy} className="tpl-ticker-track">
              {[...ticker, ...ticker].map((text, i) => (
                <span key={i}>{text}</span>
              ))}
            </div>
          ))}
        </div>
      )}
    </section>
  )
}

/* Marketplace: category list, banner and two product tiles in one row. */
function MarketHero({ content: c, locale, imageUrl, products, categories, slides }: HeroProps & { slides: HeroSlide[] | null }) {
  const bannerProduct = products[0]
  const side = (slides || imageUrl ? products : products.slice(1)).slice(0, 2)
  const photo = hasMain({ imageUrl, products })
  return (
    <section className="mx-auto max-w-7xl px-3 pt-3 sm:px-4 lg:px-8 lg:pt-5">
      <div className="flex flex-col gap-3 lg:h-[27rem] lg:flex-row lg:gap-4">
        {categories.length > 0 && (
          <ul className="tpl-panel hidden w-60 shrink-0 flex-col overflow-hidden py-2 lg:flex">
            {categories.slice(0, 9).map((cat) => (
              <li key={cat.id} className="min-h-0 flex-1 basis-0 max-h-12">
                <Link
                  href={localizedPath(cat.slug ? `/category/${cat.slug}` : '/catalog', locale)}
                  className="flex h-full items-center gap-3 px-3 text-sm font-medium text-foreground transition-colors hover:bg-accent hover:text-primary"
                >
                  <span className="relative size-8 shrink-0 overflow-hidden rounded-md bg-muted">
                    {cat.image && (
                      <Image src={cat.image} alt="" fill sizes="32px" unoptimized={isProxiedMedia(cat.image)} className="object-cover" />
                    )}
                  </span>
                  <span className="min-w-0 flex-1 truncate">{cat.name}</span>
                  <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        )}
        <div className="min-w-0 flex-1">
          {slides ? (
            <HomeHeroCarousel slides={slides} embedded />
          ) : (
            <div className="tpl-market-banner relative flex h-full flex-col overflow-hidden sm:flex-row">
              <div className="relative z-10 flex flex-1 flex-col justify-center p-5 sm:p-8 lg:p-9">
                <p className="tpl-eyebrow">{c.badge}</p>
                <h2 className="tpl-headline mt-3">{c.heroTitle}</h2>
                <p className="mt-3 max-w-sm text-pretty text-sm opacity-85 lg:text-base">{c.heroText}</p>
                <HeroActions content={c} locale={locale} className="mt-5" />
              </div>
              {photo && (
                <Shot
                  product={bannerProduct}
                  imageUrl={imageUrl}
                  locale={locale}
                  priority
                  sizes="(max-width: 640px) 100vw, 340px"
                  className="tpl-market-photo aspect-[16/9] shrink-0 sm:aspect-auto sm:w-[44%]"
                />
              )}
            </div>
          )}
        </div>
        {side.length === 2 && (
          <div className="grid shrink-0 grid-cols-2 gap-3 lg:w-56 lg:grid-cols-1 lg:gap-4">
            {side.map((p) => (
              <Shot key={p.id} product={p} locale={locale} caption sizes="(max-width: 1024px) 50vw, 224px" className="tpl-tile aspect-[4/3] lg:aspect-auto" />
            ))}
          </div>
        )}
      </div>
    </section>
  )
}

/* Calm composition with arched photos. */
function NaturalHero({ content: c, locale, imageUrl, products }: HeroProps) {
  const [main, second] = products
  const photo = hasMain({ imageUrl, products })
  return (
    <section className="tpl-natural-field">
      <div className={cn('mx-auto grid max-w-7xl items-center gap-8 px-5 py-8 lg:gap-14 lg:px-8 lg:py-14', photo && 'lg:grid-cols-2')}>
        <div className="flex flex-col items-center text-center lg:items-start lg:text-left">
          <p className="tpl-eyebrow">{c.badge}</p>
          <h2 className="tpl-headline mt-4">{c.heroTitle}</h2>
          <p className="mt-4 max-w-md text-pretty text-base text-muted-foreground lg:mt-6 lg:text-lg">{c.heroText}</p>
          <HeroActions content={c} locale={locale} className="mt-6 justify-center lg:mt-9 lg:justify-start" />
        </div>
        {photo && (
          <div className="flex items-end justify-center gap-4 lg:gap-6">
            <Shot
              product={main}
              imageUrl={imageUrl}
              locale={locale}
              priority
              caption
              sizes="(max-width: 1024px) 60vw, 340px"
              className={cn('tpl-arch aspect-[3/4]', second ? 'w-[58%]' : 'w-[72%]')}
            />
            {second && (
              <Shot product={second} locale={locale} sizes="(max-width: 1024px) 35vw, 230px" className="tpl-arch aspect-[3/4] w-[36%]" />
            )}
          </div>
        )}
      </div>
    </section>
  )
}

/* Large type, thin rules, one wide photo. */
function MinimalHero({ content: c, locale, imageUrl, products }: HeroProps) {
  const [main, second] = products
  const photo = hasMain({ imageUrl, products })
  return (
    <section className="mx-auto max-w-7xl px-4 pt-8 lg:px-8 lg:pt-16">
      <h2 className="tpl-headline">{c.heroTitle}</h2>
      <div className="mt-6 grid gap-5 border-t border-foreground pt-5 lg:mt-12 lg:grid-cols-12 lg:gap-8 lg:pt-8">
        <div className="flex flex-col gap-6 lg:col-span-4 lg:justify-between">
          <div>
            <p className="tpl-eyebrow">{c.badge}</p>
            <p className="mt-3 max-w-sm text-pretty text-base text-muted-foreground lg:text-lg">{c.heroText}</p>
            <HeroActions content={c} locale={locale} className="mt-6" />
          </div>
          {second && (
            <Shot product={second} locale={locale} caption sizes="400px" className="hidden aspect-[5/4] lg:block" />
          )}
        </div>
        {photo && (
          <Shot
            product={main}
            imageUrl={imageUrl}
            locale={locale}
            priority
            caption
            sizes="(max-width: 1024px) 100vw, 820px"
            className="aspect-square sm:aspect-[16/10] lg:col-span-8"
          />
        )}
      </div>
    </section>
  )
}
