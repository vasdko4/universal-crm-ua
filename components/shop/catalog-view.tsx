import { cookies } from 'next/headers'
import { Photo, MaybeLink } from '@/components/shop/blocks/parts'
import { CatalogToolbar } from '@/components/shop/catalog-toolbar'
import { InfiniteProducts } from '@/components/shop/infinite-products'
import { getDesign } from '@/lib/design/current'
import { reader } from '@/lib/design/fields'
import { CATALOG_BANNER } from '@/lib/design/shop-fields'
import { getServerDictionary } from '@/lib/i18n/server'
import type { CatalogFacet } from '@/lib/shop/catalog-search'
import { CATALOG_VIEW_COOKIE, type CatalogViewMode } from '@/lib/shop/catalog-view'
import type { CatalogParams, ShopProduct } from '@/lib/shop/queries'
import { cn } from '@/lib/utils'

/** Filters and goods of the catalog and of a category, laid out as chosen in the constructor. */
export async function CatalogView({ categoryIds = [], total, priceBounds, facets, items, params, gridClassName, listKey }: {
  /** The category and its parent, for a banner of chosen categories. */
  categoryIds?: number[]
  total: number
  priceBounds?: { min: number; max: number }
  facets: CatalogFacet[]
  items: ShopProduct[]
  params: CatalogParams
  gridClassName: string
  /** Changes with the filters: the list then starts from a clean first page. */
  listKey: string
}) {
  const [{ shop, preview }, { locale, dict }, cookie] = await Promise.all([getDesign(), getServerDictionary(), cookies()])
  const v = reader(shop, locale)
  const side = v.str('ctFilters') === 'side'
  const chosen = v.on('ctSwitch') ? cookie.get(CATALOG_VIEW_COOKIE)?.value : undefined
  const mode: CatalogViewMode = (chosen === 'grid' || chosen === 'list' ? chosen : v.str('ctView')) === 'list' ? 'list' : 'grid'

  const image = v.str('ctBanner')
  const only = v.ids('ctBannerCats')
  const wide = v.str('ctBannerSize') === 'row' || mode === 'list'
  const banner = image && (only.length === 0 || categoryIds.some((id) => only.includes(id))) && (
    <MaybeLink href={v.str('ctBannerLink')} locale={locale} className={cn('ct-banner group', wide && 'ct-banner-row')} label={v.text('ctBannerTitle') || undefined}>
      <Photo src={image} sizes={wide ? '(max-width: 1280px) 100vw, 1280px' : '(max-width: 640px) 50vw, 25vw'} />
      {(v.text('ctBannerTitle') || v.text('ctBannerText')) && (
        <span className="ct-banner-text">
          <span className="block text-lg font-bold leading-tight sm:text-2xl">{v.text('ctBannerTitle')}</span>
          {v.text('ctBannerText') && <span className="mt-1 block text-sm opacity-90">{v.text('ctBannerText')}</span>}
        </span>
      )}
    </MaybeLink>
  )

  return (
    <div className={side ? 'ct-side' : 'space-y-6'}>
      <CatalogToolbar total={total} priceBounds={priceBounds} facets={facets} side={side} mode={v.on('ctSwitch') ? mode : undefined} />
      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border py-20 text-center">
          <p className="text-muted-foreground">{dict.catalog.nothingFound}</p>
        </div>
      ) : (
        <InfiniteProducts
          key={`${listKey}|${mode}`}
          gridClassName={cn(gridClassName, mode === 'list' && 'ct-list', banner && '[grid-auto-flow:dense]')}
          initialItems={items} total={total} params={params}
          between={banner ? {
            node: banner, after: v.num('ctBannerAfter'), again: v.on('ctBannerAgain'),
            wide, stat: preview ? undefined : CATALOG_BANNER,
          } : undefined}
        />
      )}
    </div>
  )
}
