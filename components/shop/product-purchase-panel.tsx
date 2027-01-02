'use client'

import { preorderLabel } from '@/lib/shop/preorder'
import { useMemo, useRef, useState } from 'react'
import { CreditCard, Flame, Minus, Plus, ShoppingCart, Star, ShieldCheck, Truck } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import type { PhotoFrame } from '@/lib/shop/photo-frame'
import { ProductGallery } from '@/components/shop/product-gallery'
import { ProductStickyBuyBar } from '@/components/shop/product-sticky-buy-bar'
import { ProductVariantSelector } from '@/components/shop/product-variant-selector'
import { FavoriteButton } from '@/components/shop/favorite-button'
import { OneClickBuyButton } from '@/components/shop/one-click-buy'
import { PaymentDeliveryBadges, type SafeMethod } from '@/components/shop/payment-delivery-badges'
import { StockAlertForm } from '@/components/shop/stock-alert-form'
import { PromoTimer } from '@/components/shop/promo-timer'
import { purchaseLimit } from '@/lib/shop/purchase-limit'
import { useCart } from '@/lib/shop/cart-context'
import { formatPrice, formatProductPrice } from '@/lib/shop/format'
import { galleryMediaPath, galleryMediaPathList } from '@/lib/shop/own-image-url'
import { useI18n } from '@/lib/i18n/client'
import { fillTemplate } from '@/lib/i18n/dictionaries'
import { pluralize } from '@/lib/i18n/plural'
import { cn } from '@/lib/utils'
import type { ShopProduct, ProductVariant } from '@/lib/shop/queries'

type Labels = {
  locale: 'uk' | 'ru'
  sku: string
  inStock: string
  outOfStock: string
  noPhoto: string
}

export function variantLabel(v: ProductVariant): string {
  return Object.entries(v.options)
    .map(([k, val]) => `${k}: ${val}`)
    .join(' / ')
}

// Finds the variant matching every selected axis, if fully chosen.
function matchVariant(variants: ProductVariant[], selected: Record<string, string>, optionCount: number) {
  if (Object.keys(selected).length < optionCount) return null
  return (
    variants.find((v) => Object.entries(selected).every(([k, val]) => v.options[k] === val)) ?? null
  )
}

/** What the owner chose for this page in the constructor (lib/design/shop-fields.ts). */
export type ProductInside = {
  gallery: string
  frame?: PhotoFrame
  photo: string
  note: string
  noOneClick: boolean
  noSku: boolean
  noSold: boolean
  noTrust: boolean
  noPay: boolean
}
const COLUMNS: Record<string, string> = {
  wide: 'lg:grid-cols-[minmax(0,1.7fr)_minmax(320px,1fr)]',
  narrow: 'lg:grid-cols-[minmax(0,0.8fr)_minmax(340px,1fr)]',
  right: 'lg:grid-cols-[minmax(340px,1fr)_minmax(0,1.15fr)]',
}

export function ProductPurchasePanel({
  product,
  reviewAvg,
  reviewCount,
  labels,
  deliveryMethods = [],
  paymentMethods = [],
  promo = null,
  stockAlerts = false,
  inside,
}: {
  product: ShopProduct
  reviewAvg: number
  reviewCount: number
  labels: Labels
  deliveryMethods?: SafeMethod[]
  paymentMethods?: SafeMethod[]
  promo?: { name: string; endsAt: string | null } | null
  /** Offer a letter when a sold-out product is back. */
  stockAlerts?: boolean
  inside: ProductInside
}) {
  const { add, preorderDays } = useCart()
  const { dict, locale } = useI18n()
  const tp = dict.product
  const [qty, setQty] = useState(1)
  const panelRef = useRef<HTMLDivElement>(null)
  const hasVariants = product.variantsEnabled && product.options.length > 0 && product.variants.length > 0
  const [selected, setSelected] = useState<Record<string, string>>({})

  const selectedVariant = useMemo(
    () => (hasVariants ? matchVariant(product.variants, selected, product.options.length) : null),
    [hasVariants, product.variants, product.options.length, selected],
  )

  // Effective price / stock: from the chosen variant, else the product aggregate.
  const price = selectedVariant?.price ?? product.price
  const oldPrice = selectedVariant ? selectedVariant.oldPrice : product.oldPrice
  // One size may be sold out and made to order while the others are in stock.
  const isPreorder = product.isPreorder || (product.availabilityMode === 'preorder' && selectedVariant?.quantity === 0)
  const maxQty = purchaseLimit({ isPreorder }, selectedVariant?.quantity ?? product.quantity)
  const available = hasVariants ? (selectedVariant ? selectedVariant.inStock : product.inStock) : product.inStock

  // Availability is shown as a band, never the exact count: under 10 shows
  // the low-stock wording, 10 or more shows "10+".
  const isLowStockBand = !isPreorder && maxQty != null && maxQty >= 1 && maxQty < 10
  const stockBandLabel = isLowStockBand
    ? tp.lowStockBand
    : maxQty != null && maxQty >= 10
      ? `${tp.inStockCount} 10+`
      : tp.inStock

  const discount = oldPrice && oldPrice > price ? Math.round((1 - price / oldPrice) * 100) : 0

  // Displayed price follows the chosen quantity (unit price × qty), so the
  // shopper always sees the actual amount for the selection.
  const shownPrice = formatProductPrice({ price, currency: product.currency, unit: product.unit, priceFrom: product.priceFrom && !selectedVariant }, locale, qty)
  const displayOldPrice = oldPrice ? oldPrice * qty : null

  // Галерея тянет 1000px-деривативы с CDN Prom (в БД лежат w700) —
  // иначе фото на всю ширину карточки выглядят пиксельными.
  const galleryImages = galleryMediaPathList(
    product.images.length > 0 ? product.images : [product.image].filter((v): v is string => Boolean(v)),
  )

  // Only the ways to pay that are switched on in the settings.
  const has = (code: string) => paymentMethods.some((m) => m.code === code)
  const ru = locale === 'ru'
  const offlinePayment = has('cod')
    ? (ru ? 'Наложенный платёж' : 'Накладений платіж') +
      (has('requisites') ? (ru ? ' или по реквизитам' : ' або за реквізитами') : '')
    : has('requisites')
      ? ru ? 'Оплата по реквизитам' : 'Оплата за реквізитами'
      : null

  function handleSelect(optionName: string, value: string) {
    setSelected((prev) => ({ ...prev, [optionName]: value }))
    setQty(1)
  }

  function ensureReady(): boolean {
    if (hasVariants && !selectedVariant) {
      toast.error(tp.selectVariant)
      return false
    }
    if (!available) {
      toast.error(tp.notAvailable)
      return false
    }
    return true
  }

  function buildItem() {
    return {
      id: product.id,
      slug: product.slug,
      name: product.name,
      price,
      image: selectedVariant?.image ?? product.image,
      maxQuantity: maxQty,
      preorder: isPreorder ? { days: product.preorderDays, stock: 0 } : undefined,
      variantId: selectedVariant?.id ?? null,
      variantLabel: selectedVariant ? variantLabel(selectedVariant) : null,
    }
  }

  function addToCart() {
    if (!ensureReady()) return
    add(buildItem(), qty)
  }

  return (
    <>
    <div ref={panelRef} className={cn('grid grid-cols-1 items-start gap-4 lg:gap-10', COLUMNS[inside.photo] ?? 'lg:grid-cols-[minmax(0,1.15fr)_minmax(340px,1fr)]')}>
      <ProductGallery
        images={galleryImages}
        alt={product.name}
        discount={discount}
        noPhotoLabel={labels.noPhoto}
        view={inside.gallery}
        frame={inside.frame}
        selectedImage={selectedVariant?.image ? galleryMediaPath(selectedVariant.image) : null}
      />

      <div className={cn('space-y-4 lg:rounded-2xl lg:border lg:border-border lg:bg-card lg:p-5', inside.photo === 'right' && 'lg:order-first')}>
        <h1 className="text-lg font-semibold leading-snug tracking-tight text-foreground lg:text-[22px]">
          {product.name}
        </h1>

        <div className="flex flex-wrap items-center gap-4">
          {reviewCount > 0 && (
            <div className="flex items-center gap-1.5">
              <div className="flex">
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star
                    key={n}
                    className={
                      n <= Math.round(reviewAvg)
                        ? 'size-4 fill-warning text-warning'
                        : 'size-4 text-muted-foreground'
                    }
                  />
                ))}
              </div>
              <span className="text-sm text-muted-foreground">
                {reviewAvg.toFixed(1)} ({reviewCount})
              </span>
            </div>
          )}
          {!inside.noSku && (selectedVariant?.sku ?? product.sku) && (
            <span className="text-sm text-muted-foreground">
              {labels.sku}: {selectedVariant?.sku ?? product.sku}
            </span>
          )}
          <span
            className={
              isPreorder
                ? 'text-sm font-medium text-primary'
                : product.isComingSoon
                  ? 'text-sm font-medium text-foreground'
                  : available
                    ? 'text-sm font-medium text-success'
                    : 'text-sm text-destructive'
            }
          >
            {isPreorder
              ? preorderLabel(product.preorderDays ?? preorderDays, locale)
              : product.isComingSoon
                ? tp.comingSoon
                : available
                  ? labels.inStock
                  : labels.outOfStock}
          </span>
          {!inside.noSold && product.purchasedCount > 0 && (
            <span className="text-sm text-muted-foreground">
              {fillTemplate(
                pluralize(product.purchasedCount, dict.product.purchasedOne, dict.product.purchasedFew, dict.product.purchasedMany),
                { count: product.purchasedCount }
              )}
            </span>
          )}
        </div>

        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-end gap-x-3 gap-y-1">
            {displayOldPrice && (
              <span className="whitespace-nowrap text-base text-muted-foreground line-through">
                {formatPrice(displayOldPrice, product.currency, locale)}
              </span>
            )}
            <span className="whitespace-nowrap text-[28px] font-bold leading-none text-foreground lg:text-3xl">
              {shownPrice}
            </span>
            {discount > 0 && (
              <span className="mb-1 rounded-full bg-destructive px-2.5 py-1 text-xs font-bold text-destructive-foreground">
                −{discount}%
              </span>
            )}
          </div>
          {qty > 1 && (
            <span className="text-sm text-muted-foreground">
              {formatPrice(price, product.currency, locale)} × {qty} {product.unit ?? tp.unitsShort}
            </span>
          )}
        </div>

        {/* The timer shows whenever a real automatic promotion targets this
            product — not only when an oldPrice cut exists. The discount is
            applied at checkout, never to the displayed price, so the hint
            below always shows with a promo — including when the product also
            has an oldPrice cut — so the two discounts are never confused.
            An open-ended promo (endsAt null) has no countdown to show, so
            it renders the same-styled banner with the no-expiry wording. */}
        {promo && promo.endsAt ? (
          <PromoTimer endsAt={promo.endsAt} label={dict.product.promoTimerLabel} locale={locale} />
        ) : promo ? (
          <div className="flex items-center gap-2 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-2.5 text-sm font-medium text-destructive">
            <Flame className="size-4 shrink-0" />
            <span>{dict.product.promoNoEndDate}</span>
          </div>
        ) : null}
        {promo && (
          <p className="text-xs text-muted-foreground">{dict.product.promoCheckoutHint}</p>
        )}

        {hasVariants && (
          <ProductVariantSelector
            options={product.options}
            variants={product.variants}
            selected={selected}
            onSelect={handleSelect}
          />
        )}

        {available ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <span className="text-sm font-medium text-foreground">{tp.quantity}</span>
              <div className="flex items-center gap-1">
                <Button variant="outline" size="icon" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label={tp.decrease}>
                  <Minus className="size-4" />
                </Button>
                <span className="w-12 text-center text-lg font-medium">{qty}</span>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setQty((q) => Math.min(maxQty || 1, q + 1))}
                  disabled={qty >= (maxQty || 1)}
                  aria-label={tp.increase}
                >
                  <Plus className="size-4" />
                </Button>
              </div>
              {(!hasVariants || selectedVariant) && available && !isPreorder && (
                <span
                  className={cn(
                    'whitespace-nowrap text-sm',
                    isLowStockBand ? 'font-semibold text-destructive' : 'text-muted-foreground',
                  )}
                >
                  {stockBandLabel}
                </span>
              )}
            </div>

            <div className="flex flex-col gap-2.5">
              <div className="flex items-stretch gap-2 sm:gap-3">
                <Button size="lg" className="tpl-cta h-11 min-w-0 flex-1 rounded-full text-base" data-testid="add-to-cart" onClick={addToCart}>
                  <ShoppingCart className="mr-1 size-5" /> {isPreorder ? tp.preorderCta : tp.addToCart}
                </Button>
                <FavoriteButton productId={product.id} size="lg" className="h-11 shrink-0" />
              </div>
              {!inside.noOneClick && !isPreorder && (
                <OneClickBuyButton
                  product={product}
                  variantId={selectedVariant?.id}
                  className="tpl-cta h-11 w-full rounded-full border-primary/40 bg-primary/5 text-base text-primary hover:bg-primary/10 hover:text-primary"
                />
              )}
            </div>
          </div>
        ) : (
          <div className={cn('rounded-xl border border-border bg-muted/50 p-4 text-center text-muted-foreground')}>
            {hasVariants && !selectedVariant ? tp.selectVariant : tp.notAvailable}
            {stockAlerts && (
              <div className="mt-3">
                <StockAlertForm key={selectedVariant?.id ?? 0} productId={product.id} variantId={selectedVariant?.id} />
              </div>
            )}
            <FavoriteButton productId={product.id} size="lg" className="mx-auto mt-3" />
          </div>
        )}

        {inside.note && <p className="whitespace-pre-line rounded-xl bg-muted/50 px-4 py-3 text-sm text-foreground">{inside.note}</p>}

        {!inside.noTrust && (
          <div className="space-y-2 border-t border-border pt-4">
            {deliveryMethods.some((m) => m.code === 'nova_poshta') && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Truck className="size-4 shrink-0 text-primary" />
                {locale === 'ru' ? 'Нова Пошта по всей Украине' : 'Нова Пошта по всій Україні'}
              </div>
            )}
            {offlinePayment && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <CreditCard className="size-4 shrink-0 text-primary" /> {offlinePayment}
              </div>
            )}
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <ShieldCheck className="size-4 shrink-0 text-primary" /> {tp.officialWarranty}
            </div>
          </div>
        )}

        {!inside.noPay && <PaymentDeliveryBadges delivery={deliveryMethods} payment={paymentMethods} />}
      </div>

      {/* The mobile sticky buy bar is intentionally removed: the price and
          the add-to-cart button already exist on the page, and the pinned
          duplicate floated over the bottom navigation and covered content.
          The bottom app navigation itself is untouched. */}
    </div>

    <ProductStickyBuyBar
      targetRef={panelRef}
      name={product.name}
      image={galleryMediaPath(selectedVariant?.image ?? product.image)}
      price={shownPrice}
      oldPrice={displayOldPrice ? formatPrice(displayOldPrice, product.currency, locale) : null}
      buyLabel={isPreorder ? tp.preorderCta : tp.addToCart}
      canBuy={available}
      onBuy={addToCart}
    />
    </>
  )
}
