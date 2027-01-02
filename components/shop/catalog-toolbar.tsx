'use client'

import { useOptimistic, useState, useTransition } from 'react'
import { useRouter, useSearchParams, usePathname } from 'next/navigation'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { LayoutGrid, Rows3, SlidersHorizontal, X } from 'lucide-react'
import { useI18n } from '@/lib/i18n/client'
import { useCatalogView } from '@/components/shop/use-catalog-view'
import { rememberCatalogView, type CatalogViewMode } from '@/lib/shop/catalog-view'
import { cn } from '@/lib/utils'
import type { CatalogFacet } from '@/lib/shop/catalog-search'
import { facetLabel, parseCharFilters, serializeCharFilters } from '@/lib/shop/catalog-search'

export function CatalogToolbar({
  total,
  priceBounds,
  facets = [],
  side = false,
  mode,
}: {
  total: number
  /** Real min/max price across the products this filter currently applies
   *  to, shown as placeholders so "від"/"до" reflect actual available
   *  prices instead of empty boxes. */
  priceBounds?: { min: number; max: number }
  facets?: CatalogFacet[]
  /** A column beside the goods on a computer, with every filter open. */
  side?: boolean
  /** Grid or list now; set when the visitor may switch. */
  mode?: CatalogViewMode
}) {
  const router = useRouter()
  const pathname = usePathname()
  // The controls follow the click at once; the list comes when the server answers.
  const [pending, startTransition] = useTransition()
  const [query, setQuery] = useOptimistic(useSearchParams().toString())
  const params = new URLSearchParams(query)
  const { dict, locale } = useI18n()

  const SORT_OPTIONS = [
    { value: 'popular', label: dict.catalog.sortPopular },
    { value: 'new', label: dict.catalog.sortNew },
    { value: 'price_asc', label: dict.catalog.sortPriceAsc },
    { value: 'price_desc', label: dict.catalog.sortPriceDesc },
  ]

  const sort = params.get('sort') ?? 'popular'
  const inStock = params.get('inStock') === '1'
  const discount = params.get('discount') === '1'
  const minPrice = params.get('minPrice') ?? ''
  const maxPrice = params.get('maxPrice') ?? ''
  const charFilters = parseCharFilters(params.get('chars'))

  // Draft price values live locally until the user applies them, so typing
  // doesn't trigger a navigation on every keystroke.
  const [draftMin, setDraftMin] = useState(minPrice)
  const [draftMax, setDraftMax] = useState(maxPrice)
  const [priceOpen, setPriceOpen] = useState(false)

  function navigate(next: URLSearchParams) {
    next.delete('page')
    const qs = next.toString()
    startTransition(() => {
      setQuery(qs)
      router.push(qs ? `${pathname}?${qs}` : pathname)
    })
  }

  function update(key: string, value: string | null) {
    const next = new URLSearchParams(params.toString())
    if (value == null || value === '') next.delete(key)
    else next.set(key, value)
    navigate(next)
  }

  function applyPrice() {
    const next = new URLSearchParams(params.toString())
    let [min, max] = [draftMin.trim(), draftMax.trim()]
    // "From 900 to 100" means the same range, not an empty catalog.
    if (min && max && Number(min) > Number(max)) [min, max] = [max, min]
    if (min && Number(min) >= 0) next.set('minPrice', min)
    else next.delete('minPrice')
    if (max && Number(max) >= 0) next.set('maxPrice', max)
    else next.delete('maxPrice')
    setPriceOpen(false)
    navigate(next)
  }

  function resetAll() {
    const next = new URLSearchParams(params.toString())
    for (const k of ['inStock', 'discount', 'minPrice', 'maxPrice', 'sort', 'chars']) next.delete(k)
    setDraftMin('')
    setDraftMax('')
    navigate(next)
  }

  function toggleChar(name: string, value: string) {
    const nextFilters = charFilters.some(
      (f) => f.name === name && f.value === value,
    )
      ? charFilters.filter((f) => !(f.name === name && f.value === value))
      : [...charFilters, { name, value }]
    const next = new URLSearchParams(params.toString())
    const serialized = serializeCharFilters(nextFilters)
    if (serialized) next.set('chars', serialized)
    else next.delete('chars')
    navigate(next)
  }

  const view = useCatalogView(mode ?? 'grid', mode !== undefined)
  function switchView(next: CatalogViewMode) {
    rememberCatalogView(next)
  }

  const priceActive = Boolean(minPrice || maxPrice)
  const activeCount = [inStock, discount, priceActive, charFilters.length > 0].filter(Boolean).length
  const priceLabel = priceActive
    ? minPrice && maxPrice
      ? `${minPrice} – ${maxPrice} ₴`
      : minPrice
        ? `${dict.catalog.priceFrom} ${minPrice} ₴`
        : `${dict.catalog.priceTo} ${maxPrice} ₴`
    : dict.catalog.price

  const priceForm = (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault()
        applyPrice()
      }}
    >
      <p className="text-sm font-medium text-foreground">
        {dict.catalog.price}, ₴
        {priceBounds && priceBounds.max > priceBounds.min && (
          <span className="ml-1 font-normal text-muted-foreground">
            ({priceBounds.min} – {priceBounds.max})
          </span>
        )}
      </p>
      <div className="flex items-center gap-2">
        <Input
          type="number"
          inputMode="decimal"
          min={0}
          step="any"
          placeholder={priceBounds ? String(priceBounds.min) : dict.catalog.priceFrom}
          value={draftMin}
          onChange={(e) => setDraftMin(e.target.value)}
          aria-label={dict.catalog.priceFrom}
        />
        <span className="text-muted-foreground">—</span>
        <Input
          type="number"
          inputMode="decimal"
          min={0}
          step="any"
          placeholder={priceBounds ? String(priceBounds.max) : dict.catalog.priceTo}
          value={draftMax}
          onChange={(e) => setDraftMax(e.target.value)}
          aria-label={dict.catalog.priceTo}
        />
      </div>
      <Button type="submit" size="sm">
        {dict.catalog.apply}
      </Button>
    </form>
  )
  const facetValues = (facet: CatalogFacet) => (
    <ul className="flex max-h-64 flex-col gap-1 overflow-y-auto">
      {facet.values.map((v) => {
        const on = charFilters.some((f) => f.name === facet.name && f.value === v.value)
        return (
          <li key={v.value}>
            <button
              type="button"
              onClick={() => toggleChar(facet.name, v.value)}
              className={`flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left text-sm ${on ? 'bg-primary/10 font-medium text-primary' : 'hover:bg-accent'}`}
            >
              <span className="truncate">{v.value}</span>
              <span className="ml-2 shrink-0 text-xs text-muted-foreground">{v.count}</span>
            </button>
          </li>
        )
      })}
    </ul>
  )
  const onPhone = side ? 'lg:hidden' : ''

  return (
    <div data-pending={pending || undefined} aria-busy={pending} className={cn('flex flex-col gap-3 rounded-xl border border-border bg-card p-3 lg:sticky lg:top-[var(--header-h,155px)] lg:z-30 lg:bg-card/95 lg:backdrop-blur [&~*]:transition-opacity data-[pending]:[&~*]:opacity-50', side && 'ct-tools')}>
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <p className="text-sm text-muted-foreground">
          {dict.catalog.found}: <span className="font-semibold text-foreground">{total}</span>
        </p>
        <Select value={sort} onValueChange={(v) => update('sort', v)}>
          {/* The trigger had no accessible name (axe: "Buttons do not have
              an accessible name" on the category page); the visible label
              comes from the selected option, which the audit does not count. */}
          <SelectTrigger className={cn('w-40 shrink-0 sm:w-52', side && 'lg:w-full')} aria-label={dict.catalog.sort}>
            {/* Named here: the library fills it only after the page has started. */}
            <SelectValue>{SORT_OPTIONS.find((o) => o.value === sort)?.label}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {SORT_OPTIONS.map((o) => (
              <SelectItem key={o.value} value={o.value}>
                {o.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {mode && (
          <div className="flex rounded-md border border-border p-0.5" role="group" aria-label={dict.catalog.view}>
            {([['grid', LayoutGrid, dict.catalog.viewGrid], ['list', Rows3, dict.catalog.viewList]] as const).map(([id, Icon, label]) => (
              <button
                key={id} type="button" aria-pressed={view === id} aria-label={label} title={label} onClick={() => switchView(id)}
                className={cn('rounded p-1.5', view === id ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground')}
              >
                <Icon className="size-4" />
              </button>
            ))}
          </div>
        )}
      </div>

      <div className={cn('flex items-center gap-x-3 gap-y-2 max-sm:-mx-3 max-sm:overflow-x-auto max-sm:px-3 max-sm:py-0.5 max-sm:[scrollbar-width:none] sm:flex-wrap', side && 'lg:flex-col lg:items-stretch lg:gap-y-3')}>
        {side && <div className="hidden lg:block">{priceForm}</div>}
        <Popover
          open={priceOpen}
          onOpenChange={(open) => {
            setPriceOpen(open)
            if (open) {
              setDraftMin(minPrice)
              setDraftMax(maxPrice)
            }
          }}
        >
          <PopoverTrigger asChild>
            <Button
              variant={priceActive ? 'default' : 'outline'}
              size="sm"
              className={cn('h-8 shrink-0 gap-1.5', onPhone)}
            >
              <SlidersHorizontal className="size-3.5" />
              {priceLabel}
            </Button>
          </PopoverTrigger>
          <PopoverContent align="start" className="w-64">
            {priceForm}
          </PopoverContent>
        </Popover>

        <div className="flex shrink-0 items-center gap-2">
          <Switch
            id="in-stock"
            checked={inStock}
            onCheckedChange={(v) => update('inStock', v ? '1' : null)}
          />
          <Label htmlFor="in-stock" className="whitespace-nowrap text-sm">
            {dict.catalog.inStockOnly}
          </Label>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Switch
            id="discount-only"
            checked={discount}
            onCheckedChange={(v) => update('discount', v ? '1' : null)}
          />
          <Label htmlFor="discount-only" className="whitespace-nowrap text-sm">
            {dict.catalog.discountOnly}
          </Label>
        </div>
        {facets.length > 0 && (
          <div className={cn('contents', onPhone)}>
            {facets.map((facet) => {
              const selected = charFilters.filter((f) => f.name === facet.name)
              const label = facetLabel(facet.name, locale === 'ru' ? 'ru' : 'uk')
              return (
                <Popover key={facet.name}>
                  <PopoverTrigger asChild>
                    <Button
                      variant={selected.length > 0 ? 'default' : 'outline'}
                      size="sm"
                      className="h-8 max-w-full shrink-0 gap-1.5"
                    >
                      <span className="truncate">{label}</span>
                      {selected.length > 0 ? ` (${selected.length})` : ''}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent
                    align="start"
                    side="bottom"
                    sideOffset={8}
                    collisionPadding={12}
                    avoidCollisions
                    className="w-56 p-2"
                  >
                    <p className="px-1 pb-2 text-sm font-medium text-foreground">{label}</p>
                    {facetValues(facet)}
                  </PopoverContent>
                </Popover>
              )
            })}
          </div>
        )}
      </div>

      {side && facets.map((facet, i) => (
        <details key={facet.name} open={i < 4 || charFilters.some((f) => f.name === facet.name)} className="hidden border-t border-border pt-3 lg:block">
          <summary className="cursor-pointer text-sm font-semibold text-foreground">{facetLabel(facet.name, locale === 'ru' ? 'ru' : 'uk')}</summary>
          <div className="pt-2">{facetValues(facet)}</div>
        </details>
      ))}
      {activeCount > 0 && (
        <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
          {priceActive && (
            <Badge variant="secondary" className="gap-1 border-primary/30 bg-primary/10 pr-1 text-primary">
              {priceLabel}
              <button
                type="button"
                aria-label={`${dict.catalog.resetFilters}: ${dict.catalog.price}`}
                className="rounded-full p-0.5 hover:bg-muted-foreground/20"
                onClick={() => {
                  const next = new URLSearchParams(params.toString())
                  next.delete('minPrice')
                  next.delete('maxPrice')
                  setDraftMin('')
                  setDraftMax('')
                  navigate(next)
                }}
              >
                <X className="size-3" />
              </button>
            </Badge>
          )}
          {inStock && (
            <Badge variant="secondary" className="gap-1 border-primary/30 bg-primary/10 pr-1 text-primary">
              {dict.catalog.inStockOnly}
              <button
                type="button"
                aria-label={`${dict.catalog.resetFilters}: ${dict.catalog.inStockOnly}`}
                className="rounded-full p-0.5 hover:bg-muted-foreground/20"
                onClick={() => update('inStock', null)}
              >
                <X className="size-3" />
              </button>
            </Badge>
          )}
          {charFilters.map((f) => (
            <Badge key={`${f.name}:${f.value}`} variant="secondary" className="gap-1 border-primary/30 bg-primary/10 pr-1 text-primary">
              {facetLabel(f.name, locale === 'ru' ? 'ru' : 'uk')}: {f.value}
              <button
                type="button"
                aria-label={`${dict.catalog.resetFilters}: ${f.value}`}
                className="rounded-full p-0.5 hover:bg-muted-foreground/20"
                onClick={() => toggleChar(f.name, f.value)}
              >
                <X className="size-3" />
              </button>
            </Badge>
          ))}
          {discount && (
            <Badge variant="secondary" className="gap-1 border-primary/30 bg-primary/10 pr-1 text-primary">
              {dict.catalog.discountOnly}
              <button
                type="button"
                aria-label={`${dict.catalog.resetFilters}: ${dict.catalog.discountOnly}`}
                className="rounded-full p-0.5 hover:bg-muted-foreground/20"
                onClick={() => update('discount', null)}
              >
                <X className="size-3" />
              </button>
            </Badge>
          )}
          <Button
            variant="ghost"
            size="sm"
            className="h-6 px-2 text-xs text-muted-foreground"
            onClick={resetAll}
          >
            {dict.catalog.resetFilters}
          </Button>
        </div>
      )}
    </div>
  )
}
