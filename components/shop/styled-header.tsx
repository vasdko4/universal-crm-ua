'use client'

import Link from 'next/link'
import Image from 'next/image'
import { isProxiedMedia } from '@/lib/shop/own-image-url'
import { Clock, Phone, Truck } from 'lucide-react'
import { SearchBox } from '@/components/shop/search-box'
import { CategoryMegaMenu } from '@/components/shop/category-mega-menu'
import { LocaleSwitcher } from '@/components/shop/locale-switcher'
import { HeaderActions, menuHref, menuLinks, UTILITY_DELIVERY, type SiteHeaderProps } from '@/components/shop/site-header'
import { useI18n } from '@/lib/i18n/client'
import { localizedPath } from '@/lib/i18n/config'
import { cn } from '@/lib/utils'

/** One line of links: those that do not fit drop out whole instead of being cut. */
const ROW = 'mx-auto flex h-11 max-w-7xl flex-wrap content-start gap-x-6 overflow-hidden px-8 *:leading-[2.75rem]'

/** Storefront header of every template except classic (see SiteHeader);
 *  the arrangements are described in lib/shop/template-layouts.ts. */
export function StyledHeader({
  layout = 'stack',
  storeName,
  logoUrl,
  categories,
  menuPages = [],
  googleAuthEnabled = false,
  phone = null,
  workingHoursShort = null,
  ownMenu,
  note,
  hideCategoryLinks = false,
}: SiteHeaderProps) {
  const { dict, locale } = useI18n()
  const lp = (p: string) => localizedPath(p, locale)
  const tel = phone?.trim() ? `tel:${phone.replace(/\s/g, '')}` : null

  const logo = (
    <Link href={lp('/')} className="tpl-logo hd-logo flex min-w-0 items-center">
      {logoUrl ? (
        <Image src={logoUrl} alt={storeName} unoptimized={isProxiedMedia(logoUrl)} width={180} height={44} className="h-9 w-auto object-contain lg:h-11" />
      ) : (
        <span className="line-clamp-2 leading-tight lg:line-clamp-1">{storeName}</span>
      )}
    </Link>
  )

  const menu = menuLinks(dict, menuPages, ownMenu)
  const categoryLinks = (hideCategoryLinks ? [] : categories)
    .filter((c) => !c.parentId && c.slug)
    .slice(0, 9)
    .map((c) => ({ href: `/category/${c.slug}`, label: c.name, accent: false }))
  const links = (items: { href: string; label: string; accent?: boolean }[]) =>
    items.map((item) => (
      <Link key={item.href + item.label} href={menuHref(item.href, locale)} className="tpl-nav-link" data-accent={item.accent || undefined}>
        {item.label}
      </Link>
    ))

  const catalog = (
    <div className="hd-catalog flex shrink-0">
      <CategoryMegaMenu categories={categories} />
    </div>
  )
  const actions = (
    <div className="hd-actions flex shrink-0 items-center gap-1">
      <HeaderActions googleAuthEnabled={googleAuthEnabled} />
    </div>
  )

  return (
    <>
      {/* Contacts and language scroll away; only the main rows stay on top. */}
      <div className="tpl-utility hd-top hidden lg:block">
        <div className="mx-auto flex max-w-7xl items-center gap-5 px-8 py-1.5 text-xs">
          {tel && (
            <a href={tel} className="hd-phone flex items-center gap-1.5 font-semibold hover:underline">
              <Phone className="size-3.5" aria-hidden="true" />
              {phone}
            </a>
          )}
          {workingHoursShort?.trim() && (
            <span className="hd-hours flex min-w-0 items-center gap-1.5 truncate">
              <Clock className="size-3.5 shrink-0" aria-hidden="true" />
              {workingHoursShort}
            </span>
          )}
          <span className="hd-note flex items-center gap-1.5">
            <Truck className="size-3.5" aria-hidden="true" />
            {note || (UTILITY_DELIVERY[locale] ?? UTILITY_DELIVERY.uk)}
          </span>
          <span className="hd-lang ml-auto flex items-center">
            <LocaleSwitcher />
          </span>
        </div>
      </div>

      {/* Mobile brand row: scrolls away, the search below stays. */}
      <div className="tpl-header-mobile flex items-center justify-between gap-3 px-4 pt-3 lg:hidden">
        {logo}
        <div className="flex shrink-0 items-center gap-2">
          {tel && (
            <a href={tel} aria-label={phone ?? undefined} className="hd-phone flex size-9 items-center justify-center rounded-full border border-current/25">
              <Phone className="size-4" aria-hidden="true" />
            </a>
          )}
          <span className="hd-lang flex">
            <LocaleSwitcher />
          </span>
        </div>
      </div>

      <header className="tpl-header hd-main sticky top-0 z-40">
        <div className="px-3 py-2 sm:px-4 lg:hidden">
          <SearchBox />
        </div>

        {layout === 'center' && (
          <div className="hidden lg:block">
            <div className="mx-auto grid max-w-7xl grid-cols-[1fr_auto_1fr] items-center gap-8 px-8 py-3">
              <div className="flex min-w-0 items-center gap-3">
                {catalog}
                <div className="min-w-0 max-w-64 flex-1">
                  <SearchBox />
                </div>
              </div>
              {logo}
              <div className="flex justify-end">{actions}</div>
            </div>
            <nav className="tpl-nav-row">
              <div className={cn(ROW, 'justify-center')}>{links([...menu, ...categoryLinks.slice(0, 5)])}</div>
            </nav>
          </div>
        )}

        {layout === 'split' && (
          <div className="mx-auto hidden max-w-7xl grid-cols-[1fr_auto_1fr] items-center gap-8 px-8 py-3 lg:grid">
            <div className="flex min-w-0 items-center gap-5">
              {catalog}
              <nav className={cn(ROW, 'mx-0 min-w-0 flex-1 gap-x-5 px-0')}>{links(menu)}</nav>
            </div>
            {logo}
            <div className="flex min-w-0 items-center justify-end gap-3">
              <div className="min-w-0 max-w-60 flex-1">
                <SearchBox />
              </div>
              {actions}
            </div>
          </div>
        )}

        {(layout === 'inline' || layout === 'float') && (
          <div className="tpl-header-row hd-row mx-auto hidden max-w-7xl items-center gap-5 px-8 py-3 lg:flex">
            {logo}
            {catalog}
            <nav className={cn(ROW, 'mx-0 min-w-0 gap-x-5 px-0')}>{links(menu)}</nav>
            <div className="hd-search ml-auto min-w-44 max-w-sm flex-1">
              <SearchBox />
            </div>
            {actions}
          </div>
        )}

        {layout === 'stack' && (
          <div className="hidden lg:block">
            <div className="hd-row mx-auto flex max-w-7xl items-center gap-5 px-8 py-3">
              {logo}
              {catalog}
              <div className="hd-search min-w-0 flex-1">
                <SearchBox />
              </div>
              {actions}
            </div>
            <nav className="tpl-nav-row">
              <div className={ROW}>{links([...menu, ...categoryLinks])}</div>
            </nav>
          </div>
        )}

        {layout === 'band' && (
          <div className="hidden lg:block">
            <div className="hd-row mx-auto flex max-w-7xl items-center gap-8 px-8 py-3">
              {logo}
              <div className="hd-search min-w-0 flex-1">
                <SearchBox />
              </div>
              {actions}
            </div>
            <div className="tpl-nav-band">
              <div className="mx-auto flex max-w-7xl items-center gap-6 px-8">
                {catalog}
                <nav className={cn(ROW, 'mx-0 flex-1 px-0')}>{links([...menu, ...categoryLinks])}</nav>
              </div>
            </div>
          </div>
        )}
      </header>
    </>
  )
}
