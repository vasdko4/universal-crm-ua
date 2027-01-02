import { localizedPath, stripLocalePrefix, type Locale } from '@/lib/i18n/config'
import { safeInternalPath } from '@/lib/safe-url'

/** Where a sign-in leads: the page that asked for it, back to the checkout, otherwise the account. */
export function afterLoginPath(pathname: string, search: string, locale: Locale): string {
  const path = stripLocalePrefix(pathname)
  const fallback = path === '/checkout' || path === '/cart' ? pathname : localizedPath('/account', locale)
  return path === '/account/login' ? safeInternalPath(new URLSearchParams(search).get('redirect'), fallback) : fallback
}

/** Google sent the visitor back without signing them in. */
export function googleLoginFailed(pathname: string, search: string): boolean {
  return stripLocalePrefix(pathname) === '/account/login' && new URLSearchParams(search).has('error')
}
