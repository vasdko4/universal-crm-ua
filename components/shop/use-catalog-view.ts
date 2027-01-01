'use client'

import { useSyncExternalStore } from 'react'
import { CATALOG_VIEW_EVENT, readCatalogView, type CatalogViewMode } from '@/lib/shop/catalog-view'

function subscribe(change: () => void) {
  window.addEventListener(CATALOG_VIEW_EVENT, change)
  return () => window.removeEventListener(CATALOG_VIEW_EVENT, change)
}

/**
 * The visitor's own choice when the owner allows one. The page itself comes
 * with the view of the shop: saved by a CDN, it is the same for everybody.
 */
export function useCatalogView(standard: CatalogViewMode, choice: boolean): CatalogViewMode {
  return useSyncExternalStore(subscribe, () => (choice && readCatalogView()) || standard, () => standard)
}
