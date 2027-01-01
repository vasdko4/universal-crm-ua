'use client'

import Link from 'next/link'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import useSWR from 'swr'
import { Search, ImageIcon } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { formatPrice } from '@/lib/shop/format'
import { isProxiedMedia } from '@/lib/shop/own-image-url'
import { useI18n } from '@/lib/i18n/client'
import { localizedPath } from '@/lib/i18n/config'

type SearchItem = {
  id: number
  slug: string
  name: string
  price: number
  oldPrice: number | null
  currency: string
  image: string | null
  inStock: boolean
}

type SearchResponse = { items: SearchItem[]; total: number }

const fetcher = (url: string) => fetch(url).then((r) => {
  // Without this a 429 or 500 reads as "nothing found".
  if (!r.ok) throw new Error(`search ${r.status}`)
  return r.json() as Promise<SearchResponse>
})

export function SearchBox({
  onNavigate,
  autoFocus = false,
  leadingIcon,
  leadingIconHref,
  leadingIconAlt = '',
}: {
  onNavigate?: () => void
  autoFocus?: boolean
  /** Small square brand mark rendered inside the input on the left (mobile, Prom-style). */
  leadingIcon?: string | null
  leadingIconHref?: string
  leadingIconAlt?: string
}) {
  const router = useRouter()
  const { dict, locale } = useI18n()
  const lp = (p: string) => localizedPath(p, locale)
  const [query, setQuery] = useState('')
  const [debounced, setDebounced] = useState('')
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)

  // Debounce input so we don't fire a request on every keystroke.
  useEffect(() => {
    const t = setTimeout(() => setDebounced(query.trim()), 250)
    return () => clearTimeout(t)
  }, [query])

  const { data, error, isLoading } = useSWR<SearchResponse>(
    debounced.length >= 2 ? `/api/search?q=${encodeURIComponent(debounced)}&locale=${locale}` : null,
    fetcher,
    { keepPreviousData: true, revalidateOnFocus: false, dedupingInterval: 5000 },
  )

  // Close the dropdown when clicking outside.
  useEffect(() => {
    function onPointerDown(e: PointerEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [])

  function close() {
    setOpen(false)
    onNavigate?.()
  }

  function goToCatalog() {
    const q = query.trim()
    router.push(q ? lp(`/catalog?search=${encodeURIComponent(q)}`) : lp('/catalog'))
    close()
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    goToCatalog()
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    // Don't submit while a CJK IME composition is in progress.
    if (e.key === 'Enter' && (e.nativeEvent.isComposing || e.keyCode === 229)) e.preventDefault()
    if (e.key === 'Escape') setOpen(false)
  }

  const showDropdown = open && debounced.length >= 2
  const items = error ? [] : (data?.items ?? [])
  const total = error ? 0 : (data?.total ?? 0)

  return (
    <div ref={rootRef} className="relative w-full">
      <form onSubmit={onSubmit} role="search">
        <Search className="pointer-events-none absolute right-3.5 top-1/2 size-[18px] -translate-y-1/2 text-muted-foreground lg:left-3 lg:right-auto lg:size-4" />
        {leadingIcon ? (
          <Link
            href={leadingIconHref ?? '/'}
            aria-label={leadingIconAlt}
            className="absolute left-3 top-1/2 -translate-y-1/2 lg:hidden"
          >
            <Image
              src={leadingIcon}
              alt=""
              width={24}
              height={24}
              unoptimized={isProxiedMedia(leadingIcon)}
              className="size-6 rounded-md object-contain"
            />
          </Link>
        ) : null}
        <Input
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          placeholder={dict.nav.searchPlaceholder}
          className={`h-11 rounded-xl border-border bg-background pr-11 shadow-none lg:rounded-full lg:bg-muted/40 lg:pl-9 lg:pr-4 ${
            leadingIcon ? 'pl-11' : 'pl-3.5'
          }`}
          aria-label={dict.common.search}
          // aria-expanded is not a valid attribute on a plain textbox input
          // (it belongs on combobox/button roles), so Lighthouse flags it.
          // The suggestions popup is announced with aria-haspopup instead,
          // and aria-controls points at it only while it is open so the
          // reference never dangles.
          aria-haspopup="listbox"
          aria-controls={showDropdown ? 'search-suggestions' : undefined}
          autoComplete="off"
          autoFocus={autoFocus}
          enterKeyHint="search"
        />
      </form>

      {showDropdown && (
        <div
          id="search-suggestions"
          className="absolute left-0 right-0 top-full z-50 mt-2 flex max-h-[min(24rem,calc(100dvh-11rem))] flex-col overflow-hidden rounded-2xl border border-border bg-popover shadow-lg"
        >
          {error ? (
            <p role="alert" className="px-4 py-3 text-sm text-muted-foreground">{dict.common.loadFailed}</p>
          ) : isLoading && items.length === 0 ? (
            <p className="px-4 py-3 text-sm text-muted-foreground">{dict.common.loading}</p>
          ) : items.length === 0 ? (
            <p className="px-4 py-3 text-sm text-muted-foreground">{dict.nav.searchNoResults}</p>
          ) : (
            <ul className="min-h-0 overflow-y-auto">
              {items.map((p) => (
                <li key={p.id}>
                  <Link
                    href={lp(`/product/${p.slug}`)}
                    onClick={close}
                    className="flex items-center gap-3 px-3 py-2.5 transition-colors hover:bg-accent"
                  >
                    <div className="relative size-12 shrink-0 overflow-hidden rounded-lg bg-muted">
                      {p.image ? (
                        <Image src={p.image || '/placeholder.svg'} alt="" fill sizes="48px" unoptimized={isProxiedMedia(p.image)} className="object-cover" />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center">
                          <ImageIcon className="size-4 text-muted-foreground/50" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-popover-foreground">{p.name}</p>
                      <div className="flex items-baseline gap-2">
                        <span className="text-sm font-semibold text-primary">
                          {formatPrice(p.price, p.currency, locale)}
                        </span>
                        {p.oldPrice ? (
                          <span className="text-xs text-muted-foreground line-through">
                            {formatPrice(p.oldPrice, p.currency, locale)}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {total > items.length && (
            <button
              type="button"
              onClick={goToCatalog}
              className="block w-full shrink-0 border-t border-border px-4 py-2.5 text-center text-sm font-medium text-primary transition-colors hover:bg-accent"
            >
              {dict.nav.searchViewAll} ({total})
            </button>
          )}
        </div>
      )}
    </div>
  )
}
