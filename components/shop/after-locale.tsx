'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { LOCALE_COOKIE } from '@/lib/i18n/config'

const CHOSEN = 'shop:locale-chosen'

export const hasChosenLocale = () => document.cookie.split('; ').some((c) => c.startsWith(`${LOCALE_COOKIE}=`))
export const localeChosen = () => void window.dispatchEvent(new Event(CHOSEN))

/**
 * Windows and prize buttons wait until the language is known. Decided in the
 * browser: a page saved by a CDN is one for all, and made for a bot without
 * cookies it would hide them from every visitor. Stands before LocaleModal,
 * which may answer at once.
 */
export function AfterLocale({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false)
  useEffect(() => {
    const show = () => setReady(true)
    window.addEventListener(CHOSEN, show)
    // The provider around the page writes the cookie a moment after this.
    if (hasChosenLocale()) show()
    return () => window.removeEventListener(CHOSEN, show)
  }, [])
  return ready && children
}
