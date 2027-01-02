'use client'

import type { CartItem } from '@/lib/shop/cart-context'
import { cartLineNote } from '@/lib/shop/preorder'
import Link from 'next/link'
import Image from 'next/image'
import { Minus, Plus, Trash2, ShoppingBag, ArrowRight, Package, RotateCcw, ShieldCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useCart, formatPrice } from '@/lib/shop/cart-context'
import { isProxiedMedia } from '@/lib/shop/own-image-url'
import { useI18n } from '@/lib/i18n/client'
import { localizedPath } from '@/lib/i18n/config'

export function CartView({
  minOrder,
  ownDeliveryPrice = false,
}: { minOrder?: { enabled: boolean; amount: number }; ownDeliveryPrice?: boolean } = {}) {
  const { items, setQuantity, remove, total, count, isReady, preorderDays } = useCart()
  const { locale, dict } = useI18n()
  const note = (item: CartItem) => cartLineNote(item, preorderDays, locale)
  const t = dict.cart
  const tc = dict.checkout
  const lp = (p: string) => localizedPath(p, locale)
  const minOrderShortfall =
    minOrder?.enabled && minOrder.amount > 0 ? Math.max(0, minOrder.amount - total) : 0
  const belowMinOrder = minOrderShortfall > 0
  const hasUnavailable = items.some((i) => i.unavailable)

  // The cart is read from the browser: until then it is unknown, not empty.
  if (!isReady) {
    return (
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]" role="status" aria-label={dict.common.loading}>
        <div className="h-28 animate-pulse rounded-2xl bg-muted" />
        <div className="h-48 animate-pulse rounded-2xl bg-muted" />
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-card px-6 py-10 text-center lg:py-20">
        <div className="mb-4 flex size-16 items-center justify-center rounded-full bg-muted">
          <ShoppingBag className="size-8 text-muted-foreground" />
        </div>
        <h2 className="text-lg font-semibold text-foreground">{t.empty}</h2>
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">{t.emptyDesc}</p>
        <Button asChild className="mt-6">
          <Link href={lp('/catalog')}>{t.goToCatalog}</Link>
        </Button>
      </div>
    )
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <ul className="flex flex-col gap-3">
        {items.map((item) => (
          <li
            key={item.key}
            className="flex gap-3 rounded-2xl border border-border bg-card p-2.5 md:gap-4 md:p-4"
          >
            <Link
              href={lp(`/product/${item.slug || item.id}`)}
              className="relative size-16 shrink-0 overflow-hidden rounded-xl bg-muted md:size-24"
            >
              {item.image ? (
                <Image
                  src={item.image || "/placeholder.svg"}
                  alt={item.name}
                  fill
                  sizes="96px"
                  unoptimized={isProxiedMedia(item.image)}
                  className="object-cover"
                />
              ) : (
                <div className="flex h-full items-center justify-center">
                  <ShoppingBag className="size-6 text-muted-foreground" />
                </div>
              )}
            </Link>

            <div className="flex min-w-0 flex-1 flex-col">
              <Link
                href={lp(`/product/${item.slug || item.id}`)}
                className="line-clamp-2 text-sm font-medium text-foreground hover:text-primary"
              >
                {item.name}
              </Link>
              {item.unavailable ? (
                <p className="mt-1 text-xs font-medium text-destructive">{t.unavailable}</p>
              ) : item.variantLabel ? (
                <p className="mt-1 text-xs text-muted-foreground">{item.variantLabel}</p>
              ) : note(item) ? null : (
                <p className="mt-1 text-xs text-muted-foreground">{t.inStock}</p>
              )}
              {!item.unavailable && note(item) && <p className="mt-1 text-xs font-medium text-primary">{note(item)}</p>}

              <div className="mt-auto flex items-center justify-between pt-2">
                <div className="flex items-center rounded-lg border border-border">
                  <button
                    type="button"
                    onClick={() => setQuantity(item.key, item.quantity - 1)}
                    className="flex size-8 items-center justify-center text-muted-foreground transition-colors hover:text-foreground"
                    aria-label={t.decrease}
                  >
                    <Minus className="size-3.5" />
                  </button>
                  <span className="w-9 text-center text-sm font-medium text-foreground">
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity(item.key, item.quantity + 1)}
                    className="flex size-8 items-center justify-center text-muted-foreground transition-colors hover:text-foreground"
                    aria-label={t.increase}
                  >
                    <Plus className="size-3.5" />
                  </button>
                </div>

                <div className="flex items-center gap-3">
                  <span className="whitespace-nowrap text-sm font-semibold text-foreground">
                    {formatPrice(item.price * item.quantity, 'UAH', locale)}
                  </span>
                  <button
                    type="button"
                    onClick={() => remove(item.key)}
                    className="text-muted-foreground transition-colors hover:text-destructive"
                    aria-label={t.remove}
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
              </div>
            </div>
          </li>
        ))}
      </ul>

      <aside className="lg:sticky lg:top-[calc(var(--header-h,155px)+16px)] lg:self-start">
        <div className="rounded-2xl border border-border bg-card p-5">
          <h2 className="text-base font-semibold text-foreground">{t.total}</h2>
          <div className="mt-4 flex justify-between text-sm text-muted-foreground">
            <span>{t.itemsCount} ({count})</span>
            <span className="text-foreground">{formatPrice(total, 'UAH', locale)}</span>
          </div>
          <div className="mt-2 flex justify-between text-sm text-muted-foreground">
            <span>{t.delivery}</span>
            <span>{ownDeliveryPrice ? t.deliveryAtCheckout : t.deliveryByCarrier}</span>
          </div>
          <div className="mt-4 flex justify-between border-t border-border pt-4">
            <span className="font-semibold text-foreground">{t.toPay}</span>
            <span className="text-lg font-bold text-foreground">{formatPrice(total, 'UAH', locale)}</span>
          </div>
          {belowMinOrder && (
            <p className="mt-4 rounded-lg bg-amber-500/10 px-3 py-2 text-sm text-amber-700 dark:text-amber-400">
              {t.minOrderPrefix} {formatPrice(minOrder!.amount, 'UAH', locale)}. {t.minOrderAddMore}{' '}
              {formatPrice(minOrderShortfall, 'UAH', locale)}.
            </p>
          )}
          {hasUnavailable && <p className="mt-4 text-sm text-destructive">{t.removeUnavailable}</p>}
          {belowMinOrder || hasUnavailable ? (
            <Button size="lg" className="mt-5 w-full gap-2" disabled>
              {t.checkout}
              <ArrowRight className="size-4" />
            </Button>
          ) : (
            <Button asChild size="lg" className="mt-5 w-full gap-2">
              <Link href={lp('/checkout')}>
                {t.checkout}
                <ArrowRight className="size-4" />
              </Link>
            </Button>
          )}
          <Button asChild variant="ghost" className="mt-2 w-full">
            <Link href={lp('/catalog')}>{t.continueShopping}</Link>
          </Button>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2 rounded-2xl border border-border bg-card p-4">
          <div className="flex flex-col items-center gap-1.5 text-center">
            <Package className="size-5 text-primary" />
            <span className="text-[11px] leading-tight text-muted-foreground">{tc.trustFreeShipping}</span>
          </div>
          <div className="flex flex-col items-center gap-1.5 text-center">
            <RotateCcw className="size-5 text-primary" />
            <span className="text-[11px] leading-tight text-muted-foreground">{tc.trustReturn}</span>
          </div>
          <div className="flex flex-col items-center gap-1.5 text-center">
            <ShieldCheck className="size-5 text-primary" />
            <span className="text-[11px] leading-tight text-muted-foreground">{tc.trustSecurePayment}</span>
          </div>
        </div>
      </aside>
    </div>
  )
}
