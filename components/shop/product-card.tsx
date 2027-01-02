'use client'

import { preorderTermText } from '@/lib/shop/preorder'
import Link from 'next/link'
import { ShopPhoto } from '@/components/shop/photo-fill'
import { useRouter } from 'next/navigation'
import { Check, ShoppingCart } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { purchaseLimit } from '@/lib/shop/purchase-limit'
import { useCart } from '@/lib/shop/cart-context'
import { formatPrice, formatProductPrice } from '@/lib/shop/format'
import type { ShopProduct } from '@/lib/shop/queries'
import { useI18n } from '@/lib/i18n/client'
import { localizedPath } from '@/lib/i18n/config'
import { fillTemplate } from '@/lib/i18n/dictionaries'
import { pluralize } from '@/lib/i18n/plural'
import { FavoriteButton } from '@/components/shop/favorite-button'
import { OneClickBuyButton } from '@/components/shop/one-click-buy'
import { cardThumbUrl, isProxiedMedia } from '@/lib/shop/own-image-url'
import { cn } from '@/lib/utils'

const IMAGE_SIZES = '(max-width: 640px) 50vw, (max-width: 1024px) 33vw, (max-width: 1280px) 20vw, 16vw'
const ROOM_SIZES = '(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 24vw'

export function ProductCard({ product, priority = false }: { product: ShopProduct; priority?: boolean }) {
  const { add, preorderDays } = useCart()
  const router = useRouter()
  const { dict, locale } = useI18n()
  const href = localizedPath(`/product/${product.slug}`, locale)
  const [added, setAdded] = useState(false)
  // Listing payloads strip options/variants (toListingCard). The flag is set
  // before that strip. Fall back to the live arrays for cards that still
  // carry them (related products). A single "34-37" range is not a choice.
  const needsSize =
    product.needsSizeChoice ??
    (product.variantsEnabled &&
      product.options.some((o) => o.values.length > 1) &&
      product.variants.length > 1)

  const primary = product.image
  const hoverImage = useMemo(() => {
    const extras = (product.images ?? []).filter((url) => url && url !== primary)
    return extras[0] ?? null
  }, [product.images, primary])
  // The hover photo is only ever visible after a pointer enters the card, so
  // it is mounted on demand. Rendering it upfront doubled the number of
  // <img> tags (and srcset strings) in every listing page's HTML.
  const [showHover, setShowHover] = useState(false)

  // Not every photo has a small copy.
  const [noThumb, setNoThumb] = useState<string[]>([])
  const cardSrc = (src: string) => (noThumb.includes(src) ? src : cardThumbUrl(src))
  const dropThumb = (src: string) => setNoThumb((list) => (list.includes(src) ? list : [...list, src]))

  const nameRef = useRef<HTMLAnchorElement>(null)
  const [truncated, setTruncated] = useState(false)
  useEffect(() => {
    const el = nameRef.current
    if (!el) return
    const check = () => setTruncated(el.scrollHeight > el.clientHeight + 1)
    check()
    const ro = new ResizeObserver(check)
    ro.observe(el)
    return () => ro.disconnect()
  }, [product.name])

  const discount =
    product.oldPrice && product.oldPrice > product.price
      ? Math.round((1 - product.price / product.oldPrice) * 100)
      : 0
  // Automatic-promotion badge (3.4.103): the discount is applied at checkout,
  // never to the displayed price — so a percentage promo gives a real "−N%"
  // and a fixed-amount promo gets a generic badge with no invented number.
  // This is a separate fact from the oldPrice cut above: the two are never
  // merged into one number, so the promo badge is always shown, even when
  // the product already has a displayed-price cut. It is labelled
  // "Акція −N%" (not a bare "−N%") so it cannot be mistaken for part of
  // that cut.
  const promoDiscountPct = product.promoDiscountPct ?? 0
  const promoFixed = promoDiscountPct === 0 && Boolean(product.promoFixed)

  function handleAdd() {
    if (!product.inStock) return
    if (needsSize) {
      router.push(href)
      return
    }
    add(
      {
        id: product.id,
        slug: product.slug,
        name: product.name,
        price: product.price,
        image: product.image,
        maxQuantity: purchaseLimit(product, product.quantity),
        preorder: product.isPreorder ? { days: product.preorderDays, stock: 0 } : undefined,
      },
      1,
    )
    setAdded(true)
    setTimeout(() => setAdded(false), 2000)
  }

  const addLabel = needsSize
    ? dict.product.chooseSize
    : added
      ? dict.product.addedToCartVariant
      : dict.product.buy
  const canBuy = product.inStock

  return (
    <article
      onPointerEnter={() => setShowHover(true)}
      onFocusCapture={() => setShowHover(true)}
      className="tpl-card group relative flex h-full flex-col overflow-hidden rounded-xl border border-border bg-card shadow-sm transition-all duration-300 sm:rounded-2xl sm:hover:-translate-y-0.5 hover:border-foreground/20 hover:shadow-md"
    >
      <div className="tpl-card-media relative overflow-hidden rounded-t-xl bg-white dark:bg-neutral-900 sm:rounded-t-2xl">
        <Link href={href} className="tpl-card-photo relative block aspect-square overflow-hidden">
          {primary ? (
            <>
              <ShopPhoto
                src={cardSrc(primary)}
                original={primary}
                frame="3x2"
                spinner
                onFailed={() => dropThumb(primary)}
                alt={product.name}
                fill
                sizes={IMAGE_SIZES}
                roomSizes={ROOM_SIZES}
                quality={75}
                priority={priority}
                // NB: `priority` alone does NOT put fetchpriority="high" on
                // the <img> in Next 16 (verified live on the product gallery:
                // priority gave a preload link but no fetchpriority attribute,
                // and Lighthouse flagged the lazy LCP card image on category
                // pages). Pass it explicitly for priority cards.
                fetchPriority={priority ? 'high' : undefined}
                unoptimized={isProxiedMedia(primary)}
                loading={priority ? 'eager' : 'lazy'}
                className={cn(
                  'object-contain p-2 transition duration-500 group-hover:scale-[1.03] sm:p-3',
                  hoverImage && showHover && 'sm:group-hover:opacity-0',
                )}
              />
              {hoverImage && showHover && (
                <ShopPhoto
                  src={cardSrc(hoverImage)}
                  original={hoverImage}
                  frame="3x2"
                  onFailed={() => dropThumb(hoverImage)}
                  alt=""
                  fill
                  sizes={IMAGE_SIZES}
                roomSizes={ROOM_SIZES}
                  quality={70}
                  unoptimized={isProxiedMedia(hoverImage)}
                  fillClassName="hidden opacity-0 transition-opacity duration-300 group-hover:opacity-100 sm:block"
                  className="hidden object-contain p-2 opacity-0 transition-opacity duration-300 group-hover:opacity-100 sm:block sm:p-3"
                />
              )}
            </>
          ) : (
            <div className="flex h-full items-center justify-center px-2 text-center text-[11px] text-muted-foreground">
              {dict.product.noPhoto}
            </div>
          )}
        </Link>

        <div className="tpl-card-badges absolute left-1.5 sm:left-2.5 top-2.5 z-10 flex max-w-[calc(100%-3rem)] flex-col items-start gap-1">
          {discount > 0 && (
            <span className="rounded bg-destructive px-1.5 py-0.5 text-[10px] font-semibold leading-4 text-destructive-foreground">
              −{discount}%
            </span>
          )}
          {promoDiscountPct > 0 && (
            <span className="rounded bg-destructive px-1.5 py-0.5 text-[10px] font-semibold leading-4 text-destructive-foreground">
              {dict.product.promoBadge} −{promoDiscountPct}%
            </span>
          )}
          {promoFixed && (
            <span className="rounded bg-destructive px-1.5 py-0.5 text-[10px] font-semibold leading-4 text-destructive-foreground">
              {dict.product.promoBadge}
            </span>
          )}
          {/* «Хіт» is admin-curated; Prom imports leave isPopular unset, and
              a store-wide flag would paint the whole first page as hits. */}
          {product.isPreorder ? (
            <span className="tpl-card-preorder rounded bg-primary px-1 max-sm:tracking-tight sm:px-1.5 py-0.5 text-[10px] font-medium leading-4 text-primary-foreground">
              {dict.product.preorder}
            </span>
          ) : product.isComingSoon ? (
            <span className="rounded bg-warning px-1.5 py-0.5 text-[10px] font-medium leading-4 text-background">
              {dict.product.comingSoon}
            </span>
          ) : (
            !product.inStock && (
              <span className="rounded bg-secondary/95 px-1.5 py-0.5 text-[10px] font-medium leading-4 text-secondary-foreground">
                {dict.product.outOfStock}
              </span>
            )
          )}
        </div>

        <FavoriteButton
          productId={product.id}
          className="tpl-card-fav absolute right-1.5 top-1.5 z-10 size-7 border-0 bg-white text-neutral-500 shadow-md hover:bg-white hover:text-destructive sm:right-2 sm:top-2 sm:size-8"
        />
      </div>

      <div className="tpl-card-body flex flex-1 flex-col gap-1.5 p-2.5 sm:p-3">
        <div className="relative min-h-[2.75rem]">
          <Link
            ref={nameRef}
            href={href}
            title={product.name}
            className="tpl-card-name peer line-clamp-2 text-sm font-semibold leading-snug text-foreground hover:text-primary"
          >
            {product.name}
          </Link>
          {truncated && (
            <Link
              href={href}
              tabIndex={-1}
              aria-hidden="true"
              className="pointer-events-none invisible absolute -inset-x-1 bottom-[-0.2rem] z-20 rounded-md border border-border bg-card p-1.5 text-[12px] font-normal leading-snug text-foreground opacity-0 shadow-md transition-opacity duration-150 hover:pointer-events-auto hover:visible hover:opacity-100 hover:text-primary peer-hover:pointer-events-auto peer-hover:visible peer-hover:opacity-100"
            >
              {product.name}
            </Link>
          )}
        </div>

        {product.purchasedCount >= 5 ? (
          <span className="text-[10px] text-muted-foreground sm:text-[11px]">
            {fillTemplate(
              pluralize(
                product.purchasedCount,
                dict.product.purchasedOne,
                dict.product.purchasedFew,
                dict.product.purchasedMany,
              ),
              { count: product.purchasedCount },
            )}
          </span>
        ) : null}

        {/* Without the second button the price would sink below its neighbours. */}
        <div className={cn('tpl-card-foot flex flex-col items-stretch gap-2 pt-1', !product.isPreorder && 'mt-auto')}>
          <div className="tpl-card-prices flex min-h-[2.5rem] w-full flex-col items-start justify-center">
            {product.oldPrice && product.oldPrice > product.price ? (
              <span className="block truncate text-sm leading-none text-muted-foreground line-through">
                {formatPrice(product.oldPrice, product.currency, locale)}
              </span>
            ) : null}
            <span className="tpl-card-price block truncate text-lg font-extrabold leading-tight tracking-tight text-foreground">
              {formatProductPrice(product, locale)}
            </span>
          </div>
          {/* Stock line — only for regular listings; preorder shows its term,
              coming-soon already carries a badge and keeps an empty line to
              keep the buy buttons aligned across the row. */}
          <span
            className={cn(
              'tpl-card-stock text-xs font-medium',
              product.isPreorder ? 'text-primary' : product.inStock ? 'text-success' : 'text-muted-foreground',
            )}
          >
            {product.isPreorder
              ? preorderTermText(product.preorderDays ?? preorderDays, locale) || (locale === 'ru' ? 'Под заказ' : 'Під замовлення')
              : product.isComingSoon
              ? '\u00a0'
              : product.inStock
                ? locale === 'ru'
                  ? 'В наличии'
                  : 'В наявності'
                : dict.product.outOfStock}
          </span>
          <Button
            size="sm"
            onClick={handleAdd}
            disabled={!canBuy}
            aria-label={addLabel}
            data-testid={needsSize ? 'choose-size' : 'add-to-cart'}
            className={cn(
              'tpl-card-buy h-9 w-full rounded-lg px-2 text-sm font-semibold',
              added && 'bg-success text-primary-foreground hover:bg-success',
            )}
          >
            {added && !needsSize ? (
              <>
                <Check className="size-3.5" />
                <span>{addLabel}</span>
              </>
            ) : (
              <>
                <ShoppingCart className="size-3.5" />
                <span>{addLabel}</span>
              </>
            )}
          </Button>
          <OneClickBuyButton product={product} className="tpl-card-oneclick" />
        </div>
      </div>
    </article>
  )
}
