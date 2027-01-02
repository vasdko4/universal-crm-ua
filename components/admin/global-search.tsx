'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Loader2, Package, Search, ShoppingCart } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { useAdminI18n } from '@/lib/i18n/admin/context'
import { NAV_SECTIONS, hasPermission, isOwner } from '@/lib/permissions'
import { adminSearch, type AdminSearchResults } from '@/app/actions/admin-search'

/** Ctrl+K (Cmd+K) search across admin sections, products and orders. */
export function GlobalSearch({ permissions }: { permissions: string[] }) {
  const router = useRouter()
  const { dict } = useAdminI18n()
  const t = dict.common
  const nav = dict.navItems as Record<string, string>
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<AdminSearchResults>({ products: [], orders: [] })
  const [loading, setLoading] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  // Only the latest search may show its results.
  const seq = useRef(0)

  useEffect(() => {
    function handler(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'k' || e.code === 'KeyK')) {
        e.preventDefault()
        setOpen((v) => !v)
      }
    }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [])

  function onQuery(value: string) {
    setQuery(value)
    if (timer.current) clearTimeout(timer.current)
    const current = ++seq.current
    if (value.trim().length < 2) {
      setResults({ products: [], orders: [] })
      setLoading(false)
      return
    }
    timer.current = setTimeout(() => {
      setLoading(true)
      adminSearch(value)
        .then((found) => {
          if (seq.current === current) setResults(found)
        })
        .catch(() => {
          if (seq.current === current) toast.error(dict.common.actionFailed)
        })
        .finally(() => {
          if (seq.current === current) setLoading(false)
        })
    }, 250)
  }

  function go(href: string) {
    setOpen(false)
    setQuery('')
    setResults({ products: [], orders: [] })
    router.push(href)
  }

  const sections = NAV_SECTIONS.flatMap((section) => section.items)
    .filter((item) => hasPermission(permissions, item.permission) && (!item.ownerOnly || isOwner(permissions)))
    .map((item) => ({ href: item.href, label: nav[item.labelKey ?? item.permission] ?? item.label }))
    .filter((item) => !query.trim() || item.label.toLowerCase().includes(query.trim().toLowerCase()))

  const nothing =
    query.trim().length >= 2 && !loading && sections.length === 0 && results.products.length === 0 && results.orders.length === 0

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{t.globalSearchTitle}</DialogTitle>
        </DialogHeader>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            autoFocus
            value={query}
            onChange={(e) => onQuery(e.target.value)}
            aria-label={t.globalSearchPlaceholder} placeholder={t.globalSearchPlaceholder}
            className="pl-9"
          />
          {loading && (
            <Loader2 className="absolute right-3 top-1/2 size-4 -translate-y-1/2 animate-spin text-muted-foreground" />
          )}
        </div>
        <div className="flex max-h-[55vh] flex-col gap-4 overflow-y-auto">
          {nothing && <p className="py-4 text-center text-sm text-muted-foreground">{t.globalSearchEmpty}</p>}
          {results.products.length > 0 && (
            <div>
              <p className="mb-1 text-xs font-medium uppercase text-muted-foreground">{t.globalSearchProducts}</p>
              {results.products.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => go(`/admin/products/${p.id}/edit`)}
                  className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-sm hover:bg-muted"
                >
                  <Package className="size-4 shrink-0 text-muted-foreground" />
                  <span className="truncate">{p.name}</span>
                  {p.sku && <span className="ml-auto text-xs text-muted-foreground">{p.sku}</span>}
                </button>
              ))}
            </div>
          )}
          {results.orders.length > 0 && (
            <div>
              <p className="mb-1 text-xs font-medium uppercase text-muted-foreground">{t.globalSearchOrders}</p>
              {results.orders.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => go(`/admin/orders/${o.id}`)}
                  className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-sm hover:bg-muted"
                >
                  <ShoppingCart className="size-4 shrink-0 text-muted-foreground" />
                  <span>№ {o.orderNumber}</span>
                  {o.customerName && <span className="truncate text-muted-foreground">{o.customerName}</span>}
                </button>
              ))}
            </div>
          )}
          {sections.length > 0 && (
            <div>
              <p className="mb-1 text-xs font-medium uppercase text-muted-foreground">{t.globalSearchSections}</p>
              {sections.map((item) => (
                <button
                  key={item.href}
                  type="button"
                  onClick={() => go(item.href)}
                  className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-sm hover:bg-muted"
                >
                  {item.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
