import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { CheckCircle2, CreditCard, Package, Truck, XCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { getOrderByNumber } from '@/app/actions/shop'
import { formatPrice } from '@/lib/shop/format'
import { getOrderStatusLabel, getPaymentStatusLabel } from '@/lib/order-status'
import { CopyRequisites } from '@/components/shop/copy-requisites'
import { GoogleAdsPurchase } from '@/components/shop/google-ads'
import { getStoreSettingsInternal } from '@/lib/store-settings'
import { getLocale } from '@/lib/i18n/server'
import { localizedPath } from '@/lib/i18n/config'
import { localizeRequisitesBody, parseRequisitesBody, publicRequisitesFromConfig, requisitesBody } from '@/lib/payments/public-requisites'
import { ibanQrDataUrl } from '@/lib/payments/iban-qr'
import { pool } from '@/lib/db'

const T = {
  uk: {
    title: 'Замовлення №{n} оформлено',
    titleCancelled: 'Замовлення №{n} скасовано',
    titleUnpaid: 'Замовлення №{n} очікує оплати',
    thanks: "Дякуємо за покупку! Менеджер зв'яжеться з вами для підтвердження.",
    mailed: 'Деталі надіслали на вашу пошту.',
    unpaid: 'Ми почнемо збирати замовлення, щойно надійде оплата.',
    pay: 'Оплатити',
    discount: 'Знижка',
    total: 'Разом',
    status: 'Статус',
    payment: 'Оплата',
    delivery: 'Доставка',
    requisites: 'Реквізити для оплати',
    qrHint: 'Відскануйте QR у банківському застосунку — реквізити та сума підставляться автоматично',
    composition: 'Склад замовлення',
    toPay: 'До сплати',
    continueShopping: 'Продовжити покупки',
    myOrders: 'Мої замовлення',
  },
  ru: {
    title: 'Заказ №{n} оформлен',
    titleCancelled: 'Заказ №{n} отменён',
    titleUnpaid: 'Заказ №{n} ожидает оплаты',
    thanks: 'Спасибо за покупку! Менеджер свяжется с вами для подтверждения.',
    mailed: 'Детали отправили на вашу почту.',
    unpaid: 'Мы начнём собирать заказ, как только поступит оплата.',
    pay: 'Оплатить',
    discount: 'Скидка',
    total: 'Итого',
    status: 'Статус',
    payment: 'Оплата',
    delivery: 'Доставка',
    requisites: 'Реквизиты для оплаты',
    qrHint: 'Отсканируйте QR в банковском приложении — реквизиты и сумма подставятся автоматически',
    composition: 'Состав заказа',
    toPay: 'К оплате',
    continueShopping: 'Продолжить покупки',
    myOrders: 'Мои заказы',
  },
}

export const dynamic = 'force-dynamic'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ orderNumber: string }>
}): Promise<Metadata> {
  const { orderNumber } = await params
  const data = await getOrderByNumber(orderNumber)
  if (!data) notFound()
  return { title: data.order.orderNumber, robots: { index: false, follow: false } }
}

export default async function OrderConfirmationPage({
  params,
}: {
  params: Promise<{ orderNumber: string }>
}) {
  const { orderNumber } = await params
  const [data, settings, locale] = await Promise.all([
    getOrderByNumber(orderNumber),
    getStoreSettingsInternal().catch(() => null),
    getLocale(),
  ])
  if (!data) notFound()
  const { order, items, productSlugs } = data
  const gads = settings?.googleAds
  const t = locale === 'ru' ? T.ru : T.uk
  const cancelled = order.status === 'cancelled'
  const awaitsPayment = order.status === 'pending_payment' && order.paymentMethod === 'online'
  const mailed = Boolean(order.customerEmail && settings?.emailSettings.enabled)

  // QR for IBAN payment (NBU format) when the order is paid by requisites.
  let qrDataUrl: string | null = null
  if (order.paymentMethod === 'requisites' && order.paymentStatus === 'unpaid' && !cancelled) {
    try {
      const { rows } = await pool.query(
        "SELECT config FROM payment_methods WHERE code = 'requisites' LIMIT 1",
      )
      // The text above was frozen at checkout; the QR must lead to the same account.
      const placed = parseRequisitesBody(requisitesBody(order.note))
      const requisites = placed.iban || requisitesBody(order.note) ? placed : publicRequisitesFromConfig(rows[0]?.config)
      if (requisites?.iban && requisites.recipientName) {
        qrDataUrl = await ibanQrDataUrl({
          recipientName: requisites.recipientName,
          iban: requisites.iban,
          amount: Number(order.total),
          edrpou: requisites.edrpou,
          purpose: `${locale === 'ru' ? 'Оплата заказа' : 'Оплата замовлення'} №${order.orderNumber}`,
        })
      }
    } catch {
      qrDataUrl = null
    }
  }

  // An online order counts as a sale once it is paid, a cancelled one never.
  const countsAsPurchase =
    !cancelled && (order.paymentMethod !== 'online' || order.paymentStatus === 'paid')

  const statusLabel = getOrderStatusLabel(order.status, locale)
  const payLabel = getPaymentStatusLabel(order.paymentStatus, locale)

  let title = t.title
  let note: string | null = mailed ? `${t.thanks} ${t.mailed}` : t.thanks
  let HeadIcon = CheckCircle2
  if (cancelled) {
    title = t.titleCancelled
    note = null
    HeadIcon = XCircle
  } else if (awaitsPayment) {
    title = t.titleUnpaid
    note = t.unpaid
    HeadIcon = CreditCard
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      {countsAsPurchase &&
      ((gads?.enabled && gads.conversionId && gads.conversionLabel) || (gads?.gaEnabled && gads.gaMeasurementId)) ? (
        <GoogleAdsPurchase
          conversionId={gads?.enabled ? gads.conversionId : undefined}
          conversionLabel={gads?.enabled ? gads.conversionLabel : undefined}
          gaId={gads?.gaEnabled ? gads.gaMeasurementId : undefined}
          orderNumber={order.orderNumber}
          value={Number(order.total)}
          currency="UAH"
          items={items.map((it) => ({
            id: it.productId ?? 0,
            variantId: it.variantId,
            name: it.name,
            price: Number(it.price),
            quantity: it.quantity,
          }))}
          enhancedConversions={gads?.enhancedConversionsEnabled ?? false}
          customerEmail={order.customerEmail}
          customerPhone={order.customerPhone}
        />
      ) : null}
      <div className="flex flex-col items-center text-center">
        <div className="flex size-16 items-center justify-center rounded-full bg-primary/10">
          <HeadIcon className="size-9 text-primary" />
        </div>
        <h1 className="mt-4 text-2xl font-bold text-balance sm:text-3xl">
          {title.replace('{n}', order.orderNumber)}
        </h1>
        {note ? <p className="mt-2 max-w-md text-pretty text-muted-foreground">{note}</p> : null}
        {awaitsPayment ? (
          <Button asChild size="lg" className="mt-4">
            <Link href={localizedPath(`/checkout/pay/${encodeURIComponent(order.orderNumber)}`, locale)}>{t.pay}</Link>
          </Button>
        ) : null}
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
            <Package className="size-4" /> {t.status}
          </div>
          <p className="mt-1 font-semibold text-card-foreground">{statusLabel}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
            <CreditCard className="size-4" /> {t.payment}
          </div>
          <p className="mt-1 font-semibold text-card-foreground">{payLabel}</p>
        </div>
      </div>

      {order.deliveryAddress ? (
        <div className="mt-4 rounded-xl border border-border bg-card p-5">
          <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
            <Truck className="size-4" /> {t.delivery}
          </div>
          <p className="mt-1 text-card-foreground">{order.deliveryAddress}</p>
        </div>
      ) : null}

      {order.paymentMethod === 'requisites' && !cancelled && requisitesBody(order.note) ? (
        <CopyRequisites
          className="mt-4"
          text={localizeRequisitesBody(requisitesBody(order.note), locale === 'ru' ? 'ru' : 'uk')}
        />
      ) : null}

      {qrDataUrl ? (
        <div className="mt-4 flex flex-col items-center gap-2 rounded-xl border border-border bg-card p-5 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={qrDataUrl} alt="QR" width={200} height={200} />
          <p className="max-w-sm text-sm text-muted-foreground">{t.qrHint}</p>
        </div>
      ) : null}

      <div className="mt-4 rounded-xl border border-border bg-card">
        <div className="border-b border-border px-5 py-3 text-sm font-semibold text-card-foreground">
          {t.composition}
        </div>
        <ul className="divide-y divide-border">
          {items.map((it) => {
            const content = (
              <>
                <div className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-muted">
                  {it.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={it.image || '/placeholder.svg'}
                      alt={it.name}
                      className="size-full object-cover"
                    />
                  ) : (
                    <Package className="size-6 text-muted-foreground" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-card-foreground">{it.name}</p>
                  {it.variantLabel ? (
                    <p className="truncate text-xs text-muted-foreground">{it.variantLabel}</p>
                  ) : null}
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {formatPrice(Number(it.price), 'UAH', locale)} × {it.quantity}
                    {it.sku ? ` · ${it.sku}` : ''}
                  </p>
                </div>
                <span className="shrink-0 text-sm font-semibold text-card-foreground">
                  {formatPrice(Number(it.total), 'UAH', locale)}
                </span>
              </>
            )
            return (
              <li key={it.id}>
                {it.productId && productSlugs[it.productId] ? (
                  <Link
                    href={localizedPath(`/product/${productSlugs[it.productId]}`, locale)}
                    className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-muted/50"
                  >
                    {content}
                  </Link>
                ) : (
                  <div className="flex items-center gap-3 px-5 py-3">{content}</div>
                )}
              </li>
            )
          })}
        </ul>
        {Number(order.discountTotal) > 0 ? (
          <div className="flex items-center justify-between border-t border-border px-5 py-3 text-sm">
            <span className="text-muted-foreground">
              {t.discount}
              {order.promoCode ? ` (${order.promoCode})` : ''}
            </span>
            <span className="font-medium text-primary">−{formatPrice(Number(order.discountTotal), 'UAH', locale)}</span>
          </div>
        ) : null}
        {Number(order.deliveryCost) > 0 ? (
          <div className="flex items-center justify-between border-t border-border px-5 py-3 text-sm">
            <span className="text-muted-foreground">{t.delivery}</span>
            <span className="text-foreground">{formatPrice(Number(order.deliveryCost), 'UAH', locale)}</span>
          </div>
        ) : null}
        <div className="flex items-center justify-between border-t border-border px-5 py-4">
          <span className="font-semibold text-card-foreground">
            {cancelled || order.paymentStatus !== 'unpaid' ? t.total : t.toPay}
          </span>
          <span className="text-lg font-bold text-primary">{formatPrice(Number(order.total), 'UAH', locale)}</span>
        </div>
      </div>

      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
        <Button asChild size="lg">
          <Link href={localizedPath('/catalog', locale)}>{t.continueShopping}</Link>
        </Button>
        <Button asChild variant="outline" size="lg">
          <Link href={localizedPath('/account/orders', locale)}>{t.myOrders}</Link>
        </Button>
      </div>
    </div>
  )
}
