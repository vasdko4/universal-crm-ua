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
import { localizedPath, type Locale } from '@/lib/i18n/config'
import type { Dictionary } from '@/lib/i18n/dictionaries'
import type { HeaderLayout } from '@/lib/shop/template-layouts'
import { cn } from '@/lib/utils'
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
      <Button variant="ghost" size="icon" className="hd-fav relative hidden lg:inline-flex" asChild aria-label={dict.favorites.title}>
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
        <Button variant="ghost" size="icon" className="hd-account hidden lg:inline-flex" asChild aria-label={dict.nav.account}>
          <Link href={lp('/account')}>
            <User className="size-5" />
          </Link>
        </Button>
      ) : (
        <AuthDialog googleEnabled={googleAuthEnabled}>
          <Button variant="ghost" size="icon" className="hd-account hidden lg:inline-flex" aria-label={dict.nav.account}>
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
  /** Own menu of the constructor; null = the standard links. */
  ownMenu?: MenuLink[] | null
  /** Phrase of the top row instead of the one about delivery. */
  note?: string
  hideCategoryLinks?: boolean
}

export type MenuLink = { href: string; label: string; accent?: boolean }

/** Standard links of the main menu, or the owner's own. */
export function menuLinks(dict: Dictionary, menuPages: { slug: string; title: string }[], own?: MenuLink[] | null): MenuLink[] {
  return own ?? [
    { href: '/catalog', label: dict.nav.allProducts },
    { href: '/catalog?discount=1', label: dict.nav.promotions, accent: true },
    { href: '/articles', label: dict.nav.articles },
    ...menuPages.map((page) => ({ href: `/${page.slug}`, label: page.title })),
  ]
}

/** The owner may link to another site: that address takes no language prefix. */
export const menuHref = (href: string, locale: Locale) => (href.startsWith('/') ? localizedPath(href, locale) : href)

export function SiteHeader({
  storeName,
  logoUrl,
  faviconUrl,
  categories,
  menuPages = [],
  googleAuthEnabled = false,
  phone = null,
  workingHoursShort = null,
  ownMenu,
  note,
}: SiteHeaderProps) {
  const { dict, locale } = useI18n()
  const lp = (p: string) => localizedPath(p, locale)

  return (
    <header className="hd-main sticky top-0 z-40 border-b border-border/80 bg-card/95 backdrop-blur-xl">
      {/* Desktop utility bar above the main row: real contact facts + locale.
          Mobile header stays search-only (Prom-style) — this bar is lg-only. */}
      <div className="hd-top hidden border-b border-border/60 bg-muted/40 lg:block">
        <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-1.5 text-xs text-muted-foreground lg:px-8">
          {phone?.trim() ? (
            <a
              href={`tel:${phone.replace(/\s/g, '')}`}
              className="hd-phone flex items-center gap-1.5 font-medium text-foreground transition-colors hover:text-primary"
            >
              <Phone className="size-3.5" aria-hidden="true" />
              {phone}
            </a>
          ) : null}
          {workingHoursShort?.trim() ? (
            <span className="hd-hours flex min-w-0 items-center gap-1.5 truncate">
              <Clock className="size-3.5 shrink-0" aria-hidden="true" />
              {workingHoursShort}
            </span>
          ) : null}
          <span className="hd-note flex items-center gap-1.5">
            <Truck className="size-3.5" aria-hidden="true" />
            {note || (UTILITY_DELIVERY[locale] ?? UTILITY_DELIVERY.uk)}
          </span>
          <span className="hd-lang ml-auto flex items-center">
            <LocaleSwitcher />
          </span>
        </div>
      </div>
      <div className="mx-auto max-w-7xl px-4 lg:px-8">
      <div className="hd-row hidden items-center gap-3 py-2 lg:flex lg:gap-4 lg:py-3">
        {/* Logo */}
        <Link href={lp('/')} className="hd-logo flex min-w-0 shrink-0 items-center gap-2">
          {logoUrl ? (
            <Image src={logoUrl || "/placeholder.svg"} alt={storeName} unoptimized={isProxiedMedia(logoUrl)} width={140} height={36} className="h-8 w-auto object-contain lg:h-9" />
          ) : (
            <span className="truncate text-base font-semibold tracking-[-0.03em] text-foreground lg:text-xl">{storeName}</span>
          )}
        </Link>

        {/* Catalog mega-menu (desktop) */}
        <div className="hd-catalog hidden lg:block">
          <CategoryMegaMenu categories={categories} />
        </div>

        <div className="hd-search hidden min-w-0 flex-1 lg:block">
          <SearchBox />
        </div>

        {/* Actions (locale lives in the utility bar above) */}
        <div className="hd-actions ml-auto flex shrink-0 items-center gap-0.5 lg:gap-1">
          <HeaderActions googleAuthEnabled={googleAuthEnabled} />
        </div>
      </div>

      {/* Mobile: no store name on top — the brand mark lives inside the
          search field (Prom-style), the bar below covers navigation. */}
      <div className="py-2 lg:hidden">
        {/* Off by default; switched on in the constructor: Оформлення → Телефон. */}
        <Link href={lp('/')} className="hd-brand mb-2 hidden items-center justify-center">
          {logoUrl ? (
            <Image src={logoUrl} alt={storeName} unoptimized={isProxiedMedia(logoUrl)} width={140} height={36} className="h-8 w-auto object-contain" />
          ) : (
            <span className="truncate text-lg font-semibold tracking-[-0.03em] text-foreground">{storeName}</span>
          )}
        </Link>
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
          {menuLinks(dict, menuPages, ownMenu).map((item) => (
            <Link
              key={item.href + item.label}
              href={menuHref(item.href, locale)}
              className={cn('border-b-2 border-transparent px-3 py-2.5 text-sm font-medium hover:border-primary', item.accent ? 'text-primary' : 'text-foreground hover:text-primary')}
            >
              {item.label}
            </Link>
          ))}
        </div>
      </nav>

    </header>
  )
}
