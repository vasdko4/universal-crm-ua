/** Grid or list of the catalog, remembered when the owner lets the visitor choose. */
export const CATALOG_VIEW_COOKIE = 'catalog_view'
export type CatalogViewMode = 'grid' | 'list'

export function rememberCatalogView(mode: CatalogViewMode): void {
  document.cookie = `${CATALOG_VIEW_COOKIE}=${mode}; path=/; max-age=31536000; samesite=lax`
}
