import { GoogleAdsPurchase } from '@/components/shop/google-ads'
import type { StoreSettingsData } from '@/lib/store-settings-normalize'

type OrderData = {
  order: { orderNumber: string; total: string | number; customerEmail: string | null; customerPhone: string | null }
  items: { productId: number | null; variantId: number | null; name: string; price: string | number; quantity: number }[]
}

/** The sale for Google Ads and GA4, from the stored order. Counted once, however many pages print it. */
export function OrderPurchase({ data: { order, items }, gads }: { data: OrderData; gads?: StoreSettingsData['googleAds'] | null }) {
  const ads = gads?.enabled && gads.conversionId && gads.conversionLabel ? gads : null
  const gaId = gads?.gaEnabled ? gads.gaMeasurementId : undefined
  if (!ads && !gaId) return null
  return (
    <GoogleAdsPurchase
      conversionId={ads?.conversionId}
      conversionLabel={ads?.conversionLabel}
      gaId={gaId}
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
  )
}
