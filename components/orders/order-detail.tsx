'use client'

import { orderLineDetails, preorderLabel } from '@/lib/shop/preorder'
import { useState } from 'react'
import { useAdminTransition } from '@/lib/hooks/use-admin-transition'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { toast } from '@/lib/admin-toast'
import {
  ArrowLeft,
  MessageCircle,
  Send,
  Mail,
  Phone,
  Truck,
  Package,
  Clock,
  MapPin,
  Megaphone,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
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
import {
  updateOrderStatus,
  updateOrderPayment,
  updateOrderDelivery,
  updateOrderNote,
  refundOrder,
  type RefundReceipt,
} from '@/app/actions/orders'
import { createTtnForOrder, printTtnForOrder } from '@/app/actions/ttn'
import { fiscalizeOrderAction, fiscalizeRefundAction } from '@/app/actions/checkbox'
import { carrierTrackingUrl, cleanTtn, isNovaPoshtaOrder } from '@/lib/delivery/ttn'
import { safeOpenUrl } from '@/lib/safe-url'
import {
  getOrderStatusOptions,
  getPaymentStatusOptions,
  getPaymentMethodLabel,
  getDeliveryMethodLabel,
} from '@/lib/order-status'
import type { FiscalizeResult } from '@/lib/checkbox'
import type { Order, OrderItem, OrderHistoryEntry } from '@/lib/db/schema'
import { useAdminI18n } from '@/lib/i18n/admin/context'
import { DeliveryPlaceFields, isDoorDelivery, placeFields, type DeliveryPlace } from '@/components/orders/delivery-place'
import { OrderReceiptSection } from '@/components/orders/order-receipt-section'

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

export function OrderDetail({
  order,
  items,
  history,
  receipt,
  productSlugs = {},
  refundReceipts = [],
  defaultPayer = 'Sender',
}: {
  order: Order
  items: OrderItem[]
  history: OrderHistoryEntry[]
  receipt?: { storeName: string; qrDataUrl: string | null; isFiscal: boolean } | null
  productSlugs?: Record<number, string>
  refundReceipts?: RefundReceipt[]
  defaultPayer?: 'Sender' | 'Recipient'
}) {
  const router = useRouter()
  const { locale, dict, canWrite } = useAdminI18n()
  const t = dict.orders
  const canEdit = canWrite('orders')
  const canEditPayment = canEdit && canWrite('payments')
  const [isPending, startTransition] = useAdminTransition()
  const [tracking, setTracking] = useState(order.trackingNumber ?? '')
  const [note, setNote] = useState(order.note ?? '')
  const [sending, setSending] = useState<string | null>(null)
  const [refundAmount, setRefundAmount] = useState('')
  const [refundDialog, setRefundDialog] = useState<'full' | 'partial' | null>(null)
  const [confirmChange, setConfirmChange] = useState<{ text: string; apply: () => void } | null>(null)
  const [refunding, setRefunding] = useState(false)
  // A7: message from a createTtnForOrder that refused to auto-create
  // (no waybill found in the NP list / several waybills match) — shown in
  // the confirm dialog; confirming calls createTtnForOrder with forceCreate.
  const [ttnForceDialog, setTtnForceDialog] = useState<string | null>(null)
  const [payer, setPayer] = useState(defaultPayer)
  const [newPlace, setNewPlace] = useState<DeliveryPlace | null>(null)
  const [fiscalizing, setFiscalizing] = useState(false)

  async function issueFiscalReceipt(issue: () => Promise<FiscalizeResult>) {
    setFiscalizing(true)
    try {
      const res = await issue()
      if (res.status === 'done') toast.success(t.fiscalIssued)
      else if (res.status === 'pending') toast.success(t.fiscalPending)
      else toast.error(res.error || t.fiscalFailed)
      router.refresh()
    } catch {
      toast.error(t.fiscalFailed)
    } finally {
      setFiscalizing(false)
    }
  }

  function savePlace() {
    if (!newPlace) return
    if (!newPlace.place.trim()) return void toast.error(t.addressEmpty)
    startTransition(async () => {
      const res = await updateOrderDelivery(order.id, placeFields(order.deliveryMethod, newPlace))
      if (!res.success) return void toast.error(res.error ?? dict.common.actionFailed)
      toast.success(t.addressSaved)
      setNewPlace(null)
      router.refresh()
    })
  }

  const orderStatuses = getOrderStatusOptions(locale)
  const paymentStatuses = getPaymentStatusOptions(locale)
  const { cancel: cancelLabel } = dict.common

  function changeStatus(status: string) {
    startTransition(async () => {
      try {
        const res = await updateOrderStatus(order.id, status)
        if (res && res.success === false) {
          toast.error(res.error ?? t.toastError)
          return
        }
        toast.success(t.toastStatusUpdated)
        if ('refundDue' in res && res.refundDue) toast.warning(t.toastRefundDue)
        router.refresh()
      } catch {
        toast.error(t.toastError)
      }
    })
  }

  function changePayment(status: string) {
    startTransition(async () => {
      try {
        // BUGFIX: the result used to be ignored — failures showed "updated".
        const res = await updateOrderPayment(order.id, status)
        if (!res.success) {
          toast.error(res.error ?? t.toastError)
          return
        }
        toast.success(t.toastPaymentUpdated)
        router.refresh()
      } catch {
        toast.error(t.toastError)
      }
    })
  }

  function pickStatus(status: string) {
    if (status !== 'cancelled') return changeStatus(status)
    const paid = order.paymentStatus === 'paid' || order.paymentStatus === 'partially_refunded'
    setConfirmChange({ text: paid ? `${t.changeConfirmCancelled} ${t.toastRefundDue}` : t.changeConfirmCancelled, apply: () => changeStatus(status) })
  }

  function pickPayment(status: string) {
    if (status !== 'refunded' && status !== 'partially_refunded') return changePayment(status)
    setConfirmChange({
      text: status === 'refunded' ? t.changeConfirmRefunded : t.changeConfirmPartial,
      apply: () => changePayment(status),
    })
  }

  function onTtnCreated(res: { ttn?: string; printUrl?: string; warning?: string }) {
    if (res.ttn) setTracking(res.ttn)
    toast.success(t.toastTtnCreated)
    if (res.warning) toast.warning(res.warning)
    const printUrl = safeOpenUrl(res.printUrl)
    if (printUrl) window.open(printUrl, '_blank', 'noopener,noreferrer')
    router.refresh()
  }

  function createTtn() {
    startTransition(async () => {
      const res = await createTtnForOrder(order.id, { payerType: payer })
      if (!res.ok) {
        // A7: the server refused to auto-create — ask the admin to confirm
        // instead of silently creating a second waybill.
        if (res.needsConfirm) {
          setTtnForceDialog(res.error ?? t.toastError)
          return
        }
        toast.error(res.error ?? t.toastError)
        return
      }
      onTtnCreated(res)
    })
  }

  function createTtnForced() {
    setTtnForceDialog(null)
    startTransition(async () => {
      const res = await createTtnForOrder(order.id, { forceCreate: true, payerType: payer })
      if (!res.ok) {
        toast.error(res.error ?? t.toastError)
        return
      }
      onTtnCreated(res)
    })
  }

  function parsedRefundAmount(): number | null {
    const parsed = Number(refundAmount.replace(',', '.'))
    const total = Number(order.total)
    if (!Number.isFinite(parsed) || parsed <= 0) return null
    if (Number.isFinite(total) && parsed > total) return null
    return parsed
  }

  function openRefundDialog(kind: 'full' | 'partial') {
    if (kind === 'partial' && parsedRefundAmount() == null) {
      toast.error(t.refundInvalidAmount)
      return
    }
    setRefundDialog(kind)
  }

  function refundViaGateway(partial?: boolean) {
    // BUGFIX: guard against double-clicks — the confirm button lives in a
    // controlled AlertDialog (no auto-close), so two fast clicks used to fire
    // two parallel refundOrder calls.
    if (refunding) return
    setRefunding(true)
    startTransition(async () => {
      const amount = partial ? parsedRefundAmount() ?? undefined : undefined
      if (partial && amount == null) {
        toast.error(t.refundInvalidAmount)
        setRefunding(false)
        return
      }
      try {
        const res = await refundOrder(order.id, amount)
        if (!res.ok) {
          toast.error(res.message ?? t.toastError)
          return
        }
        toast.success(res.message ?? t.toastRefunded)
        setRefundAmount('')
        setRefundDialog(null)
        router.refresh()
      } catch {
        toast.error(t.toastError)
      } finally {
        setRefunding(false)
      }
    })
  }

  const trackingUrl =
    order.trackingNumber && carrierTrackingUrl(order.deliveryMethod ?? 'nova_poshta', order.trackingNumber)

  function printLabel() {
    startTransition(async () => {
      const res = await printTtnForOrder(order.id)
      if (!res.ok || !res.printUrl) {
        toast.error(res.error ?? t.toastError)
        return
      }
      const printUrl = safeOpenUrl(res.printUrl)
      if (printUrl) window.open(printUrl, '_blank', 'noopener,noreferrer')
    })
  }

  function saveTracking() {
    startTransition(async () => {
      try {
        // BUGFIX: the result used to be ignored — failures showed "saved".
        const trimmed = cleanTtn(tracking)
        const res = await updateOrderDelivery(order.id, {
          trackingNumber: trimmed,
          // The status belongs to the number: saving the same one again must
          // not turn a delivered parcel back into one on its way.
          ...(trimmed === (order.trackingNumber ?? '') ? {} : { deliveryStatus: trimmed ? 'В дорозі' : '' }),
        })
        if (!res.success) {
          toast.error(res.error ?? t.toastError)
          return
        }
        toast.success(t.toastTrackingSaved)
        router.refresh()
      } catch {
        toast.error(t.toastError)
      }
    })
  }

  function saveNote() {
    startTransition(async () => {
      try {
        // BUGFIX: the result used to be ignored — failures showed "saved".
        const res = await updateOrderNote(order.id, note)
        if (!res.success) {
          toast.error(res.error ?? t.toastError)
          return
        }
        toast.success(t.toastNoteSaved)
        router.refresh()
      } catch {
        toast.error(t.toastError)
      }
    })
  }

  async function sendMessage(channel: string) {
    setSending(channel)
    try {
      const res = await fetch(`/api/orders/${order.id}/message`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ channel, kind: 'confirmation' }),
      })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error ?? t.toastSendError)
      } else if (data.link) {
        const link = safeOpenUrl(data.link, ['viber:', 'sms:'])
        if (link) window.open(link, '_blank', 'noopener,noreferrer')
        toast.success(t.toastOpeningMessenger)
        router.refresh()
      } else {
        toast.success(t.toastEmailSent)
        router.refresh()
      }
    } catch {
      toast.error(t.toastNetworkError)
    } finally {
      setSending(null)
    }
  }

  const messengers = [
    { key: 'chat', label: dict.messengers.email, icon: Mail },
    { key: 'viber', label: dict.messengers.viber, icon: MessageCircle },
    { key: 'telegram', label: dict.messengers.telegram, icon: Send },
    { key: 'whatsapp', label: dict.messengers.whatsapp, icon: MessageCircle },
    { key: 'sms', label: dict.messengers.sms, icon: Phone },
  ]

  const paidWithLabel = order.paymentMethod ? getPaymentMethodLabel(order.paymentMethod, locale) : null

  return (
    <div className="flex flex-col">
      <header className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 border-b border-border bg-card px-4 py-3 md:px-8">
        <div className="flex items-center gap-3">
          <Button asChild variant="ghost" size="icon">
            <Link href="/admin/orders" aria-label={t.backToOrdersAria}>
              <ArrowLeft className="size-5" />
            </Link>
          </Button>
          <div>
            <h1 className="text-lg font-semibold text-foreground">{t.orderNumber}{order.orderNumber}</h1>
            <p className="text-xs text-muted-foreground">{formatDate(order.createdAt, locale)}</p>
          </div>
          <StatusBadge status={order.status} />
          {!canEdit && <Badge variant="secondary">{dict.common.readOnly}</Badge>}
        </div>
        {canEdit && (
          <div className="flex flex-wrap items-center gap-2">
            <Select value={order.status} onValueChange={pickStatus} disabled={isPending}>
              <SelectTrigger aria-label={t.statusPlaceholder} className="w-40">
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
            <Button onClick={() => changeStatus('done')} disabled={isPending || order.status === 'done'}>
              {t.orderCompleted}
            </Button>
          </div>
        )}
      </header>

      {order.paymentStatus === 'paid' && (
        <div className="border-b border-border bg-primary/10 px-4 py-2.5 text-sm text-primary md:px-8">
          {t.paidWith}{paidWithLabel ? ` «${paidWithLabel}»` : ''}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 break-words p-4 md:p-8 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="flex min-w-0 flex-col gap-6">
          {/* Items */}
          <section className="rounded-xl border border-border bg-card p-5">
            <h2 className="mb-4 font-semibold text-foreground">{t.itemsInOrder} ({items.length})</h2>
            <div className="flex flex-col divide-y divide-border">
              {items.map((item) => (
                <div key={item.id} className="flex items-center gap-3 py-3">
                  <div className="size-14 shrink-0 overflow-hidden rounded-md border border-border bg-muted">
                    {item.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={item.image || '/placeholder.svg'} alt={item.name} className="size-full object-contain" />
                    ) : null}
                  </div>
                  <div className="min-w-0 flex-1">
                    {item.productId ? (
                      <Link
                        href={`/product/${productSlugs[item.productId] ?? item.productId}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm font-medium text-foreground hover:text-primary hover:underline"
                      >
                        {item.name}
                      </Link>
                    ) : (
                      <p className="text-sm font-medium text-foreground">{item.name}</p>
                    )}
                    {item.variantLabel ? (
                      <span className="mt-1 inline-block rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-foreground">
                        {item.variantLabel}
                      </span>
                    ) : null}
                    {item.preorderDays == null ? null : (
                      <span className="mt-1 inline-block rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                        {preorderLabel(item.preorderDays, locale)}
                      </span>
                    )}
                    <p className="text-xs text-muted-foreground">
                      {item.sku ? `${t.sku}: ${item.sku} · ` : ''}
                      {money(item.price, locale)} × {item.quantity} {t.units}
                    </p>
                  </div>
                  <p className="shrink-0 whitespace-nowrap text-sm font-semibold text-foreground">{money(item.total, locale)}</p>
                </div>
              ))}
            </div>
          </section>

          <section id="order-packing-print" className="rounded-xl border border-dashed border-border bg-card p-5 print:border-0">
            <h2 className="mb-3 font-semibold text-foreground">{t.packingSlip}</h2>
            <p className="text-sm text-muted-foreground">
              {order.customerName} · {order.customerPhone}
            </p>
            <p className="text-sm text-muted-foreground">
              {[order.deliveryCity, order.deliveryBranch, order.deliveryAddress].filter(Boolean).join(', ')}
            </p>
            <ul className="mt-3 list-disc pl-5 text-sm">
              {items.map((i) => (
                <li key={i.id}>
                  {i.name}
                  {orderLineDetails(i, locale) ? ` (${orderLineDetails(i, locale)})` : ''} × {i.quantity}
                  {i.sku ? ` · ${i.sku}` : ''}
                </li>
              ))}
            </ul>
          </section>

          {receipt && (
            <OrderReceiptSection
              storeName={receipt.storeName}
              orderNumber={order.orderNumber}
              createdAt={order.createdAt}
              items={items.map((i) => ({
                name: i.name,
                variantLabel: i.variantLabel,
                sku: i.sku,
                price: Number(i.price),
                quantity: i.quantity,
                total: Number(i.total),
              }))}
              itemsTotal={Number(order.itemsTotal)}
              discountTotal={Number(order.discountTotal)}
              deliveryCost={Number(order.deliveryCost)}
              total={Number(order.total)}
              currency={order.currency}
              isFiscal={receipt.isFiscal}
              qrDataUrl={receipt.qrDataUrl}
              locale={locale}
            />
          )}

          {/* Customer & Payment */}
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <section className="min-w-0 rounded-xl border border-border bg-card p-5">
              <h2 className="mb-3 font-semibold text-foreground">{t.customer}</h2>
              <div className="flex flex-col gap-1 text-sm">
                <p className="font-medium text-foreground">{order.customerName ?? '—'}</p>
                {order.customerPhone && (
                  <p className="flex items-center gap-1.5 text-muted-foreground">
                    <Phone className="size-3.5" />
                    {order.customerPhone}
                  </p>
                )}
                {order.customerEmail && (
                  <p className="flex items-center gap-1.5 text-muted-foreground">
                    <Mail className="size-3.5 shrink-0" />
                    <span className="min-w-0 wrap-anywhere">{order.customerEmail}</span>
                  </p>
                )}
                {order.utmSource && (
                  <div className="mt-2 flex flex-col gap-0.5 border-t border-border pt-2">
                    <p className="flex items-center gap-1.5 text-muted-foreground">
                      <Megaphone className="size-3.5" />
                      <span className="font-medium text-foreground">{t.trafficSource}:</span>{' '}
                      {order.utmSource}
                      {order.utmMedium ? ` / ${order.utmMedium}` : ''}
                    </p>
                    {order.utmCampaign && (
                      <p className="pl-5 text-xs text-muted-foreground">
                        {t.utmCampaign}: {order.utmCampaign}
                      </p>
                    )}
                    {order.utmTerm && (
                      <p className="pl-5 text-xs text-muted-foreground">
                        {t.utmTerm}: {order.utmTerm}
                      </p>
                    )}
                    {order.utmContent && (
                      <p className="pl-5 text-xs text-muted-foreground">
                        {t.utmContent}: {order.utmContent}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </section>

            <section className="rounded-xl border border-border bg-card p-5">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="font-semibold text-foreground">{t.payment}</h2>
                <PaymentBadge status={order.paymentStatus} />
              </div>
              <div className="flex flex-col gap-2 text-sm">
                <p className="text-muted-foreground">
                  {paidWithLabel ?? t.paymentNotSelected}
                </p>
                {canEditPayment && (
                  <Select value={order.paymentStatus} onValueChange={pickPayment} disabled={isPending}>
                    <SelectTrigger aria-label={t.paymentFilter} className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {paymentStatuses.map((s) => (
                        <SelectItem key={s.value} value={s.value}>
                          {s.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
                <div className="flex flex-col gap-2 border-t border-border pt-3">
                  <p className="text-xs font-medium text-muted-foreground">{t.fiscalTitle}</p>
                  <p className="text-sm text-foreground">
                    {order.fiscalStatus === 'done'
                      ? `${t.fiscalDone}${order.fiscalCode ? ` № ${order.fiscalCode}` : ''}`
                      : order.fiscalStatus === 'pending'
                        ? t.fiscalPending
                        : order.fiscalStatus === 'error'
                          ? t.fiscalError
                          : t.fiscalNone}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {order.fiscalUrl && (
                      <Button variant="outline" size="sm" asChild>
                        <a href={order.fiscalUrl} target="_blank" rel="noopener noreferrer">
                          {t.fiscalView}
                        </a>
                      </Button>
                    )}
                    {canEdit && order.fiscalStatus !== 'done' && (order.paymentStatus === 'paid' || order.paymentStatus === 'partially_refunded') && (
                      <Button variant="outline" size="sm" onClick={() => issueFiscalReceipt(() => fiscalizeOrderAction(order.id))} disabled={fiscalizing}>
                        {order.fiscalStatus === 'error' ? t.fiscalRetry : t.fiscalIssue}
                      </Button>
                    )}
                  </div>
                  {refundReceipts.map((r) => (
                    <div key={r.id} className="flex flex-col gap-2 border-t border-border pt-2">
                      <p className="text-sm text-foreground">
                        {t.fiscalRefundTitle} {money(r.amount, locale)}:{' '}
                        {r.status === 'done'
                          ? `${t.fiscalDone}${r.fiscalCode ? ` № ${r.fiscalCode}` : ''}`
                          : r.status === 'pending'
                            ? t.fiscalPending
                            : r.status === 'error'
                              ? t.fiscalError
                              : t.fiscalNone}
                      </p>
                      {r.status === 'skipped' && (
                        <p className="text-xs text-muted-foreground">{t.fiscalRefundOldHint}</p>
                      )}
                      <div className="flex flex-wrap gap-2">
                        {r.fiscalUrl && (
                          <Button variant="outline" size="sm" asChild>
                            <a href={r.fiscalUrl} target="_blank" rel="noopener noreferrer">
                              {t.fiscalView}
                            </a>
                          </Button>
                        )}
                        {canEdit && r.status !== 'done' && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => issueFiscalReceipt(() => fiscalizeRefundAction(r.id))}
                            disabled={fiscalizing}
                          >
                            {r.status === 'skipped' ? t.fiscalIssue : t.fiscalRetry}
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
                {canEditPayment && (order.paymentStatus === 'paid' || order.paymentStatus === 'partially_refunded') && (
                  <div className="flex flex-col gap-2">
                    <Label htmlFor="refund-amount" className="text-xs text-muted-foreground">
                      {t.refundAmountLabel}
                    </Label>
                    <Input
                      id="refund-amount"
                      inputMode="decimal"
                      value={refundAmount}
                      onChange={(e) => setRefundAmount(e.target.value)}
                      placeholder={String(order.total)}
                    />
                    <div className="flex flex-wrap gap-2">
                      <Button variant="outline" size="sm" onClick={() => openRefundDialog('full')} disabled={isPending}>
                        {t.refundViaGateway}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openRefundDialog('partial')}
                        disabled={isPending || !refundAmount.trim()}
                      >
                        {t.refundPartial}
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </section>
          </div>

          {/* Delivery */}
          <section className="rounded-xl border border-border bg-card p-5">
            <h2 className="mb-3 flex items-center gap-2 font-semibold text-foreground">
              <Truck className="size-4" />
              {t.delivery}
            </h2>
            <div className="flex flex-col gap-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">{t.method}</span>
                <span className="text-foreground">
                  {getDeliveryMethodLabel(order.deliveryMethod, locale) ?? '—'}
                </span>
              </div>
              {(order.deliveryCity || order.deliveryBranch || order.deliveryAddress) && (
                <div className="flex justify-between gap-4">
                  <span className="text-muted-foreground">{t.address}</span>
                  <span className="text-right text-foreground">
                    {[order.deliveryCity, order.deliveryBranch, order.deliveryAddress].filter(Boolean).join(', ')}
                  </span>
                </div>
              )}
              {/* After a waybill the parcel goes where the waybill says. */}
              {canEdit && !order.trackingNumber && order.deliveryMethod !== 'pickup' && !newPlace && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="self-end"
                  onClick={() => setNewPlace({ city: order.deliveryCity ?? '', place: (isDoorDelivery(order.deliveryMethod) ? order.deliveryAddress : order.deliveryBranch) ?? '' })}
                >
                  <MapPin className="size-4" /> {t.changeAddress}
                </Button>
              )}
              {newPlace && (
                <div className="flex flex-col gap-3 rounded-lg border border-border p-3">
                  <DeliveryPlaceFields method={order.deliveryMethod} value={newPlace} onChange={setNewPlace} />
                  <div className="flex justify-end gap-2">
                    <Button type="button" variant="outline" size="sm" disabled={isPending} onClick={() => setNewPlace(null)}>{cancelLabel}</Button>
                    <Button type="button" size="sm" disabled={isPending} onClick={savePlace}>{dict.common.save}</Button>
                  </div>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-muted-foreground">{t.cost}</span>
                <span className="text-foreground">{money(order.deliveryCost, locale)}</span>
              </div>
              <div className="mt-2 flex flex-wrap items-end gap-2 border-t border-border pt-3">
                <div className="min-w-48 flex-1">
                  <Label htmlFor="tracking" className="text-xs text-muted-foreground">{t.trackingLabel}</Label>
                  <Input id="tracking" value={tracking} onChange={(e) => setTracking(e.target.value)} placeholder="20450000000000" className="mt-1" disabled={!canEdit} />
                </div>
                {canEdit && (
                  <Button variant="outline" onClick={saveTracking} disabled={isPending}>
                    {t.saveTracking}
                  </Button>
                )}
                {canEdit && !order.trackingNumber && isNovaPoshtaOrder(order.deliveryMethod) && (
                  <div className="flex flex-wrap items-end gap-2">
                    <div>
                      <Label htmlFor="ttn-payer" className="text-xs text-muted-foreground">{dict.delivery.npPayerLabel}</Label>
                      <Select value={payer} onValueChange={(v) => setPayer(v === 'Recipient' ? 'Recipient' : 'Sender')}>
                        <SelectTrigger id="ttn-payer" className="mt-1 w-44">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Sender">{dict.delivery.npPayerSender}</SelectItem>
                          <SelectItem value="Recipient">{dict.delivery.npPayerRecipient}</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <Button onClick={createTtn} disabled={isPending}>
                      {t.createTtn}
                    </Button>
                  </div>
                )}
                {order.trackingNumber && (
                  <>
                    {canEdit && isNovaPoshtaOrder(order.deliveryMethod) && (
                      <Button variant="outline" onClick={printLabel} disabled={isPending}>
                        {t.printTtn}
                      </Button>
                    )}
                    {trackingUrl && (
                      <Button asChild variant="outline">
                        <a href={trackingUrl} target="_blank" rel="noopener noreferrer">
                          {t.trackTtn}
                        </a>
                      </Button>
                    )}
                  </>
                )}
              </div>
              {order.deliveryStatus && (
                <p className="flex items-center gap-1.5 text-warning">
                  <MapPin className="size-3.5" />
                  {order.deliveryStatus}
                </p>
              )}
            </div>
          </section>

          {/* History */}
          <section className="rounded-xl border border-border bg-card p-5">
            <h2 className="mb-4 flex items-center gap-2 font-semibold text-foreground">
              <Clock className="size-4" />
              {t.history}
            </h2>
            <div className="flex flex-col gap-3">
              {history.map((h) => (
                <div key={h.id} className="flex gap-3">
                  <div className="mt-1.5 size-2 shrink-0 rounded-full bg-primary" />
                  <div>
                    <p className="text-xs text-muted-foreground">
                      {formatDate(h.createdAt, locale)}
                      {h.actor ? ` · ${h.actor}` : ''}
                    </p>
                    <p className="text-sm text-foreground">{h.message}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Right sidebar */}
        <div className="flex flex-col gap-4">
          <section className="rounded-xl border border-border bg-card p-5">
            <h2 className="font-semibold text-foreground">{t.total}</h2>
            <div className="mt-3 flex flex-col gap-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">{order.itemsCount} {t.itemsCountLabel}</span>
                <span className="text-foreground">{money(order.itemsTotal, locale)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">{t.delivery}</span>
                <span className="text-foreground">{money(order.deliveryCost, locale)}</span>
              </div>
              {Number(order.discountTotal) > 0 && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">
                    {t.discount}{order.promoCode ? ` (${order.promoCode})` : ''}
                  </span>
                  <span className="text-primary">−{money(order.discountTotal, locale)}</span>
                </div>
              )}
              <div className="mt-2 flex justify-between border-t border-border pt-2 text-base font-semibold">
                <span className="text-foreground">{t.toPay}</span>
                <span className="text-primary">{money(order.total, locale)}</span>
              </div>
            </div>
          </section>

          {canEdit && (
            <section className="rounded-xl border border-border bg-card p-5">
              <h2 className="font-semibold text-foreground">{t.actions}</h2>
              <p className="mt-1 text-xs text-muted-foreground">{t.writeToCustomer}</p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {messengers.map((m) => (
                  <Button
                    key={m.key}
                    variant="outline"
                    size="sm"
                    className="justify-start"
                    disabled={sending !== null}
                    onClick={() => sendMessage(m.key === 'chat' ? 'email' : m.key)}
                  >
                    <m.icon className="size-4" />
                    {sending === (m.key === 'chat' ? 'email' : m.key) ? '...' : m.label}
                  </Button>
                ))}
              </div>
            </section>
          )}

          <section className="rounded-xl border border-border bg-card p-5">
            <h2 className="font-semibold text-foreground">{t.notes}</h2>
            <Textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              // The note also holds the bank details of the order: the server limit.
              maxLength={5000}
              aria-label={t.notePlaceholder} placeholder={t.notePlaceholder}
              className="mt-3 min-h-24"
              disabled={!canEdit}
            />
            {canEdit && (
              <div className="mt-2 flex justify-end">
                <Button variant="outline" size="sm" onClick={saveNote} disabled={isPending}>
                  {t.save}
                </Button>
              </div>
            )}
          </section>

          {Array.isArray(order.tags) && order.tags.length > 0 && (
            <section className="rounded-xl border border-border bg-card p-5">
              <h2 className="font-semibold text-foreground">{t.tags}</h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {(order.tags as string[]).map((tag) => (
                  <span key={tag} className="rounded-full bg-muted px-2.5 py-1 text-xs text-foreground">
                    {tag}
                  </span>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>

      <AlertDialog open={ttnForceDialog !== null} onOpenChange={(open) => !open && setTtnForceDialog(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t.ttnForceCreateTitle}</AlertDialogTitle>
            <AlertDialogDescription>{ttnForceDialog}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{cancelLabel}</AlertDialogCancel>
            <AlertDialogAction onClick={createTtnForced} disabled={isPending}>
              {t.ttnForceCreateConfirm}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={confirmChange !== null} onOpenChange={(open) => !open && setConfirmChange(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t.changeConfirmTitle}</AlertDialogTitle>
            <AlertDialogDescription>{confirmChange?.text}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t.changeConfirmKeep}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                confirmChange?.apply()
                setConfirmChange(null)
              }}
            >
              {t.changeConfirmAction}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={refundDialog !== null} onOpenChange={(open) => !open && setRefundDialog(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t.refundConfirmTitle}</AlertDialogTitle>
            <AlertDialogDescription>
              {refundDialog === 'partial'
                ? t.refundConfirmPartial.replace('{{amount}}', String(parsedRefundAmount() ?? refundAmount))
                : t.refundConfirmFull}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{cancelLabel}</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={refunding}
              onClick={() => refundViaGateway(refundDialog === 'partial')}
            >
              {t.refundConfirmAction}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
