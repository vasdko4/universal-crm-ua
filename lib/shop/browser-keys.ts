/** What the browser of a visitor remembers between pages. */
export const BROWSER_KEYS = {
  cart: 'universalcrm-cart-v1',
  buyNow: 'universalcrm-buynow-v1',
  favorites: 'universalcrm-favorites-v1',
  favoritesSeen: 'universalcrm-favorites-seen',
  recentlyViewed: 'universalcrm-recently-viewed-v1',
  analytics: 'universalcrm-analytics-session',
} as const

/** Up to 3.4.132 the names began like this. */
const OLD = 'techno-'

/** Moves a cart and favourites kept under the old names, so an update empties nobody's cart. */
export function moveOldKeys(storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>): void {
  for (const key of Object.values(BROWSER_KEYS)) {
    const old = key.replace('universalcrm-', OLD)
    const value = storage.getItem(old)
    if (value === null) continue
    if (storage.getItem(key) === null) storage.setItem(key, value)
    storage.removeItem(old)
  }
}

// Runs once, before anything of the page reads the storage.
if (typeof window !== 'undefined') {
  for (const open of [() => window.localStorage, () => window.sessionStorage]) {
    try {
      moveOldKeys(open())
    } catch {
      // storage is switched off or full
    }
  }
}
