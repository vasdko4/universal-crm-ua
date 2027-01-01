'use client'

import { Fragment, useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { ProductCard } from '@/components/shop/product-card'
import { loadMoreProducts } from '@/app/actions/catalog'
import type { ShopProduct, CatalogParams } from '@/lib/shop/queries'
import { listShown, recallList, rememberList } from '@/lib/shop/list-memory'
import { useI18n } from '@/lib/i18n/client'
import { useCatalogView } from '@/components/shop/use-catalog-view'
import type { CatalogViewMode } from '@/lib/shop/catalog-view'
import { cn } from '@/lib/utils'

/**
 * Renders a product grid with a "Show more" button. The first page is rendered
 * on the server and passed as `initialItems`; subsequent pages are fetched via
 * the `loadMoreProducts` server action when the user clicks the button.
 *
 * Remount this component (via a `key` derived from the active filters) whenever
 * sort/search/filter params change so it restarts from a clean first page.
 */
export function InfiniteProducts({
  initialItems,
  total,
  params,
  gridClassName = 'product-grid',
  priorityInitialImages = true,
  between,
  view,
}: {
  initialItems: ShopProduct[]
  total: number
  // Query params WITHOUT `page` — the component manages paging internally.
  params: CatalogParams
  /** Full grid class list, e.g. Tailwind 'grid grid-cols-2 ... xl:grid-cols-7'. */
  gridClassName?: string
  /**
   * Give the first visible catalogue row a high image-fetch priority. Pages
   * that render this grid below another LCP candidate (the homepage) must
   * turn this off so below-the-fold cards do not compete for bandwidth.
   */
  priorityInitialImages?: boolean
  /** Banner after every `after` goods, or once. `stat`: its name in the statistics of blocks. */
  between?: { node: ReactNode; after: number; again: boolean; wide: boolean; stat?: string }
  /** Grid or list; `choice`: the visitor may have another one remembered. */
  view?: { mode: CatalogViewMode; choice: boolean }
}) {
  const { dict } = useI18n()
  const list = useCatalogView(view?.mode ?? 'grid', view?.choice ?? false) === 'list'
  const perPage = params.perPage ?? 24
  const memoryKey = JSON.stringify(params)
  const [saved] = useState(() => recallList<{ items: ShopProduct[]; page: number; done: boolean }>(memoryKey))
  const [items, setItems] = useState<ShopProduct[]>(saved?.items ?? initialItems)
  const [page, setPage] = useState(saved?.page ?? 1)
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(saved?.done ?? initialItems.length >= total)
  const busyRef = useRef(false)

  const label = dict.common.showMore

  useEffect(listShown, [])
  useEffect(() => {
    if (page > 1) rememberList(memoryKey, { items, page, done })
  }, [memoryKey, items, page, done])

  const loadMore = useCallback(async () => {
    if (busyRef.current || done) return
    busyRef.current = true
    setLoading(true)
    const next = page + 1
    try {
      const res = await loadMoreProducts({ ...params, page: next, perPage })
      if (!res) {
        toast.error(dict.common.loadFailed)
        return
      }
      setItems((prev) => {
        // A product added meanwhile shifts the pages: skip the ones already shown.
        const shown = new Set(prev.map((p) => p.id))
        return [...prev, ...res.items.filter((p) => !shown.has(p.id))]
      })
      // The server answers the last allowed page again for anything past it.
      if (res.page < next || res.items.length === 0 || next * perPage >= res.total) setDone(true)
      setPage(next)
    } catch {
      toast.error(dict.common.loadFailed)
    } finally {
      setLoading(false)
      busyRef.current = false
    }
  }, [page, params, perPage, done, dict])

  return (
    <div className="space-y-6">
      <div className={cn(gridClassName, list && 'ct-list')}>
        {items.map((p, i) => {
          const place = between && (i + 1) % between.after === 0 && (between.again || i + 1 === between.after)
          // On catalogue pages the first row can be the LCP. The homepage
          // passes false because its hero is the LCP and this grid is far
          // below the fold.
          const card = <ProductCard key={p.id} product={p} priority={priorityInitialImages && i < 2} />
          if (!place) return card
          return (
            <Fragment key={p.id}>
              {card}
              <div data-stat={between.stat} className={between.wide || list ? 'col-span-full' : undefined}>{between.node}</div>
            </Fragment>
          )
        })}
      </div>

      {!done && (
        <div className="flex justify-center py-4">
          <Button variant="outline" size="lg" onClick={loadMore} disabled={loading}>
            {loading && <Loader2 className="size-4 animate-spin" />}
            {label}
          </Button>
        </div>
      )}
    </div>
  )
}
