'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { ChevronDown, ChevronRight, LayoutGrid, Percent } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { HeaderCategory } from '@/components/shop/site-header'
import { isProxiedMedia } from '@/lib/shop/own-image-url'
import { useI18n } from '@/lib/i18n/client'
import { localizedPath } from '@/lib/i18n/config'

/** w-72 of the first column. */
const COLUMN_WIDTH = 288

/**
 * Desktop category dropdown, zhuk.ua style: a "Каталог" trigger opens a
 * two-pane panel — a fixed-width vertical list of all top-level categories
 * on the left (with a highlighted "Акції" row on top), and, for the hovered
 * category, its subcategories laid out as a CSS multi-column flow (one
 * column per child, its grandchildren listed underneath) on the right.
 * Columns wrap onto extra rows automatically (no horizontal scrolling) when
 * a category has many children, same as zhuk.ua.
 */
export function CategoryMegaMenu({ categories }: { categories: HeaderCategory[] }) {
  const { dict, locale } = useI18n()
  const lp = (p: string) => localizedPath(p, locale)
  const [open, setOpen] = useState(false)
  const [activeId, setActiveId] = useState<number | null>(null)
  // Space between the category column and the right edge of the window: the
  // button stands in a different place in every header.
  const [room, setRoom] = useState(0)

  const rootRef = useRef<HTMLDivElement>(null)
  const openedAt = useRef(0)

  // A finger never "leaves" the menu: a tap outside closes it. Escape is heard
  // on the document: a menu opened by hovering has no focus inside.
  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => {
      if (rootRef.current?.contains(e.target as Node)) return
      setOpen(false)
      setActiveId(null)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setOpen(false)
      setActiveId(null)
    }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const topCategories = categories.filter((c) => !c.parentId)
  const childrenOf = (parentId: number) => categories.filter((c) => c.parentId === parentId)
  const activeChildren = activeId ? childrenOf(activeId) : []

  if (topCategories.length === 0) return null

  const show = (button: HTMLElement) => {
    setRoom(document.documentElement.clientWidth - button.getBoundingClientRect().left - COLUMN_WIDTH - 24)
    if (!open) openedAt.current = performance.now()
    setOpen(true)
  }
  const close = () => {
    setOpen(false)
    setActiveId(null)
  }

  return (
    <div
      className="relative"
      ref={rootRef}
      onPointerLeave={(e) => {
        if (e.pointerType === 'mouse') close()
      }}
    >
      <button
        type="button"
        onPointerEnter={(e) => {
          if (e.pointerType === 'mouse') show(e.currentTarget)
        }}
        // A mouse has already opened the menu by hovering: the click that
        // follows at once must not close it again, a later one does.
        onClick={(e) => {
          const mouse = (e.nativeEvent as PointerEvent).pointerType === 'mouse'
          if (!open || (mouse && performance.now() - openedAt.current < 500)) show(e.currentTarget)
          else close()
        }}
        aria-expanded={open}
        className="tpl-catalog-btn flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
      >
        <LayoutGrid className="size-4" />
        {dict.nav.catalog}
        <ChevronDown className={cn('size-4 transition-transform', open && 'rotate-180')} />
      </button>

      {open && (
        <div className="absolute left-0 top-full z-50 pt-2">
          <div className="flex rounded-xl border border-border bg-popover shadow-xl">
            {/* Single column of top-level categories. Capped at the viewport
                height with its own scroll — a long category list used to
                push the panel off-screen with no way to scroll it. */}
            <ul className="max-h-[70vh] w-72 shrink-0 overflow-y-auto py-2">
              {/* Promotions highlight row */}
              <li className="mb-1 border-b border-border pb-1">
                <Link
                  href={lp('/promotions')}
                  onClick={close}
                  onMouseEnter={() => setActiveId(null)}
                  className="flex items-center gap-3 px-4 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-accent"
                >
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                    <Percent className="size-3.5" />
                  </span>
                  {dict.nav.promotions}
                </Link>
              </li>

              {topCategories.map((c) => {
                const hasChildren = childrenOf(c.id).length > 0
                return (
                  <li key={c.id}>
                    <Link
                      href={lp(`/category/${c.slug}`)}
                      onMouseEnter={() => setActiveId(c.id)}
                      onClick={close}
                      className={cn(
                        'flex items-center gap-3 px-4 py-2 text-sm transition-colors',
                        activeId === c.id
                          ? 'bg-accent text-accent-foreground'
                          : 'text-foreground hover:bg-accent/60',
                      )}
                    >
                      <span className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted">
                        {c.image ? (
                          <Image
                            src={c.image || '/placeholder.svg'}
                            alt=""
                            width={40}
                            height={40}
                            unoptimized={isProxiedMedia(c.image)}
                            className="size-full bg-white object-contain"
                          />
                        ) : (
                          <span className="flex size-full items-center justify-center bg-primary/10 text-base font-bold text-primary">
                            {c.name.charAt(0)}
                          </span>
                        )}
                      </span>
                      <span className="min-w-0 flex-1 truncate">{c.name}</span>
                      {hasChildren && <ChevronRight className="size-4 shrink-0 opacity-60" />}
                    </Link>
                  </li>
                )
              })}
            </ul>

            {/* Multi-column flyout: each child of the hovered category gets
                its own block (header + its own children below). Uses a CSS
                multi-column flow so many children wrap onto extra rows
                within columns instead of needing horizontal scrolling. */}
            {activeChildren.length > 0 && (
              <div className="max-h-[70vh] w-[56rem] overflow-y-auto border-l border-border p-5" style={{ maxWidth: Math.max(room, 240) }}>
                <Link
                  href={lp(`/category/${categories.find((c) => c.id === activeId)?.slug ?? activeId}`)}
                  onClick={close}
                  className="mb-3 inline-block text-sm font-semibold text-primary hover:underline"
                >
                  {dict.nav.goToCategory} →
                </Link>
                <div className="columns-[11rem] gap-x-8">
                  {activeChildren.map((c) => {
                    const grandChildren = childrenOf(c.id)
                    return (
                      <div key={c.id} className="mb-5 flex break-inside-avoid flex-col gap-1">
                        <Link
                          href={lp(`/category/${c.slug}`)}
                          onClick={close}
                          className="mb-1 block text-sm font-semibold text-foreground transition-colors hover:text-primary"
                        >
                          {c.name}
                        </Link>
                        {grandChildren.length > 0 && (
                          <ul className="flex flex-col gap-1.5">
                            {grandChildren.map((g) => (
                              <li key={g.id}>
                                <Link
                                  href={lp(`/category/${g.slug}`)}
                                  onClick={close}
                                  className="block text-sm text-muted-foreground transition-colors hover:text-primary"
                                >
                                  {g.name}
                                </Link>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
