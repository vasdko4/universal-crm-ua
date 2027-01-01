'use client'

import { startTransition, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { refreshDesignPreview } from '@/app/actions/design'
import type { FromPreview, ToPreview } from '@/lib/design/preview'

/**
 * Lives only in the preview frame of the constructor: reloads the page data
 * after a change, outlines the chosen block and reports the clicked one.
 */
export function PreviewBridge() {
  const router = useRouter()

  useEffect(() => {
    if (window.parent === window) return
    const origin = window.location.origin
    const tell = (message: FromPreview) => window.parent.postMessage(message, origin)
    let selected: string | null = null
    // A block just added is selected before the page has it: scroll when it comes.
    let scrollTo = false

    const mark = (scroll: boolean) => {
      for (const el of document.querySelectorAll<HTMLElement>('[data-block]')) {
        const on = el.dataset.block === selected
        el.toggleAttribute('data-picked', on)
        if (!on || !(scroll || scrollTo)) continue
        scrollTo = false
        el.scrollIntoView({ behavior: 'smooth', block: el.offsetHeight > window.innerHeight ? 'start' : 'center' })
      }
    }
    /** The editor marks these blocks in its list. */
    let empty = ''
    const tellEmpty = () => {
      const ids = [...document.querySelectorAll<HTMLElement>('[data-block]:empty')].map((el) => el.dataset.block ?? '')
      if (ids.join() === empty) return
      empty = ids.join()
      tell({ type: 'design:empty', ids })
    }
    const onMessage = (e: MessageEvent<ToPreview>) => {
      if (e.origin !== origin || e.source !== window.parent) return
      if (e.data?.type === 'design:refresh') startTransition(async () => {
        await refreshDesignPreview().catch(() => router.refresh())
      })
      if (e.data?.type === 'design:select') {
        selected = e.data.id
        scrollTo = selected !== null
        mark(true)
      }
    }
    // A click chooses a block instead of leaving the page.
    const onClick = (e: MouseEvent) => {
      e.preventDefault()
      e.stopPropagation()
      const id = (e.target as Element).closest<HTMLElement>('[data-block]')?.dataset.block
      if (!id) return
      selected = id
      mark(false)
      tell({ type: 'design:pick', id })
    }
    const stop = (e: Event) => e.preventDefault()
    // React replaces nodes after a refresh: put the outline back.
    const observer = new MutationObserver(() => {
      mark(false)
      tellEmpty()
    })
    observer.observe(document.body, { childList: true, subtree: true })

    window.addEventListener('message', onMessage)
    document.addEventListener('click', onClick, true)
    document.addEventListener('submit', stop, true)
    tell({ type: 'design:ready' })
    tellEmpty()
    return () => {
      observer.disconnect()
      window.removeEventListener('message', onMessage)
      document.removeEventListener('click', onClick, true)
      document.removeEventListener('submit', stop, true)
    }
  }, [router])

  return null
}
