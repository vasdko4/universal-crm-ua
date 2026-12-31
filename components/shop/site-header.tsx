'use client'

import Link from 'next/link'
import Image from 'next/image'
import { isProxiedMedia } from '@/lib/shop/own-image-url'
import { ShoppingCart, User, Heart, Phone, Clock, Truck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { CartDrawer } from '@/components/shop/cart-drawer'
import { SearchBox } from '@/components/shop/search-box'
import { CategoryMegaMenu } from '@/components/shop/category-mega-menu'
import { LocaleSwitcher } from '@/components/shop/locale-switcher'
import { AuthDialog } from '@/components/shop/auth/auth-dialog'
import { useSession } from '@/lib/auth-client'
import { useCart } from '@/lib/shop/cart-context'
import { useFavorites } from '@/lib/shop/favorites-context'
import { useI18n } from '@/lib/i18n/client'
import { localizedPath } from '@/lib/i18n/config'
import type { HeaderLayout } from '@/lib/shop/template-layouts'
import { useIsClient } from '@/lib/hooks/use-client-only'

export type HeaderCategory = {
  id: number
  name: string
  slug: string
  parentId: number | null
  image?: string | null
}

// "Доставка по Україні" — static service fact, both locales (HOME_CONTENT pattern).
export const UTILITY_DELIVERY: Record<string, string> = {
  uk: 'Доставка по Україні',
  ru: 'Доставка по Украине',
}

/** Favorites, account and cart buttons of the desktop header. */
export function HeaderActions({ googleAuthEnabled }: { googleAuthEnabled: boolean }) {
  const { count } = useCart()
  const { count: favCount } = useFavorites()
  const { dict, locale } = useI18n()
  const lp = (p: string) => localizedPath(p, locale)
  const { data: session, isPending } = useSession()
  const isLoggedIn = Boolean(session?.user)
  // The session state differs between SSR and the first client render, which
  // would cause a hydration mismatch (server renders a link, client renders
  // the dialog trigger). Render the link until mounted, then switch.
  const mounted = useIsClient()
  // Logged-in shoppers keep their favorites inside the account area so the
  // heart never navigates them out of the cabinet; guests use /favorites.
  const favoritesHref = mounted && isLoggedIn ? '/account/favorites' : '/favorites'

  return (
    <>
      <Button variant="ghost" size="icon" className="relative hidden lg:inline-flex" asChild aria-label={dict.favorites.title}>
        <Link href={lp(favoritesHref)}>
          <Heart className="size-5" />
          {favCount > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex size-5 items-center justify-center rounded-full bg-primary text-[11px] font-semibold text-primary-foreground">
              {favCount}
            </span>
          )}
        </Link>
      </Button>
      {!mounted || isLoggedIn || isPending ? (
        <Button variant="ghost" size="icon" className="hidden lg:inline-flex" asChild aria-label={dict.nav.account}>
          <Link href={lp('/account')}>
            <User className="size-5" />
          </Link>
        </Button>
      ) : (
        <AuthDialog googleEnabled={googleAuthEnabled}>
          <Button variant="ghost" size="icon" className="hidden lg:inline-flex" aria-label={dict.nav.account}>
            <User className="size-5" />
          </Button>
        </AuthDialog>
      )}
      <CartDrawer>
        <Button variant="ghost" size="icon" className="relative hidden lg:inline-flex" aria-label={dict.nav.cart}>
          <ShoppingCart className="size-5" />
          {count > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex size-5 items-center justify-center rounded-full bg-primary text-[11px] font-semibold text-primary-foreground">
              {count}
            </span>
          )}
        </Button>
      </CartDrawer>
    </>
  )
}

export type SiteHeaderProps = {
  /** Arrangement of the template; only StyledHeader reads it. */
  layout?: HeaderLayout
  storeName: string
  logoUrl: string | null
  faviconUrl: string | null
  categories: HeaderCategory[]
  /** Info pages with "Show in menu" on. */
  menuPages?: { slug: string; title: string }[]
  googleAuthEnabled?: boolean
  /** First contact phone from settings (layout passes it); null hides the row. */
  phone?: string | null
  /** Working hours preformatted on the server (e.g. "Пн–Пт 9:00–18:00");
      null hides the row. The header is a client component and cannot format
      the raw settings itself. */
  workingHoursShort?: string | null
}

export function SiteHeader({
  storeName,
  logoUrl,
  faviconUrl,
  categories,
  menuPages = [],
  googleAuthEnabled = false,
  phone = null,
  workingHoursShort = null,
}: SiteHeaderProps) {
  const { dict, locale } = useI18n()
  const lp = (p: string) => localizedPath(p, locale)

  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-card/95 backdrop-blur-xl">
      {/* Desktop utility bar above the main row: real contact facts + locale.
          Mobile header stays search-only (Prom-style) — this bar is lg-only. */}
      <div className="hidden border-b border-border/60 bg-muted/40 lg:block">
        <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-1.5 text-xs text-muted-foreground lg:px-8">
          {phone?.trim() ? (
            <a
              href={`tel:${phone.replace(/\s/g, '')}`}
              className="flex items-center gap-1.5 font-medium text-foreground transition-colors hover:text-primary"
            >
              <Phone className="size-3.5" aria-hidden="true" />
              {phone}
            </a>
          ) : null}
          {workingHoursShort?.trim() ? (
            <span className="flex min-w-0 items-center gap-1.5 truncate">
              <Clock className="size-3.5 shrink-0" aria-hidden="true" />
              {workingHoursShort}
            </span>
          ) : null}
          <span className="flex items-center gap-1.5">
            <Truck className="size-3.5" aria-hidden="true" />
            {UTILITY_DELIVERY[locale] ?? UTILITY_DELIVERY.uk}
          </span>
          <span className="ml-auto flex items-center">
            <LocaleSwitcher />
          </span>
        </div>
      </div>
      <div className="mx-auto max-w-7xl px-4 lg:px-8">
      <div className="hidden items-center gap-3 py-2 lg:flex lg:gap-4 lg:py-3">
        {/* Logo */}
        <Link href={lp('/')} className="flex min-w-0 shrink-0 items-center gap-2">
          {logoUrl ? (
            <Image src={logoUrl || "/placeholder.svg"} alt={storeName} unoptimized={isProxiedMedia(logoUrl)} width={140} height={36} className="h-8 w-auto object-contain lg:h-9" />
          ) : (
            <span className="truncate text-base font-semibold tracking-[-0.03em] text-foreground lg:text-xl">{storeName}</span>
          )}
        </Link>

        {/* Catalog mega-menu (desktop) */}
        <div className="hidden lg:block">
          <CategoryMegaMenu categories={categories} />
        </div>

        <div className="hidden min-w-0 flex-1 lg:block">
          <SearchBox />
        </div>

        {/* Actions (locale lives in the utility bar above) */}
        <div className="ml-auto flex shrink-0 items-center gap-0.5 lg:gap-1">
          <HeaderActions googleAuthEnabled={googleAuthEnabled} />
        </div>
      </div>

      {/* Mobile: no store name on top — the brand mark lives inside the
          search field (Prom-style), the bar below covers navigation. */}
      <div className="py-2 lg:hidden">
        <SearchBox
          leadingIcon={faviconUrl ?? logoUrl}
          leadingIconHref={lp('/')}
          leadingIconAlt={storeName}
        />
      </div>
      </div>

      {/* Desktop primary nav */}
      <nav className="hidden border-t border-border lg:block">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-1 px-4 lg:px-8">
          <Link
            href={lp('/catalog')}
            className="border-b-2 border-transparent px-3 py-2.5 text-sm font-medium text-foreground hover:border-primary hover:text-primary"
          >
            {dict.nav.allProducts}
          </Link>
          <Link
            href={lp('/catalog?discount=1')}
            className="border-b-2 border-transparent px-3 py-2.5 text-sm font-medium text-primary hover:border-primary"
          >
            {dict.nav.promotions}
          </Link>
          <Link
            href={lp('/articles')}
            className="border-b-2 border-transparent px-3 py-2.5 text-sm font-medium text-foreground hover:border-primary hover:text-primary"
          >
            {dict.nav.articles}
          </Link>
          {menuPages.map((page) => (
            <Link
              key={page.slug}
              href={lp(`/${page.slug}`)}
              className="border-b-2 border-transparent px-3 py-2.5 text-sm font-medium text-foreground hover:border-primary hover:text-primary"
            >
              {page.title}
            </Link>
          ))}
        </div>
      </nav>

    </header>
  )
}
