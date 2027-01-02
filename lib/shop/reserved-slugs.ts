/**
 * First path segments that already belong to the shop, the admin center or a
 * file route. An info page lives at /<slug>, so a page named like one of them
 * would never open. `tests/reserved-slugs.test.ts` checks the list against app/.
 */
const RESERVED = new Set([
  // Storefront
  'account', 'articles', 'cart', 'catalog', 'category', 'checkout', 'favorites', 'order', 'p', 'product',
  'promotions', 'unsubscribe', 'wishlist',
  // Short links and language prefixes (proxy.ts)
  'login', 'register', 'signup', 'ru', 'uk',
  // The rest of the app
  'admin', 'api', 'feed', 'manifest.webmanifest', 'setup', 'sign-in', 'uploads',
  // Folders of public/
  'brand', 'icons', 'images', 'products',
])

export function isReservedPageSlug(slug: string): boolean {
  return RESERVED.has(slug)
}
