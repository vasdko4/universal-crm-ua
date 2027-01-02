import { preorderLabel } from '@/lib/shop/preorder'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, User, Phone, Mail, Truck, MapPin, Package } from 'lucide-react'
import { getMyOrderDetail } from '@/app/actions/shop'
import { formatPrice } from '@/lib/shop/format'
import { carrierTrackingUrl } from '@/lib/delivery/ttn'
import { getDeliveryMethodLabel } from '@/lib/order-status'
import { CopyRequisites } from '@/components/shop/copy-requisites'
import { getLocale, getDictionary } from '@/lib/i18n/server'
import { localizedPath } from '@/lib/i18n/config'
import { parsePositiveInt } from '@/lib/api/helpers'
import { looksLikeEmail } from '@/lib/text'
import { localizeRequisitesBody, requisitesBody } from '@/lib/payments/public-requisites'
import { OrderStatusBadge, PaymentStatusBadge } from '@/components/shop/account/order-status-badge'
import { formatKyivDateTime } from '@/components/shop/account/utils'

function InfoRow({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof User
  label: string
  value: React.ReactNode
}) {
  return (
    <div className="flex min-w-0 items-start gap-3 py-2.5">
      <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="wrap-anywhere text-sm font-medium text-card-foreground">{value}</p>
      </div>
    </div>
  )
}

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale()
  const dict = getDictionary(locale)
  return { title: dict.account.navOrders }
}

export default async function MyOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const idNum = parsePositiveInt(id)
  if (idNum == null) notFound()
  const [data, locale] = await Promise.all([getMyOrderDetail(idNum), getLocale()])
  if (!data) notFound()
  const { order, items, productSlugs } = data
  const dict = getDictionary(locale)
  const t = dict.account

  const status = order.status
  const payStatus = order.paymentStatus
  const deliveryLabel = getDeliveryMethodLabel(order.deliveryMethod, locale)
  const trackingUrl = order.trackingNumber && carrierTrackingUrl(order.deliveryMethod, order.trackingNumber)

  const awaitsParcel = order.deliveryMethod !== 'pickup' && status !== 'cancelled' && status !== 'done'

  return (
    <div className="space-y-5">
      <Link
        href={localizedPath('/account/orders', locale)}
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-primary"
      >
        <ArrowLeft className="size-4" /> {t.backToOrders}
      </Link>

      <div className="rounded-2xl border border-border bg-card p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold text-card-foreground">
            {t.orderHeading}
            {order.orderNumber}
          </h2>
          <div className="flex flex-wrap gap-2">
            <OrderStatusBadge status={status} locale={locale} />
            <PaymentStatusBadge status={payStatus} locale={locale} />
          </div>
        </div>
        <p className="mt-2 text-sm text-muted-foreground">
          {formatKyivDateTime(order.createdAt, locale)}
        </p>
      </div>

      {/* Recipient & delivery details */}
      <div className="rounded-2xl border border-border bg-card p-4 sm:p-6">
        <h3 className="mb-2 text-base font-semibold text-card-foreground">{t.recipientAndDelivery}</h3>
        <div className="grid gap-x-6 sm:grid-cols-2">
          {order.trackingNumber ? (
            <InfoRow
              icon={Package}
              label={t.trackingNumber}
              value={
                trackingUrl ? (
                  <a
                    href={trackingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono tracking-wide text-primary hover:underline"
                  >
                    {order.trackingNumber}
                  </a>
                ) : (
                  <span className="font-mono tracking-wide text-primary">{order.trackingNumber}</span>
                )
              }
            />
          ) : awaitsParcel ? (
            <InfoRow
              icon={Package}
              label={t.trackingNumber}
              value={<span className="text-muted-foreground">{t.notShippedYet}</span>}
            />
          ) : null}

          {order.customerName ? (
            <InfoRow icon={User} label={t.recipientName} value={order.customerName} />
          ) : null}

          {order.customerPhone ? (
            <InfoRow
              icon={Phone}
              label={t.phone}
              value={
                <a href={`tel:${order.customerPhone}`} className="hover:text-primary">
                  {order.customerPhone}
                </a>
              }
            />
          ) : null}

          {order.customerEmail ? (
            <InfoRow
              icon={Mail}
              label={t.emailShort}
              value={
                looksLikeEmail(order.customerEmail) ? (
                  <a href={`mailto:${order.customerEmail}`} className="hover:text-primary">
                    {order.customerEmail}
                  </a>
                ) : (
                  order.customerEmail
                )
              }
            />
          ) : null}

          <InfoRow icon={Truck} label={t.deliveryMethod} value={deliveryLabel} />

          {order.deliveryCity || order.deliveryBranch || order.deliveryAddress ? (
            <InfoRow
              icon={MapPin}
              label={t.shippedTo}
              value={
                <>
                  {order.deliveryCity ? <span>{order.deliveryCity}</span> : null}
                  {order.deliveryBranch ? (
                    <span className="block text-muted-foreground">{order.deliveryBranch}</span>
                  ) : null}
                  {order.deliveryAddress && order.deliveryAddress !== order.deliveryBranch ? (
                    <span className="block text-muted-foreground">{order.deliveryAddress}</span>
                  ) : null}
                </>
              }
            />
          ) : null}
        </div>
      </div>

      {order.paymentMethod === 'requisites' && payStatus === 'unpaid' && status !== 'cancelled' && requisitesBody(order.note) ? (
        <CopyRequisites
          className="w-full text-left"
          text={localizeRequisitesBody(requisitesBody(order.note), locale === 'ru' ? 'ru' : 'uk')}
        />
      ) : null}

      <div className="rounded-2xl border border-border bg-card">
        <ul className="divide-y divide-border">
          {items.map((it) => {
            const body = (
              <>
                <div className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-muted">
                  {it.image ? (
                    // eslint-disable-next-line @next/next/no-img-element -- order snapshots may be off-allowlist hosts
                    <img src={it.image} alt={it.name} className="size-full object-contain" />
                  ) : (
                    <Package className="size-6 text-muted-foreground" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-card-foreground group-hover:text-primary">
                    {it.name}
                  </p>
                  {it.variantLabel ? (
                    <span className="mt-1 inline-block rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-card-foreground">
                      {it.variantLabel}
                    </span>
                  ) : null}
                  {it.preorderDays == null ? null : (
                    <span className="mt-1 inline-block rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                      {preorderLabel(it.preorderDays, locale)}
                    </span>
                  )}
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {it.quantity} × {formatPrice(Number(it.price), 'UAH', locale)}
                  </p>
                </div>
                <span className="shrink-0 whitespace-nowrap text-sm font-semibold text-card-foreground">
                  {formatPrice(Number(it.total), 'UAH', locale)}
                </span>
              </>
            )
            return (
              <li key={it.id}>
                {it.productId && productSlugs[it.productId] ? (
                  <Link
                    href={localizedPath(`/product/${productSlugs[it.productId]}`, locale)}
                    className="group flex items-center gap-3 px-4 py-3 sm:px-5"
                  >
                    {body}
                  </Link>
                ) : (
                  <div className="flex items-center gap-3 px-4 py-3 sm:px-5">{body}</div>
                )}
              </li>
            )
          })}
        </ul>
        {Number(order.discountTotal) > 0 && (
          <div className="flex items-center justify-between border-t border-border px-4 pt-4 text-sm sm:px-5">
            <span className="text-muted-foreground">
              {t.discount}
              {order.promoCode ? ` (${order.promoCode})` : ''}
            </span>
            <span className="font-medium text-primary">−{formatPrice(Number(order.discountTotal), 'UAH', locale)}</span>
          </div>
        )}
        {/* Part of the total: without it the lines above do not add up. */}
        {Number(order.deliveryCost) > 0 && (
          <div className="flex items-center justify-between border-t border-border px-4 pt-4 text-sm sm:px-5">
            <span className="text-muted-foreground">{dict.cart.delivery}</span>
            <span className="text-card-foreground">{formatPrice(Number(order.deliveryCost), 'UAH', locale)}</span>
          </div>
        )}
        <div className="flex items-center justify-between border-t border-border px-4 py-4 sm:px-5">
          <span className="font-semibold text-card-foreground">{t.grandTotal}</span>
          <span className="text-lg font-bold text-primary">{formatPrice(Number(order.total), 'UAH', locale)}</span>
        </div>
      </div>

    </div>
  )
}
