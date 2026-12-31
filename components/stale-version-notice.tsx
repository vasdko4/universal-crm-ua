'use client'

import { useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { toast } from 'sonner'

const RELOADED = 'stale-version-reloaded'
const TEXT = {
  uk: { message: 'Магазин оновився. Оновіть сторінку, щоб продовжити.', button: 'Оновити' },
  ru: { message: 'Магазин обновился. Обновите страницу, чтобы продолжить.', button: 'Обновить' },
}

const FRESH = '_fresh'

/**
 * A plain reload is not enough behind Cloudflare with a "cache everything"
 * rule: it returns the same old page. An address it has not seen does not.
 */
function openFreshCopy() {
  const url = new URL(window.location.href)
  url.searchParams.set(FRESH, Date.now().toString(36))
  window.location.replace(url)
}

/** True once per ten minutes, so that a page which stays broken does not reload forever. */
function mayReload(): boolean {
  try {
    if (Date.now() - Number(sessionStorage.getItem(RELOADED) ?? 0) < 600_000) return false
    sessionStorage.setItem(RELOADED, String(Date.now()))
    return true
  } catch {
    return false
  }
}

/**
 * A tab opened before an update calls server functions the new version does
 * not have; Next.js answers 409 and the button silently does nothing. Shop
 * pages reload by themselves. Where something may be typed in — the admin
 * center, checkout, the account — the person is asked.
 */
export function StaleVersionNotice({ locale }: { locale: 'uk' | 'ru' }) {
  const pathname = usePathname()
  useEffect(() => {
    const url = new URL(window.location.href)
    if (!url.searchParams.has(FRESH)) return
    url.searchParams.delete(FRESH)
    window.history.replaceState(window.history.state, '', url)
  }, [])
  useEffect(() => {
    const original = window.fetch
    const watched: typeof fetch = async (input, init) => {
      const response = await original(input, init)
      if (response.status === 409 && new Headers(init?.headers).has('next-action')) {
        const typing = /^(?:\/ru)?\/(?:admin|checkout|account|sign-in|setup)(?:\/|$)/.test(pathname)
        if (!typing && mayReload()) openFreshCopy()
        else {
          const t = TEXT[locale]
          toast.warning(t.message, {
            id: 'stale-version',
            duration: Infinity,
            action: { label: t.button, onClick: openFreshCopy },
          })
        }
      }
      return response
    }
    window.fetch = watched
    return () => {
      if (window.fetch === watched) window.fetch = original
    }
  }, [pathname, locale])
  return null
}
