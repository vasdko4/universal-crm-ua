import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { getOrderByNumber } from '@/app/actions/shop'
import { PayForm } from '@/components/shop/pay-form'
import { OrderPurchase } from '@/components/shop/order-purchase'
import { GoogleReviewsOptIn } from '@/components/shop/google-reviews-optin'
import { getStoreSettingsInternal } from '@/lib/store-settings'
import { getLocale } from '@/lib/i18n/server'
import { localizedPath } from '@/lib/i18n/config'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ orderNumber: string }>
}): Promise<Metadata> {
  const { orderNumber } = await params
  const data = await getOrderByNumber(orderNumber)
  if (!data) notFound()
  const locale = await getLocale()
  return {
    title: locale === 'ru' ? 'Оплата заказа' : 'Оплата замовлення',
    robots: { index: false, follow: false },
  }
}

export const dynamic = 'force-dynamic'

export default async function PayPage({
  params,
}: {
  params: Promise<{ orderNumber: string }>
}) {
  const { orderNumber } = await params
  const data = await getOrderByNumber(orderNumber)
  if (!data) notFound()
  // Cash and bank transfer have nothing to pay here: the order page shows what to do.
  if (data.order.paymentMethod !== 'online') {
    redirect(localizedPath(`/order/${encodeURIComponent(data.order.orderNumber)}`, await getLocale()))
  }

  // The invoice may still be open at the bank, but nobody will collect this order.
  const closed = data.order.status === 'cancelled' && data.order.paymentStatus === 'unpaid'
  const gads = (await getStoreSettingsInternal().catch(() => null))?.googleAds
  return (
    <div className="mx-auto w-full max-w-lg px-4 py-10 md:py-16">
      <PayForm
        orderNumber={data.order.orderNumber}
        total={Number(data.order.total)}
        paid={data.order.paymentStatus === 'paid'}
        gatewayCode={data.payment?.gatewayCode ?? null}
        gatewayPaymentUrl={closed ? null : (data.payment?.paymentUrl ?? null)}
        paymentStatus={closed ? 'expired' : (data.payment?.status ?? null)}
      >
        {/* Buyers often close this page without opening the order. */}
        <OrderPurchase data={data} gads={gads} />
        <GoogleReviewsOptIn
          merchantId={gads?.reviewsMerchantId}
          orderId={data.order.orderNumber}
          email={data.order.customerEmail}
          preorderDays={Math.max(0, ...data.items.map((i) => i.preorderDays ?? 0))}
        />
      </PayForm>
    </div>
  )
}
