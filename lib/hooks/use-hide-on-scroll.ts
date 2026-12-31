import { useEffect, useState } from 'react'

/**
 * Hides a floating button while the visitor scrolls down so it never covers
 * content (e.g. the stock status on the product page). On scroll up it comes
 * back only after the scroll settles (1.2 s without scroll events), so it does
 * not pop over text the moment the visitor pauses mid-read.
 */
export function useHideOnScroll(): boolean {
  const [hidden, setHidden] = useState(false)

  useEffect(() => {
    let lastY = window.scrollY
    let ticking = false
    let showTimer: ReturnType<typeof setTimeout> | null = null
    const clearShowTimer = () => {
      if (showTimer) {
        clearTimeout(showTimer)
        showTimer = null
      }
    }
    const onScroll = () => {
      if (ticking) return
      ticking = true
      requestAnimationFrame(() => {
        const y = window.scrollY
        const dy = y - lastY
        clearShowTimer()
        if (dy > 10 && y > 400) {
          setHidden(true)
        } else if (y <= 400) {
          setHidden(false)
        } else if (dy < -10) {
          // Wait for the scroll to settle before showing the button again.
          showTimer = setTimeout(() => setHidden(false), 1200)
        }
        lastY = y
        ticking = false
      })
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      clearShowTimer()
    }
  }, [])

  return hidden
}
