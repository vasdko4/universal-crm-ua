import type { CSSProperties, ReactNode } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { ArrowRight, ChevronRight } from 'lucide-react'
import type { TemplateStyle } from '@/lib/shop/templates'
import type { HeroLayout } from '@/lib/shop/template-layouts'
import { SmartLink } from '@/components/shop/blocks/parts'
import { ShopPhoto } from '@/components/shop/photo-fill'
import { SearchBox } from '@/components/shop/search-box'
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
  /** Where the main button leads. */
  href?: string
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
  /** Short phrases for the running line under the bold first screens. */
  ticker: string[]
}

/**
 * Home page first screen. The template picks a composition (template-layouts),
 * the art direction paints it. Everything is built from the shop's own products,
 * so it fits any niche without stock photos. Product tiles are square: shop
 * photos are square too, and any other shape cuts the goods.
 * Slides the owner has edited are never lost: classic and market show them in
 * the banner itself, the other layouts right below the first screen.
 */
export function HomeHero({
  style,
  layout,
  slides,
  hasCustomSlides,
  ...props
}: HeroProps & { style: TemplateStyle; layout: HeroLayout | null; slides: HeroSlide[]; hasCustomSlides: boolean }) {
  if (!layout) return <HomeHeroCarousel slides={slides} />
  if (layout === 'market') return <MarketHero {...props} slides={hasCustomSlides ? slides : null} />
  const Hero = HEROES[layout]
  return (
    <>
      <Hero {...props} />
      {style === 'bold' && <Ticker phrases={props.ticker} />}
      {hasCustomSlides && <HomeHeroCarousel slides={slides} />}
    </>
  )
}

const HEROES: Record<Exclude<HeroLayout, 'market'>, (props: HeroProps) => ReactNode> = {
  split: SplitHero,
  panel: PanelHero,
  bento: BentoHero,
  poster: PosterHero,
  arches: ArchesHero,
  type: TypeHero,
  stage: StageHero,
  lineup: LineupHero,
  mosaic: MosaicHero,
  showcase: ShowcaseHero,
  index: IndexHero,
  finder: FinderHero,
  fan: FanHero,
  room: RoomHero,
}

/** A long title from the settings gets a smaller size, so the buttons stay on the first screen. */
function headlineFit(title: string): number {
  if (title.length > 60) return 0.58
  if (title.length > 42) return 0.7
  if (title.length > 28) return 0.84
  return 1
}

function Headline({ title, className }: { title: string; className?: string }) {
  return (
    <h2 className={cn('tpl-headline', className)} style={{ '--fit': headlineFit(title) } as CSSProperties}>
      {title}
    </h2>
  )
}

/** Badge, headline, text and buttons; the same block in most layouts. */
function HeroCopy({ content: c, locale, center = false, className }: Pick<HeroProps, 'content' | 'locale'> & { center?: boolean; className?: string }) {
  return (
    <div className={cn('flex min-w-0 flex-col items-center text-center', !center && 'lg:items-start lg:text-left', className)}>
      <p className="tpl-eyebrow">{c.badge}</p>
      <Headline title={c.heroTitle} className="mt-4" />
      <p className="tpl-hero-text mt-4 max-w-md text-pretty text-base lg:text-lg">{c.heroText}</p>
      <HeroActions content={c} locale={locale} className={cn('mt-6 justify-center lg:mt-8', !center && 'lg:justify-start')} />
    </div>
  )
}

/** Painted surface of a layout; its colours and shape come from the art direction. */
function Field({ name, children, className }: { name: HeroLayout; children: ReactNode; className?: string }) {
  return (
    <section className="tpl-hero-wrap">
      <div className="tpl-hero" data-hero={name}>
        <div className={cn('tpl-hero-in', className)}>{children}</div>
      </div>
    </section>
  )
}

type Tile = { product?: ShopProduct; imageUrl?: string }

/** Photos of a layout: the owner's picture first when there is one. */
function heroTiles({ imageUrl, products }: Pick<HeroProps, 'imageUrl' | 'products'>, count: number): Tile[] {
  const tiles: Tile[] = products.map((product) => ({ product }))
  return (imageUrl ? [{ imageUrl }, ...tiles] : tiles).slice(0, count)
}

function Ticker({ phrases }: { phrases: string[] }) {
  if (phrases.length === 0) return null
  return (
    <div className="tpl-ticker" aria-hidden="true">
      {[0, 1].map((copy) => (
        <div key={copy} className="tpl-ticker-track">
          {[...phrases, ...phrases].map((text, i) => (
            <span key={i}>{text}</span>
          ))}
        </div>
      ))}
    </div>
  )
}

function HeroActions({ content: c, locale, className }: Pick<HeroProps, 'content' | 'locale'> & { className?: string }) {
  return (
    <div className={cn('tpl-actions flex flex-wrap items-center gap-3', className)}>
      <SmartLink href={c.href || '/catalog'} locale={locale} className="tpl-btn tpl-btn-main">
        {c.toCatalog} <ArrowRight className="size-4" aria-hidden="true" />
      </SmartLink>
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
  caption,
}: {
  product?: ShopProduct
  imageUrl?: string
  locale: Locale
  className?: string
  sizes: string
  priority?: boolean
  /** Name and price over the photo; small tiles show only the price. */
  caption?: 'full' | 'price'
}) {
  const src = imageUrl || product?.image
  if (!src) return null
  const image = (
    <>
    <ShopPhoto
      frame={imageUrl ? undefined : '4x3'}
      src={src}
      alt={imageUrl ? '' : (product?.name ?? '')}
      fill
      priority={priority}
      // `priority` alone does not render fetchpriority on the <img>.
      fetchPriority={priority ? 'high' : undefined}
      sizes={sizes}
      unoptimized={isProxiedMedia(src)}
      className={cn('transition-transform duration-700 group-hover:scale-[1.04]', imageUrl ? 'object-cover' : 'object-contain')}
    />
    </>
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
        <span className="tpl-shot-caption" data-size={caption}>
          {caption === 'full' && <span className="line-clamp-1">{product.name}</span>}
          <strong>{formatPrice(product.price, product.currency, locale)}</strong>
        </span>
      )}
    </Link>
  )
}

/* Magazine spread: text on the left, a framed photo on a tinted page. */
function SplitHero({ content, locale, imageUrl, products }: HeroProps) {
  const [tile] = heroTiles({ imageUrl, products }, 1)
  return (
    <section className={cn('grid border-b border-border', tile && 'lg:grid-cols-2')}>
      <HeroCopy
        content={content}
        locale={locale}
        className="order-2 justify-center px-6 py-10 lg:order-1 lg:px-12 lg:py-14 xl:pl-[max(3rem,calc((100vw-80rem)/2+2rem))]"
      />
      {tile && (
        <div className="tpl-plate relative order-1 flex items-center justify-center p-6 lg:order-2 lg:p-12">
          <Shot
            {...tile}
            locale={locale}
            priority
            caption="full"
            sizes="(max-width: 1024px) 80vw, 560px"
            className={imageUrl ? '!absolute inset-0 max-lg:!relative max-lg:aspect-[5/4] max-lg:w-full' : 'aspect-square w-[min(100%,34svh)] lg:w-[min(100%,35rem,66svh)]'}
          />
        </div>
      )}
    </section>
  )
}

/* Rounded pastel panel with a photo bubble. */
function PanelHero({ content, locale, imageUrl, products }: HeroProps) {
  const [main, second, third] = heroTiles({ imageUrl, products }, 3)
  return (
    <section className="mx-auto max-w-7xl px-3 pt-2 sm:px-4 lg:px-8 lg:pt-5">
      <div className="tpl-soft-panel relative isolate grid items-center gap-6 overflow-hidden px-5 pb-8 pt-7 sm:px-10 lg:grid-cols-[1.1fr_1fr] lg:gap-10 lg:px-16 lg:py-14">
        <HeroCopy content={content} locale={locale} className="relative z-10 order-2 lg:order-1" />
        {main && (
          <div className="relative order-1 mx-auto w-[min(62vw,17rem)] lg:order-2 lg:w-[min(100%,26rem)]">
            <Shot {...main} locale={locale} priority sizes="(max-width: 1024px) 62vw, 420px" className="tpl-bubble aspect-square w-full" />
            {second && (
              <Shot {...second} locale={locale} sizes="130px" className="tpl-bubble !absolute -left-8 bottom-0 aspect-square w-[32%] lg:-left-12" />
            )}
            {third && (
              <Shot {...third} locale={locale} sizes="110px" className="tpl-bubble !absolute -right-6 top-2 aspect-square w-[27%] lg:-right-8" />
            )}
          </div>
        )}
      </div>
    </section>
  )
}

/** One large square and two small ones that add up to the same height. */
function SquareTrio({ tiles, locale, className }: { tiles: Tile[]; locale: Locale; className?: string }) {
  const [main, ...side] = tiles
  if (!main) return null
  return (
    <div className={cn('tpl-trio', side.length === 2 && 'tpl-trio-full', className)}>
      <Shot {...main} locale={locale} priority caption="full" sizes="(max-width: 1024px) 66vw, 460px" className="tpl-tile aspect-square" />
      {side.length === 2 &&
        side.map((tile) => (
          <Shot key={tile.product?.id} {...tile} locale={locale} caption="price" sizes="(max-width: 1024px) 33vw, 230px" className="tpl-tile aspect-square" />
        ))}
    </div>
  )
}

/* Bento grid: one text block and square product tiles. */
function BentoHero({ content: c, locale, imageUrl, products }: HeroProps) {
  const tiles = heroTiles({ imageUrl, products }, 3)
  return (
    <section className="mx-auto max-w-7xl px-3 pt-3 sm:px-4 lg:px-8 lg:pt-6">
      <div className={cn('grid gap-3 lg:gap-4', tiles.length > 0 && 'lg:grid-cols-[1fr_auto]')}>
        <div className="tpl-tech-panel flex min-w-0 flex-col justify-end p-6 sm:p-8 lg:p-10">
          <p className="tpl-eyebrow">{c.badge}</p>
          <Headline title={c.heroTitle} className="mt-4" />
          <p className="mt-4 max-w-md text-pretty text-base text-muted-foreground">{c.heroText}</p>
          <HeroActions content={c} locale={locale} className="mt-6 lg:mt-8" />
        </div>
        <SquareTrio tiles={tiles} locale={locale} />
      </div>
    </section>
  )
}

/* Poster: huge headline on a dark field and a slanted photo. */
function PosterHero({ content: c, locale, imageUrl, products }: HeroProps) {
  const [tile] = heroTiles({ imageUrl, products }, 1)
  return (
    <section className="tpl-bold-field overflow-hidden">
      <div className={cn('mx-auto grid max-w-7xl items-center lg:gap-8 lg:px-8', tile && 'lg:grid-cols-[1.15fr_1fr]')}>
        <div className="relative z-10 order-2 px-5 pb-10 pt-6 lg:order-1 lg:px-0 lg:py-14">
          <p className="tpl-eyebrow">{c.badge}</p>
          <Headline title={c.heroTitle} className="mt-4" />
          <p className="mt-5 max-w-md text-pretty text-base opacity-80 lg:text-lg">{c.heroText}</p>
          <HeroActions content={c} locale={locale} className="mt-7" />
        </div>
        {tile && (
          <Shot
            {...tile}
            locale={locale}
            priority
            sizes="(max-width: 1024px) 100vw, 560px"
            className="tpl-slant order-1 mx-auto aspect-square w-full max-w-[31svh] lg:order-2 lg:max-w-[min(35rem,68svh)]"
          />
        )}
      </div>
    </section>
  )
}

/* Marketplace: category list, banner and two product tiles in one row. */
function MarketHero({ content: c, locale, imageUrl, products, categories, slides }: HeroProps & { slides: HeroSlide[] | null }) {
  const bannerProduct = products[0]
  const side = (slides || imageUrl ? products : products.slice(1)).slice(0, 2)
  const photo = Boolean(imageUrl || bannerProduct)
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
                      <Image src={cat.image} alt="" fill sizes="32px" unoptimized={isProxiedMedia(cat.image)} className="bg-white object-contain" />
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
                <Headline title={c.heroTitle} className="mt-3" />
                <p className="mt-3 max-w-sm text-pretty text-sm opacity-85 lg:text-base">{c.heroText}</p>
                <HeroActions content={c} locale={locale} className="mt-5" />
              </div>
              {photo && (
                <Shot
                  product={bannerProduct}
                  imageUrl={imageUrl}
                  locale={locale}
                  priority
                  sizes="(max-width: 640px) 60vw, 340px"
                  className="tpl-tile mx-auto mb-5 aspect-square w-3/5 shrink-0 sm:my-auto sm:mr-6 sm:w-[42%]"
                />
              )}
            </div>
          )}
        </div>
        {side.length === 2 && (
          <div className="grid shrink-0 grid-cols-2 gap-3 lg:w-52 lg:grid-cols-1 lg:gap-4">
            {side.map((p) => (
              <Shot key={p.id} product={p} locale={locale} caption="price" sizes="(max-width: 1024px) 50vw, 208px" className="tpl-tile aspect-square" />
            ))}
          </div>
        )}
      </div>
    </section>
  )
}

/* Calm composition with arched photos. */
function ArchesHero({ content, locale, imageUrl, products }: HeroProps) {
  const [main, second] = heroTiles({ imageUrl, products }, 2)
  return (
    <section className="tpl-natural-field">
      <div className={cn('mx-auto grid max-w-7xl items-center gap-8 px-5 py-8 lg:gap-14 lg:px-8 lg:py-14', main && 'lg:grid-cols-2')}>
        <HeroCopy content={content} locale={locale} />
        {main && (
          <div className="flex items-end justify-center gap-4 lg:gap-6">
            <Shot
              {...main}
              locale={locale}
              priority
              caption="price"
              sizes="(max-width: 1024px) 60vw, 360px"
              className={cn('tpl-arch aspect-square', second ? 'w-[60%]' : 'w-[72%]')}
            />
            {second && <Shot {...second} locale={locale} sizes="(max-width: 1024px) 35vw, 220px" className="tpl-arch aspect-square w-[36%]" />}
          </div>
        )}
      </div>
    </section>
  )
}

/* Large type and thin rules, photos in a strict grid. */
function TypeHero({ content: c, locale, imageUrl, products }: HeroProps) {
  const tiles = heroTiles({ imageUrl, products }, 3)
  return (
    <section className="mx-auto max-w-7xl px-4 pt-8 lg:px-8 lg:pt-12">
      <Headline title={c.heroTitle} />
      <div className="mt-6 grid gap-6 border-t border-foreground pt-5 lg:mt-9 lg:grid-cols-[1fr_auto] lg:gap-12 lg:pt-8">
        <div>
          <p className="tpl-eyebrow">{c.badge}</p>
          <p className="mt-3 max-w-sm text-pretty text-base text-muted-foreground lg:text-lg">{c.heroText}</p>
          <HeroActions content={c} locale={locale} className="mt-6" />
        </div>
        <SquareTrio tiles={tiles} locale={locale} />
      </div>
    </section>
  )
}

/* Centred text above three photos, the middle one is the star. */
function StageHero({ content, locale, imageUrl, products }: HeroProps) {
  const [main, left, right] = heroTiles({ imageUrl, products }, 3)
  return (
    <Field name="stage">
      <HeroCopy content={content} locale={locale} center className="mx-auto max-w-3xl" />
      {main && (
        <div className="tpl-stage">
          {left && right && <Shot {...left} locale={locale} sizes="(max-width: 1024px) 28vw, 240px" className="tpl-pic aspect-square" />}
          <Shot {...main} locale={locale} priority caption="full" sizes="(max-width: 1024px) 60vw, 360px" className="tpl-pic tpl-stage-main aspect-square" />
          {left && right && <Shot {...right} locale={locale} sizes="(max-width: 1024px) 28vw, 240px" className="tpl-pic aspect-square" />}
        </div>
      )}
    </Field>
  )
}

/** Photo with the name and price under it. */
function Figure({ tile, locale, sizes, priority }: { tile: Tile; locale: Locale; sizes: string; priority?: boolean }) {
  const { product } = tile
  return (
    <div className="tpl-figure min-w-0">
      <Shot {...tile} locale={locale} sizes={sizes} priority={priority} className="tpl-pic aspect-square" />
      {product && !tile.imageUrl && (
        <Link href={localizedPath(`/product/${product.slug}`, locale)} tabIndex={-1} className="mt-3 block text-sm leading-snug">
          <span className="line-clamp-1">{product.name}</span>
          <strong className="mt-0.5 block text-base">{formatPrice(product.price, product.currency, locale)}</strong>
        </Link>
      )}
    </div>
  )
}

/* Headline across the page, a shelf of products right under it. */
function LineupHero({ content: c, locale, imageUrl, products }: HeroProps) {
  const tiles = heroTiles({ imageUrl, products }, 4)
  return (
    <Field name="lineup">
      <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr] lg:items-end lg:gap-12">
        <div className="min-w-0">
          <p className="tpl-eyebrow">{c.badge}</p>
          <Headline title={c.heroTitle} className="mt-4" />
        </div>
        <div>
          <p className="tpl-hero-text max-w-md text-pretty text-base lg:text-lg">{c.heroText}</p>
          <HeroActions content={c} locale={locale} className="mt-5" />
        </div>
      </div>
      {tiles.length > 0 && (
        <div className="tpl-shelf" style={{ '--n': tiles.length } as CSSProperties}>
          {tiles.map((tile, i) => (
            <Figure key={tile.product?.id ?? 'owner'} tile={tile} locale={locale} priority={i === 0} sizes="(max-width: 1024px) 44vw, 290px" />
          ))}
        </div>
      )}
    </Field>
  )
}

/* Text next to a staggered block of four photos. */
function MosaicHero({ content, locale, imageUrl, products }: HeroProps) {
  const tiles = heroTiles({ imageUrl, products }, 4)
  const shown = tiles.length === 3 ? tiles.slice(0, 2) : tiles
  return (
    <Field name="mosaic" className={cn('grid items-center gap-8 lg:gap-16', shown.length > 0 && 'lg:grid-cols-[1.1fr_1fr]')}>
      <HeroCopy content={content} locale={locale} />
      {shown.length > 0 && (
        <div className="tpl-mosaic" data-count={shown.length}>
          {shown.map((tile, i) => (
            <Shot key={tile.product?.id ?? 'owner'} {...tile} locale={locale} priority={i === 0} caption="price" sizes="(max-width: 1024px) 45vw, 260px" className="tpl-pic aspect-square" />
          ))}
        </div>
      )}
    </Field>
  )
}

/* A room over most of the screen, the text beside it; on a phone the photo goes edge to edge. */
function RoomHero({ content, locale, imageUrl, products }: HeroProps) {
  const [tile] = heroTiles({ imageUrl, products }, 1)
  const [star] = products
  return (
    <Field name="room" className={cn('tpl-room', !tile && 'tpl-room-plain')}>
      <HeroCopy content={content} locale={locale} className="tpl-room-copy" />
      {tile && (
        <div className="tpl-room-photo">
          <Shot {...tile} locale={locale} priority sizes="(max-width: 1024px) 100vw, 860px" className="tpl-pic size-full" />
          {star && (
            <Link href={localizedPath(`/product/${star.slug}`, locale)} className="tpl-room-tag">
              <span className="min-w-0 flex-1">
                <span className="line-clamp-1 text-sm">{star.name}</span>
                <strong className="text-base lg:text-lg">{formatPrice(star.price, star.currency, locale)}</strong>
              </span>
              <ArrowRight className="size-5 shrink-0" aria-hidden="true" />
            </Link>
          )}
        </div>
      )}
    </Field>
  )
}

/* One product presented large on the left, its price tag inside the text. */
function ShowcaseHero({ content, locale, imageUrl, products }: HeroProps) {
  const [tile] = heroTiles({ imageUrl, products }, 1)
  const [star] = products
  return (
    <Field name="showcase" className={cn('grid items-center gap-7 lg:gap-16', tile && 'lg:grid-cols-[auto_1fr]')}>
      {tile && (
        <Shot
          {...tile}
          locale={locale}
          priority
          sizes="(max-width: 1024px) 80vw, 500px"
          className="tpl-pic mx-auto aspect-square w-[min(100%,40svh)] lg:w-[min(31rem,40vw,60svh)]"
        />
      )}
      <div className="min-w-0">
        <HeroCopy content={content} locale={locale} />
        {star && (
          <Link href={localizedPath(`/product/${star.slug}`, locale)} className="tpl-ticket">
            <span className="line-clamp-2 min-w-0 flex-1 text-sm lg:text-base">{star.name}</span>
            <strong className="shrink-0 text-lg lg:text-xl">{formatPrice(star.price, star.currency, locale)}</strong>
            <ArrowRight className="size-5 shrink-0" aria-hidden="true" />
          </Link>
        )}
      </div>
    </Field>
  )
}

const categoryPath = (cat: HeroCategory, locale: Locale) => localizedPath(cat.slug ? `/category/${cat.slug}` : '/catalog', locale)

function CategoryThumb({ category, className }: { category: HeroCategory; className?: string }) {
  if (!category.image) return null
  return (
    <span className={cn('relative shrink-0 overflow-hidden bg-white', className)}>
      <Image src={category.image} alt="" fill sizes="64px" unoptimized={isProxiedMedia(category.image)} className="object-contain" />
    </span>
  )
}

/* Contents page: the categories themselves are the first screen. */
function IndexHero({ content, locale, categories }: HeroProps) {
  const list = categories.slice(0, 6)
  return (
    <Field name="index" className={cn('grid items-center gap-8 lg:gap-20', list.length > 0 && 'lg:grid-cols-2')}>
      <HeroCopy content={content} locale={locale} />
      {list.length > 0 && (
        <ul className="tpl-index">
          {list.map((cat) => (
            <li key={cat.id}>
              <Link href={categoryPath(cat, locale)} className="group">
                <CategoryThumb category={cat} className="tpl-index-thumb" />
                <span className="line-clamp-1 min-w-0 flex-1">{cat.name}</span>
                <ArrowRight className="size-5 shrink-0 transition-transform group-hover:translate-x-1" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Field>
  )
}

/* Search first: for shops where people come with a name or a part number. */
function FinderHero({ content: c, locale, products, categories }: HeroProps) {
  return (
    <Field name="finder">
      <div className="mx-auto flex max-w-3xl flex-col items-center text-center">
        <p className="tpl-eyebrow">{c.badge}</p>
        <Headline title={c.heroTitle} className="mt-4" />
        <p className="tpl-hero-text mt-4 max-w-lg text-pretty text-base lg:text-lg">{c.heroText}</p>
        <div className="tpl-finder-search">
          <SearchBox />
        </div>
        <HeroActions content={c} locale={locale} className="mt-4 justify-center" />
      </div>
      {categories.length > 0 && (
        <ul className="tpl-chips">
          {categories.slice(0, 8).map((cat) => (
            <li key={cat.id}>
              <Link href={categoryPath(cat, locale)}>
                <CategoryThumb category={cat} className="size-8 rounded-full" />
                {cat.name}
              </Link>
            </li>
          ))}
        </ul>
      )}
      {products.length > 2 && (
        <div className="tpl-finds">
          {products.slice(0, 3).map((p) => (
            <Link key={p.id} href={localizedPath(`/product/${p.slug}`, locale)}>
              <CategoryThumb category={{ id: p.id, name: p.name, image: p.image }} className="size-16 rounded-md" />
              <span className="min-w-0 text-sm">
                <span className="line-clamp-2 leading-snug">{p.name}</span>
                <strong className="mt-1 block">{formatPrice(p.price, p.currency, locale)}</strong>
              </span>
            </Link>
          ))}
        </div>
      )}
    </Field>
  )
}

/* A hand of three cards next to the text. */
function FanHero({ content, locale, imageUrl, products }: HeroProps) {
  const [main, left, right] = heroTiles({ imageUrl, products }, 3)
  return (
    <Field name="fan" className={cn('grid items-center gap-8 lg:gap-12', main && 'lg:grid-cols-[1fr_1.1fr]')}>
      <HeroCopy content={content} locale={locale} className="max-lg:order-2" />
      {main && (
        <div className="tpl-fan">
          {left && right && <Shot {...left} locale={locale} sizes="(max-width: 1024px) 40vw, 260px" className="tpl-pic !absolute aspect-square" />}
          {left && right && <Shot {...right} locale={locale} sizes="(max-width: 1024px) 40vw, 260px" className="tpl-pic !absolute aspect-square" />}
          <Shot {...main} locale={locale} priority caption="full" sizes="(max-width: 1024px) 50vw, 340px" className="tpl-pic tpl-fan-main !absolute aspect-square" />
        </div>
      )}
    </Field>
  )
}
