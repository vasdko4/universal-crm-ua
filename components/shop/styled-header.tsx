'use client'

import Link from 'next/link'
import Image from 'next/image'
import { isProxiedMedia } from '@/lib/shop/own-image-url'
import { Clock, Phone, Truck } from 'lucide-react'
import { SearchBox } from '@/components/shop/search-box'
import { CategoryMegaMenu } from '@/components/shop/category-mega-menu'
import { LocaleSwitcher } from '@/components/shop/locale-switcher'
import { HeaderActions, UTILITY_DELIVERY, type SiteHeaderProps } from '@/components/shop/site-header'
import { useI18n } from '@/lib/i18n/client'
import { localizedPath } from '@/lib/i18n/config'
import type { TemplateStyle } from '@/lib/shop/templates'

/**
 * Header arrangement per art direction:
 *  - center: logo in the middle, search on the left, menu row below
 *  - inline: logo, menu, search and icons in one row
 *  - stack: catalog button and a wide search, category row below
 */
const ARRANGEMENT: Partial<Record<TemplateStyle, 'center' | 'inline' | 'stack'>> = {
  editorial: 'center',
  natural: 'center',
  soft: 'inline',
  bold: 'inline',
  minimal: 'inline',
}

/** Storefront header of every template except classic (see SiteHeader). */
export function StyledHeader({
  style = 'market',
  storeName,
  logoUrl,
  categories,
  googleAuthEnabled = false,
  phone = null,
  workingHoursShort = null,
}: SiteHeaderProps) {
  const { dict, locale } = useI18n()
  const lp = (p: string) => localizedPath(p, locale)
  const arrangement = ARRANGEMENT[style] ?? 'stack'
  const tel = phone?.trim() ? `tel:${phone.replace(/\s/g, '')}` : null

  const logo = (
    <Link href={lp('/')} className="tpl-logo flex min-w-0 items-center">
      {logoUrl ? (
        <Image src={logoUrl} alt={storeName} unoptimized={isProxiedMedia(logoUrl)} width={180} height={44} className="h-9 w-auto object-contain lg:h-11" />
      ) : (
        <span className="truncate">{storeName}</span>
      )}
    </Link>
  )

  const menu = [
    { href: '/catalog', label: dict.nav.allProducts },
    { href: '/catalog?discount=1', label: dict.nav.promotions, accent: true },
    { href: '/articles', label: dict.nav.articles },
  ]
  const categoryLinks = categories
    .filter((c) => !c.parentId && c.slug)
    .slice(0, 6)
    .map((c) => ({ href: `/category/${c.slug}`, label: c.name, accent: false }))
  const links = (items: { href: string; label: string; accent?: boolean }[]) =>
    items.map((item) => (
      <Link key={item.href} href={lp(item.href)} className="tpl-nav-link" data-accent={item.accent || undefined}>
        {item.label}
      </Link>
    ))

  const actions = (
    <div className="flex shrink-0 items-center gap-1">
      <HeaderActions googleAuthEnabled={googleAuthEnabled} />
    </div>
  )

  return (
    <>
      {/* Contacts and language scroll away; only the main rows stay on top. */}
      <div className="tpl-utility hidden lg:block">
        <div className="mx-auto flex max-w-7xl items-center gap-5 px-8 py-1.5 text-xs">
          {tel && (
            <a href={tel} className="flex items-center gap-1.5 font-semibold hover:underline">
              <Phone className="size-3.5" aria-hidden="true" />
              {phone}
            </a>
          )}
          {workingHoursShort?.trim() && (
            <span className="flex min-w-0 items-center gap-1.5 truncate">
              <Clock className="size-3.5 shrink-0" aria-hidden="true" />
              {workingHoursShort}
            </span>
          )}
          <span className="flex items-center gap-1.5">
            <Truck className="size-3.5" aria-hidden="true" />
            {UTILITY_DELIVERY[locale] ?? UTILITY_DELIVERY.uk}
          </span>
          <span className="ml-auto flex items-center">
            <LocaleSwitcher />
          </span>
        </div>
      </div>

      {/* Mobile brand row: scrolls away, the search below stays. */}
      <div className="tpl-header-mobile flex items-center justify-between gap-3 px-4 pt-3 lg:hidden">
        {logo}
        <div className="flex shrink-0 items-center gap-2">
          {tel && (
            <a href={tel} aria-label={phone ?? undefined} className="flex size-9 items-center justify-center rounded-full border border-current/25">
              <Phone className="size-4" aria-hidden="true" />
            </a>
          )}
          <LocaleSwitcher />
        </div>
      </div>

      <header className="tpl-header sticky top-0 z-40">
        <div className="px-3 py-2 sm:px-4 lg:hidden">
          <SearchBox />
        </div>

        {arrangement === 'center' && (
          <div className="mx-auto hidden max-w-7xl px-8 lg:block">
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-6 py-4">
              <div className="max-w-xs">
                <SearchBox />
              </div>
              {logo}
              <div className="flex justify-end">{actions}</div>
            </div>
            <nav className="flex items-center justify-center gap-7 pb-3">
              <CategoryMegaMenu categories={categories} />
              {links([...menu, ...categoryLinks.slice(0, 3)])}
            </nav>
          </div>
        )}

        {arrangement === 'inline' && (
          <div className="mx-auto hidden max-w-7xl items-center gap-5 px-8 py-3 lg:flex">
            {logo}
            <CategoryMegaMenu categories={categories} />
            <nav className="flex shrink-0 items-center gap-5">{links(menu)}</nav>
            <div className="ml-auto min-w-0 max-w-sm flex-1">
              <SearchBox />
            </div>
            {actions}
          </div>
        )}

        {arrangement === 'stack' && (
          <div className="hidden lg:block">
            <div className="mx-auto flex max-w-7xl items-center gap-5 px-8 py-3">
              {logo}
              <CategoryMegaMenu categories={categories} />
              <div className="min-w-0 flex-1">
                <SearchBox />
              </div>
              {actions}
            </div>
            <nav className="tpl-nav-row">
              <div className="mx-auto flex max-w-7xl items-center gap-6 overflow-hidden px-8 py-2.5">
                {links([...menu, ...categoryLinks])}
              </div>
            </nav>
          </div>
        )}
      </header>
    </>
  )
}
