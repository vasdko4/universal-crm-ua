'use client'

import { useEffect } from 'react'
import { usePathname } from 'next/navigation'

/** A block counts as seen when it stayed on the screen this long. */
const SEEN_MS = 700
const ID = 'data-stat'

/**
 * Which blocks of the constructor were seen and pressed on this page, sent once
 * when the visitor leaves it. Nothing about the visitor is sent or kept; a page
 * without such blocks does nothing.
 */
export function BlockStats() {
  const pathname = usePathname()

  useEffect(() => {
    const blocks = document.querySelectorAll(`[${ID}]`)
    if (blocks.length === 0 || !('IntersectionObserver' in window)) return
    const seen = new Set<string>()
    const pressed = new Set<string>()
    const timers = new Map<Element, ReturnType<typeof setTimeout>>()
    const idOf = (el: Element) => el.getAttribute(ID) ?? ''

    const observer = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        clearTimeout(timers.get(target))
        if (isIntersecting) {
          timers.set(target, setTimeout(() => {
            seen.add(idOf(target))
            observer.unobserve(target)
          }, SEEN_MS))
        }
      }
    }, { rootMargin: '-15% 0px' })
    blocks.forEach((el) => observer.observe(el))

    const onClick = (e: MouseEvent) => {
      const control = (e.target as Element | null)?.closest?.('a, button')
      const block = control?.closest(`[${ID}]`)
      if (block) pressed.add(idOf(block))
    }
    const send = () => {
      if (seen.size + pressed.size === 0) return
      const body = JSON.stringify({ seen: [...new Set([...seen, ...pressed])], pressed: [...pressed] })
      seen.clear()
      pressed.clear()
      try {
        navigator.sendBeacon('/api/design-stat', new Blob([body], { type: 'application/json' }))
      } catch {
        // Statistics never bother the visitor.
      }
    }
    const onHide = () => document.visibilityState === 'hidden' && send()
    document.addEventListener('click', onClick, true)
    document.addEventListener('visibilitychange', onHide)
    return () => {
      document.removeEventListener('click', onClick, true)
      document.removeEventListener('visibilitychange', onHide)
      observer.disconnect()
      timers.forEach(clearTimeout)
      send()
    }
  }, [pathname])

  return null
}
