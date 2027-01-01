/** Grid or list of the catalog, remembered when the owner lets the visitor choose. */
const COOKIE = 'catalog_view'
export const CATALOG_VIEW_EVENT = 'shop:catalog-view'
export type CatalogViewMode = 'grid' | 'list'

export function readCatalogView(): CatalogViewMode | null {
  const value = document.cookie.split('; ').find((c) => c.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1)
  return value === 'grid' || value === 'list' ? value : null
}

export function rememberCatalogView(mode: CatalogViewMode): void {
  document.cookie = `${COOKIE}=${mode}; path=/; max-age=31536000; samesite=lax`
  window.dispatchEvent(new Event(CATALOG_VIEW_EVENT))
}
