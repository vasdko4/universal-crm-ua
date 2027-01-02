'use client'

import { createContext, useContext, useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from 'react'
import { usePathname } from 'next/navigation'
import { sendAnalyticsEvent } from '@/lib/shop/track'
import { trackAddToCart } from '@/components/shop/google-ads'
import { saveLastSubmit } from '@/lib/shop/last-submit'
import { BROWSER_KEYS } from '@/lib/shop/browser-keys'
import { cents } from '@/lib/shop/combine-discounts'
import { useI18n } from '@/lib/i18n/client'
import { useIsClient } from '@/lib/hooks/use-client-only'
import type { CartPreorder } from '@/lib/shop/preorder'
import { getFreshCartLines, type FreshCartLine } from '@/app/actions/cart'

export type CartItem = {
  // Unique line key: distinguishes the same product bought in different variants.
  key: string
  id: number
  // Human-readable URL segment for the product-detail link in cart/checkout
  // UI. Optional only for carts saved before this field existed — falls
  // back to the numeric id at render time.
  slug?: string
  name: string
  price: number
  image: string | null
  quantity: number
  maxQuantity: number
  variantId?: number | null
  // Human-readable variant, e.g. "42" or "Blue / 256 ГБ".
  variantLabel?: string | null
  preorder?: CartPreorder
  /** Sold out or taken off sale since it was added. */
  unavailable?: boolean
}

export function cartKey(id: number, variantId?: number | null): string {
  return `${id}::${variantId ?? ''}`
}

type CartContextValue = {
  items: CartItem[]
  count: number
  total: number
  isReady: boolean
  /** Days to make a preorder product that has no term of its own. */
  preorderDays: number | null
  add: (item: Omit<CartItem, 'quantity' | 'key'>, quantity?: number) => void
  remove: (key: string) => void
  setQuantity: (key: string, quantity: number) => void
  clear: () => void
  // Slide-over cart drawer visibility. `add` opens it when openCartAfterAdd is on.
  drawerOpen: boolean
  setDrawerOpen: (open: boolean) => void
  // Express "Купить сейчас" purchase — kept completely separate from the cart.
  buyNowItem: CartItem | null
  startBuyNow: (item: Omit<CartItem, 'quantity' | 'key'>, quantity?: number) => void
  setBuyNowQuantity: (quantity: number) => void
  clearBuyNow: () => void
}

const CartContext = createContext<CartContextValue | null>(null)
const STORAGE_KEY = BROWSER_KEYS.cart
const BUYNOW_KEY = BROWSER_KEYS.buyNow

function clampQty(quantity: number, max: number): number {
  const safeMax = max && max > 0 ? max : 1
  if (!Number.isFinite(quantity)) return 1
  return Math.max(1, Math.min(safeMax, Math.floor(quantity)))
}

/** Applies current names, prices and stock; the same array back when nothing changed. */
export function withFreshPrices(items: CartItem[], fresh: FreshCartLine[]): CartItem[] {
  let changed = false
  const next = items.map((i) => {
    const f = fresh.find((l) => l.id === i.id && l.variantId === (i.variantId ?? null))
    if (!f || !(f.price > 0) || f.maxQuantity <= 0) {
      if (i.unavailable) return i
      changed = true
      return { ...i, unavailable: true }
    }
    const sameTerm = i.preorder?.days === f.preorder?.days && i.preorder?.stock === f.preorder?.stock
    const name = f.name || i.name
    if (!i.unavailable && name === i.name && f.price === i.price && f.maxQuantity === i.maxQuantity && sameTerm) return i
    changed = true
    const quantity = clampQty(i.quantity, f.maxQuantity)
    return { ...i, name, price: f.price, maxQuantity: f.maxQuantity, preorder: f.preorder, quantity, unavailable: undefined }
  })
  return changed ? next : items
}

const listeners = new Set<() => void>()

function emitCart() {
  for (const listener of listeners) listener()
}

function subscribeCart(listener: () => void) {
  listeners.add(listener)
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY || event.key === null) listener()
  }
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', onStorage)
  }
}

function parseCart(raw: string | null): CartItem[] {
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw) as CartItem[]
    if (!Array.isArray(parsed)) return []
    return parsed.map((i) => (i.key ? i : { ...i, key: cartKey(i.id, i.variantId) }))
  } catch {
    return []
  }
}

let cachedRaw: string | null = null
let cachedItems: CartItem[] = []

function getCartSnapshot(): CartItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw === cachedRaw) return cachedItems
    cachedRaw = raw
    cachedItems = parseCart(raw)
    return cachedItems
  } catch {
    return cachedItems
  }
}

// Cached as a module-level constant: useSyncExternalStore compares the server
// snapshot between renders, and a fresh `[]` each call makes React warn
// "The result of getServerSnapshot should be cached to avoid an infinite loop".
const EMPTY_CART: CartItem[] = []

function getServerCartSnapshot(): CartItem[] {
  return EMPTY_CART
}

function persistCart(items: CartItem[]) {
  const raw = JSON.stringify(items)
  try {
    localStorage.setItem(STORAGE_KEY, raw)
  } catch {
    // ignore quota / private-mode failures
  }
  cachedRaw = raw
  cachedItems = items
  emitCart()
}

/**
 * Adds to the stored cart, not to the rendered one: several adds in one click
 * (the bundle button) must not overwrite each other. Returns how many were added.
 */
export function addCartLine(item: Omit<CartItem, 'quantity' | 'key'>, quantity: number): number {
  const key = cartKey(item.id, item.variantId)
  const current = getCartSnapshot()
  const existing = current.find((i) => i.key === key)
  const prevQty = existing?.quantity ?? 0
  const nextQty = clampQty(prevQty + quantity, item.maxQuantity)
  persistCart(
    existing
      ? current.map((i) =>
          i.key === key
            // Refresh the line's price and stock cap from the fresh
            // product data — a re-add must not keep a stale price.
            ? { ...i, price: item.price, maxQuantity: item.maxQuantity, preorder: item.preorder, quantity: nextQty, unavailable: undefined }
            : i,
        )
      : [...current, { ...item, key, quantity: nextQty }],
  )
  return nextQty - prevQty
}

function readBuyNow(): CartItem | null {
  try {
    const raw = sessionStorage.getItem(BUYNOW_KEY)
    return raw ? (JSON.parse(raw) as CartItem) : null
  } catch {
    return null
  }
}

export function CartProvider({
  children,
  gaId,
  openCartAfterAdd = true,
  preorderDays = null,
}: {
  children: ReactNode
  gaId?: string
  /** When false, adding an item does not auto-open the slide-over cart. */
  openCartAfterAdd?: boolean
  preorderDays?: number | null
}) {
  const items = useSyncExternalStore(subscribeCart, getCartSnapshot, getServerCartSnapshot)
  const isReady = useIsClient()
  const { locale } = useI18n()
  const [buyNowItem, setBuyNowItem] = useState<CartItem | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [buyNowHydrated, setBuyNowHydrated] = useState(false)

  if (isReady && !buyNowHydrated) {
    setBuyNowHydrated(true)
    const stored = readBuyNow()
    if (stored) setBuyNowItem(stored)
  }

  // Once per page load, and again when the cart or the checkout is opened.
  const pathname = usePathname()
  const onCartPage = /\/(cart|checkout)$/.test(pathname ?? '')
  useEffect(() => {
    if (!isReady) return
    const buyNow = readBuyNow()
    // First, so that a long cart never pushes it out of the answer.
    const lines = [...(buyNow ? [buyNow] : []), ...getCartSnapshot()]
    if (lines.length === 0) return
    let stale = false
    getFreshCartLines(lines.map((i) => ({ id: i.id, variantId: i.variantId ?? null })), locale)
      .then((fresh) => {
        if (stale || !fresh) return
        // Read again: the cart may have changed while the request was running.
        const current = getCartSnapshot()
        const next = withFreshPrices(current, fresh)
        if (next !== current) persistCart(next)
        setBuyNowItem((prev) => (prev ? withFreshPrices([prev], fresh)[0] : prev))
      })
      .catch(() => {
        // Checkout checks the price on the server anyway.
      })
    return () => {
      stale = true
    }
  }, [isReady, onCartPage, drawerOpen, locale])

  const value = useMemo<CartContextValue>(() => {
    const count = items.reduce((s, i) => s + i.quantity, 0)
    const total = cents(items.reduce((s, i) => s + i.price * i.quantity, 0))
    return {
      items,
      count,
      total,
      isReady,
      preorderDays,
      add: (item, quantity = 1) => {
        const added = addCartLine(item, quantity)
        if (openCartAfterAdd) setDrawerOpen(true)
        // Only fire add_to_cart when the quantity actually grew (already at
        // the stock cap → no change), and report the real added delta.
        if (added > 0) {
          sendAnalyticsEvent({ type: 'add_to_cart', productId: item.id })
          trackAddToCart(gaId, { id: item.id, variantId: item.variantId, name: item.name, price: item.price, quantity: added })
        }
      },
      remove: (key) => persistCart(getCartSnapshot().filter((i) => i.key !== key)),
      setQuantity: (key, quantity) =>
        persistCart(
          getCartSnapshot().map((i) => (i.key === key ? { ...i, quantity: clampQty(quantity, i.maxQuantity) } : i)),
        ),
      clear: () => {
        persistCart([])
        // The order is placed: the same cart later is a new order.
        saveLastSubmit(null)
      },
      drawerOpen,
      setDrawerOpen,
      buyNowItem,
      startBuyNow: (item, quantity = 1) => {
        const key = cartKey(item.id, item.variantId)
        const next = { ...item, key, quantity: clampQty(quantity, item.maxQuantity) }
        setBuyNowItem(next)
        try {
          sessionStorage.setItem(BUYNOW_KEY, JSON.stringify(next))
        } catch {
          // ignore
        }
      },
      setBuyNowQuantity: (quantity) =>
        setBuyNowItem((prev) => {
          if (!prev) return prev
          const next = { ...prev, quantity: clampQty(quantity, prev.maxQuantity) }
          try {
            sessionStorage.setItem(BUYNOW_KEY, JSON.stringify(next))
          } catch {
            // ignore
          }
          return next
        }),
      clearBuyNow: () => {
        setBuyNowItem(null)
        saveLastSubmit(null)
        try {
          sessionStorage.removeItem(BUYNOW_KEY)
        } catch {
          // ignore
        }
      },
    }
  }, [items, buyNowItem, isReady, drawerOpen, gaId, openCartAfterAdd, preorderDays])

  return (
    <CartContext.Provider value={value}>
      <span data-testid="cart-ready" data-ready={isReady ? '1' : '0'} hidden />
      {children}
    </CartContext.Provider>
  )
}

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used within CartProvider')
  return ctx
}

export { formatPrice } from '@/lib/shop/format'
