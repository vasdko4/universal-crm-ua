'use client'

import { useRef, useState } from 'react'
import { useAdminTransition } from '@/lib/hooks/use-admin-transition'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { toast } from '@/lib/admin-toast'
import {
  Search,
  Plus,
  ShoppingCart,
  Package,
  TrendingUp,
  Truck,
  Phone,
  MapPin,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { StatusBadge, PaymentBadge } from '@/components/orders/status-badge'
import { bulkUpdateOrderStatus, updateOrderStatus, type OrderListRow } from '@/app/actions/orders'
import { getOrderStatusOptions, getPaymentStatusOptions, getDeliveryMethodLabel } from '@/lib/order-status'
import { NP_LABELS_PER_PDF } from '@/lib/delivery/ttn'
import { cn } from '@/lib/utils'
import { useAdminI18n } from '@/lib/i18n/admin/context'
import { FilterPresetBar } from '@/components/admin/filter-preset-bar'
import { BulkActionDrawer } from '@/components/admin/bulk-action-drawer'
import { useAdminHotkeys } from '@/components/admin/use-admin-hotkeys'

type OrderPresetFilters = {
  q?: string
  status?: string
  payment?: string
  missingTtn?: boolean
}

type Stats = { total: number; new: number; active: number; revenue: number }

function money(v: string | number, locale: string = 'uk') {
  const n = typeof v === 'string' ? Number.parseFloat(v) : v
  const tag = locale === 'ru' ? 'ru-RU' : 'uk-UA'
  return new Intl.NumberFormat(tag, { maximumFractionDigits: 2 }).format(n) + ' ₴'
}

function formatDate(d: Date | null, locale: string = 'uk') {
  if (!d) return '—'
  return new Date(d).toLocaleString(locale === 'ru' ? 'ru-RU' : 'uk-UA', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Europe/Kyiv',
  })
}

export function OrdersList({
  initialData,
  stats,
  initialSearch,
  initialStatus,
  initialPayment = 'all',
  initialMissingTtn = false,
}: {
  initialData: { items: OrderListRow[]; total: number; page: number; perPage: number }
  stats: Stats
  initialSearch: string
  initialStatus: string
  initialPayment?: string
  initialMissingTtn?: boolean
}) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { locale, dict, canWrite } = useAdminI18n()
  const t = dict.orders
  const c = dict.common
  const canEdit = canWrite('orders')
  const [isPending, startTransition] = useAdminTransition()
  const [search, setSearch] = useState(initialSearch)
  const searchRef = useRef<HTMLInputElement>(null)
  const [status, setStatus] = useState(initialStatus)
  const [payment, setPayment] = useState(initialPayment)
  const [missingTtn, setMissingTtn] = useState(initialMissingTtn)
  const [selected, setSelected] = useState<number[]>([])
  const [bulkOpen, setBulkOpen] = useState(false)
  const [bulkStatus, setBulkStatus] = useState('')
  const [cancelId, setCancelId] = useState<number | null>(null)
  const orderStatuses = getOrderStatusOptions(locale)
  const paymentStatuses = getPaymentStatusOptions(locale)

  useAdminHotkeys({
    onFocusSearch: () => searchRef.current?.focus(),
    onNew: canEdit ? () => router.push('/admin/orders/new') : undefined,
    onEscape: () => setBulkOpen(false),
  })

  function applyFilters(next: { q?: string; status?: string; payment?: string; missingTtn?: boolean; page?: number }) {
    const params = new URLSearchParams(searchParams.toString())
    const q = next.q ?? search
    const s = next.status ?? status
    const pay = next.payment ?? payment
    const noTtn = next.missingTtn ?? missingTtn
    if (q) params.set('q', q)
    else params.delete('q')
    if (s && s !== 'all') params.set('status', s)
    else params.delete('status')
    if (pay && pay !== 'all') params.set('payment', pay)
    else params.delete('payment')
    if (noTtn) params.set('missingTtn', '1')
    else params.delete('missingTtn')
    params.set('page', String(next.page ?? 1))
    // A bulk action must not reach orders that are no longer on the screen.
    setSelected([])
    startTransition(() => router.push(`/admin/orders?${params.toString()}`))
  }

  function handleStatusChange(orderId: number, newStatus: string) {
    startTransition(async () => {
      const res = await updateOrderStatus(orderId, newStatus)
      if (res.success) {
        toast.success(t.toastStatusUpdated)
        if (res.refundDue) toast.warning(t.toastRefundDue)
        router.refresh()
      } else {
        toast.error(res.error ?? t.toastError)
      }
    })
  }

  function handleBulkStatusConfirm() {
    if (!bulkStatus) return
    const ids = selected
    startTransition(async () => {
      const res = await bulkUpdateOrderStatus(ids, bulkStatus)
      if (res.success) {
        toast.success(t.toastStatusUpdated)
        if (res.refundDue) toast.warning(t.toastRefundDue)
        if (res.failedIds && res.failedIds.length > 0) {
          toast.warning(
            `${t.toastBulkPartial}: ${res.failedIds.map((f) => `#${f.id}`).join(', ')}`,
          )
        }
        setSelected([])
        setBulkStatus('')
        setBulkOpen(false)
        router.refresh()
      } else {
        toast.error(res.error ?? t.toastError)
      }
    })
  }

  const isPaid = (o: OrderListRow) => o.paymentStatus === 'paid' || o.paymentStatus === 'partially_refunded'
  const paidSelected = initialData.items.filter((o) => selected.includes(o.id) && isPaid(o)).length

  const totalPages = Math.ceil(initialData.total / initialData.perPage)

  const statCards = [
    { label: t.statTotal, value: stats.total, icon: ShoppingCart },
    { label: t.statNew, value: stats.new, icon: Package },
    { label: t.statActive, value: stats.active, icon: Truck },
    { label: t.statRevenue, value: money(stats.revenue, locale), icon: TrendingUp },
  ]

  return (
    <div className="flex flex-col gap-6 p-4 md:p-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">{t.listTitle}</h1>
            {!canEdit && <Badge variant="secondary">{c.readOnly}</Badge>}
          </div>
          <p className="text-sm text-muted-foreground">{t.listSubtitle}: {initialData.total}</p>
        </div>
        {canEdit && (
          <Button asChild>
            <Link href="/admin/orders/new">
              <Plus className="size-4" />
              {t.createOrder}
            </Link>
          </Button>
        )}
      </header>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {statCards.map((c) => (
          <div key={c.label} className="rounded-xl border border-border bg-card p-4">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">{c.label}</p>
              <c.icon className="size-4 text-muted-foreground" />
            </div>
            <p className="mt-2 text-xl font-semibold text-foreground">{c.value}</p>
          </div>
        ))}
      </div>

      <FilterPresetBar<OrderPresetFilters>
        storageKey="admin:presets:orders"
        builtinPresets={[
          { id: 'new', label: t.presetNew, filters: { status: 'new' } },
          { id: 'unpaid', label: t.presetUnpaid, filters: { payment: 'unpaid' } },
          { id: 'no-ttn', label: t.presetNoTtn, filters: { missingTtn: true } },
        ]}
        currentFilters={{
          q: search,
          status: status !== 'all' ? status : undefined,
          payment: payment !== 'all' ? payment : undefined,
          missingTtn: missingTtn || undefined,
        }}
        onApply={(f) => {
          const q = f.q ?? ''
          const s = f.status ?? 'all'
          const pay = f.payment ?? 'all'
          const noTtn = f.missingTtn ?? false
          setSearch(q)
          setStatus(s)
          setPayment(pay)
          setMissingTtn(noTtn)
          applyFilters({ q, status: s, payment: pay, missingTtn: noTtn, page: 1 })
        }}
        strings={{
          title: c.presetsTitle,
          saveLabel: c.presetSave,
          namePlaceholder: c.presetNamePlaceholder,
          deleteAria: c.presetDeleteAria,
        }}
      />

      <div className="flex flex-col gap-3 sm:flex-row">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            applyFilters({ page: 1 })
          }}
          className="relative flex-1"
        >
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            ref={searchRef}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label={t.searchPlaceholder} placeholder={t.searchPlaceholder}
            className="pl-9"
          />
        </form>
        <Select
          value={status}
          onValueChange={(v) => {
            setStatus(v)
            applyFilters({ status: v, page: 1 })
          }}
        >
          <SelectTrigger aria-label={t.statusPlaceholder} className="w-full sm:w-48">
            <SelectValue placeholder={t.statusPlaceholder} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t.allStatuses}</SelectItem>
            {orderStatuses.map((s) => (
              <SelectItem key={s.value} value={s.value}>
                {s.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={payment}
          onValueChange={(v) => {
            setPayment(v)
            applyFilters({ payment: v, page: 1 })
          }}
        >
          <SelectTrigger aria-label={t.paymentFilter} className="w-full sm:w-44">
            <SelectValue placeholder={t.paymentFilter} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t.allPayments}</SelectItem>
            {paymentStatuses.map((s) => (
              <SelectItem key={s.value} value={s.value}>
                {s.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button
          type="button"
          variant={missingTtn ? 'default' : 'outline'}
          onClick={() => {
            const next = !missingTtn
            setMissingTtn(next)
            applyFilters({ missingTtn: next, page: 1 })
          }}
        >
          {t.missingTtn}
        </Button>
      </div>

      {selected.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-card p-3">
          <span className="text-sm text-muted-foreground">
            {t.selectedCount}: {selected.length}
          </span>
          <div className="ml-auto flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={isPending}
              onClick={() => setSelected([])}
            >
              {t.clearSelection}
            </Button>
            {Array.from({ length: Math.ceil(selected.length / NP_LABELS_PER_PDF) }, (_, i) => {
              const from = i * NP_LABELS_PER_PDF
              const part = selected.slice(from, from + NP_LABELS_PER_PDF)
              return (
                <Button key={from} type="button" size="sm" variant="outline" asChild>
                  <a href={`/api/admin/np-label?orderIds=${part.join(',')}`} target="_blank" rel="noopener noreferrer">
                    {t.printTtnBulk}
                    {selected.length > NP_LABELS_PER_PDF ? ` ${from + 1}–${from + part.length}` : ''}
                  </a>
                </Button>
              )
            })}
            {canEdit && (
              <Button
                type="button"
                size="sm"
                disabled={isPending}
                onClick={() => setBulkOpen(true)}
              >
                {c.bulkActions}
              </Button>
            )}
          </div>
        </div>
      )}

      <BulkActionDrawer
        open={bulkOpen}
        onOpenChange={setBulkOpen}
        title={t.bulkEditTitle}
        description={t.bulkApplyTo.replace('{n}', String(selected.length))}
        confirmLabel={c.confirm}
        cancelLabel={c.cancel}
        isPending={isPending}
        confirmDisabled={!bulkStatus}
        destructive={bulkStatus === 'cancelled'}
        onConfirm={handleBulkStatusConfirm}
      >
        <Select value={bulkStatus} onValueChange={setBulkStatus}>
          <SelectTrigger className="w-full" aria-label={t.bulkStatus}>
            <SelectValue placeholder={t.bulkStatus} />
          </SelectTrigger>
          <SelectContent>
            {orderStatuses.map((s) => (
              <SelectItem key={s.value} value={s.value}>
                {s.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {bulkStatus === 'cancelled' && (
          <p role="alert" className="mt-4 rounded-lg bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {t.bulkCancelWarning}
            {paidSelected > 0 && ` ${t.bulkCancelPaid.replace('{n}', String(paidSelected))}`}
          </p>
        )}
      </BulkActionDrawer>

      <div className="overflow-hidden rounded-lg border border-border bg-card">
        {initialData.items.length === 0 ? (
          <div className="flex flex-col items-center gap-2 p-12 text-center">
            <ShoppingCart className="size-10 text-muted-foreground" />
            <p className="font-medium text-foreground">{t.notFoundTitle}</p>
            <p className="text-sm text-muted-foreground">{t.notFoundSubtitle}</p>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {initialData.items.map((o) => (
              <div key={o.id} className={cn('grid grid-cols-1 gap-4 p-4 md:items-center', canEdit ? 'md:grid-cols-[auto_1.5fr_1fr_1.5fr_auto]' : 'md:grid-cols-[1.5fr_1fr_1.5fr_auto]')}>
                {canEdit && (
                  <input
                    type="checkbox"
                    className="size-4 accent-primary"
                    aria-label={o.orderNumber}
                    checked={selected.includes(o.id)}
                    onChange={() =>
                      setSelected((prev) => (prev.includes(o.id) ? prev.filter((id) => id !== o.id) : [...prev, o.id]))
                    }
                  />
                )}
                <div className="min-w-0">
                  <Link href={`/admin/orders/${o.id}`} className="font-medium text-primary hover:underline">
                    №{o.orderNumber}
                  </Link>
                  <p className="text-xs text-muted-foreground">{formatDate(o.createdAt, locale)}</p>
                  <p className="mt-1 text-sm text-foreground">
                    {money(o.total, locale)} · {o.itemsCount} {t.units}
                  </p>
                </div>

                <div className="min-w-0 text-sm">
                  <p className="truncate font-medium text-foreground">{o.customerName ?? '—'}</p>
                  {o.customerPhone && (
                    <p className="flex items-center gap-1 text-muted-foreground">
                      <Phone className="size-3" />
                      {o.customerPhone}
                    </p>
                  )}
                </div>

                <div className="min-w-0 text-sm">
                  <p className="flex items-center gap-1 text-foreground">
                    <Truck className="size-3.5 text-muted-foreground" />
                    {getDeliveryMethodLabel(o.deliveryMethod, locale) ?? t.notSelectedOption}
                  </p>
                  {o.deliveryCity && (
                    <p className="flex items-center gap-1 text-muted-foreground">
                      <MapPin className="size-3" />
                      <span className="truncate">{o.deliveryCity}</span>
                    </p>
                  )}
                  {o.trackingNumber && (
                    <p className="text-xs text-warning">
                      {t.trackingLabel}: {o.trackingNumber}
                    </p>
                  )}
                  <div className="mt-1">
                    <PaymentBadge status={o.paymentStatus} />
                  </div>
                </div>

                <div className="w-full md:w-44">
                  {canEdit ? (
                    <Select value={o.status} onValueChange={(v) => (v === 'cancelled' ? setCancelId(o.id) : handleStatusChange(o.id, v))} disabled={isPending}>
                      <SelectTrigger aria-label={t.statusPlaceholder}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {orderStatuses.map((s) => (
                          <SelectItem key={s.value} value={s.value}>
                            {s.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    <StatusBadge status={o.status} />
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={initialData.page <= 1 || isPending}
            onClick={() => applyFilters({ page: initialData.page - 1 })}
          >
            {t.back}
          </Button>
          <span className="text-sm text-muted-foreground">
            {initialData.page} {t.pageOf} {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={initialData.page >= totalPages || isPending}
            onClick={() => applyFilters({ page: initialData.page + 1 })}
          >
            {t.next}
          </Button>
        </div>
      )}

      <AlertDialog open={cancelId !== null} onOpenChange={(open) => !open && setCancelId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t.changeConfirmTitle}</AlertDialogTitle>
            <AlertDialogDescription>
              {t.changeConfirmCancelled}
              {initialData.items.some((o) => o.id === cancelId && isPaid(o)) && ` ${t.toastRefundDue}`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t.changeConfirmKeep}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (cancelId !== null) handleStatusChange(cancelId, 'cancelled')
                setCancelId(null)
              }}
            >
              {t.changeConfirmAction}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
