import { PageBlocks } from '@/components/shop/blocks/page-blocks'
import { twinPage } from '@/lib/shop/pages'
import { getDesign } from '@/lib/design/current'
import { reader } from '@/lib/design/fields'
import type { Metadata } from 'next'
import { CheckoutFlow } from '@/components/shop/checkout-flow'
import {
  getActiveDeliveryMethods,
  getActivePaymentMethods,
  getActiveGateways,
} from '@/lib/shop/queries'
import { getLocale, getDictionary } from '@/lib/i18n/server'
import { getUserAddresses } from '@/app/actions/addresses'
import { getPublicStoreSettings } from '@/app/actions/settings-store'
import { courierOptions } from '@/lib/delivery/google-places'
import { deliveryPriceOf } from '@/lib/shop/delivery-price'
import { getShopUser } from '@/lib/session'
import { publicRequisitesFromConfig } from '@/lib/payments/public-requisites'
import { localizedPath } from '@/lib/i18n/config'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale()
  const title = locale === 'ru' ? 'Оформление заказа' : 'Оформлення замовлення'
  return {
    title,
    // Checkout is a transactional page — never index it.
    robots: { index: false, follow: false },
  }
}

/** Picked one by one: the rest of the config holds the key of Google. */
function publicCourier(method: Parameters<typeof courierOptions>[0], locale: string) {
  const { cash, hasSearch, noteUk, noteRu, zone } = courierOptions(method)
  return { cash, zone: zone !== null, search: hasSearch, cities: zone?.type === 'cities' ? zone.cities.map((c) => c.split(',')[0]) : [], note: locale === 'ru' ? noteRu : noteUk }
}

export default async function CheckoutPage({
  searchParams,
}: {
  searchParams: Promise<{ buynow?: string }>
}) {
  const sp = await searchParams
  const buyNow = sp.buynow === '1'
  const locale = await getLocale()
  const dict = getDictionary(locale)
  const [delivery, payment, gateways, savedAddresses, settings, shopUser, returnsPage, deliveryPage, contactsPage] = await Promise.all([
    getActiveDeliveryMethods(),
    getActivePaymentMethods(),
    getActiveGateways(),
    getUserAddresses(),
    getPublicStoreSettings().catch(() => null),
    getShopUser().catch(() => null),
    twinPage('returns').catch(() => null),
    twinPage('delivery').catch(() => null),
    twinPage('contacts').catch(() => null),
  ])
  const gaId = settings?.googleAds.gaEnabled ? settings.googleAds.gaMeasurementId : undefined
  // Google Ads purchase conversion: passed to the checkout success screen so
  // the conversion fires for regular checkout orders (not only on
  // /order/[orderNumber], which the checkout flow never opens).
  const gads = settings?.googleAds
  const conversionId = gads?.enabled ? gads.conversionId : undefined
  const conversionLabel = gads?.enabled ? gads.conversionLabel : undefined
  const enhancedConversions = gads?.enhancedConversionsEnabled ?? false

  // Trust block data: seller identity + policy links on the transactional page.
  // Merchant Center "misrepresentation" reviews check that the checkout shows
  // who the seller is and where the return policy lives.
  // No-break spaces: a number is not torn between two lines.
  const sellerPhone = (settings?.contact?.phones || []).find((p: string) => p?.trim())?.trim().replace(/\s+/g, '\u00a0').replaceAll('-', '\u2011')
  const sellerAddress = settings?.contact?.address?.trim()
  const sellerLine = [settings?.storeName, sellerAddress, sellerPhone].filter(Boolean).join(' · ')
  const trustLinks = [
    { slug: returnsPage, label: locale === 'ru' ? 'Возврат товара — 14 дней' : 'Повернення товару — 14 днів' },
    { slug: deliveryPage, label: locale === 'ru' ? 'Доставка и оплата' : 'Доставка і оплата' },
    { slug: contactsPage, label: locale === 'ru' ? 'Контакты' : 'Контакти' },
  ].flatMap(({ slug, label }) => (slug ? [{ href: localizedPath(`/${slug}`, locale), label }] : []))

  const hasGateway = gateways.length > 0

  // SECURITY: never forward the raw `config` column to the client — it's an
  // admin secret store (Nova Poshta apiKey, bank IBAN/EDRPOU for "pay by
  // requisites", future gateway credentials). This is a Server->Client
  // Component boundary, so anything in these props gets serialized into the
  // page payload and is visible to any anonymous visitor (view-source /
  // devtools), regardless of the admin-panel permission system. The
  // checkout UI never actually reads `.config` on either method today, so
  // dropping it is a pure fix with no behavior change.
  const payments = payment
    .filter((p) => (p.code === 'online' ? hasGateway : true))
    .map((p) => ({
      code: p.code,
      name: p.name,
      requisites: p.code === 'requisites' ? publicRequisitesFromConfig(p.config as Record<string, unknown>) : null,
    }))

  const deliveries = delivery.map((d) => ({
    code: d.code,
    name: d.name,
    deliveryPrice: deliveryPriceOf(d),
    courier: d.code === 'courier' ? publicCourier(d, locale) : undefined,
  }))

  const own = reader((await getDesign()).shop, locale)
  const lines = (key: string, max: number) => [...new Set(own.text(key).split('\n').map((l) => l.trim()).filter(Boolean))].slice(0, max)

  return (
    <PageBlocks page="checkout" locale={locale}>
    <div className="mx-auto w-full max-w-6xl px-4 py-8 md:py-12">
      <h1 className="mb-6 text-2xl font-bold text-foreground md:text-3xl">{dict.checkout.title}</h1>
      <CheckoutFlow
        texts={{
          delivery: own.text('coDelivery'), payment: own.text('coPayment'),
          trust: own.on('coNoTrust') ? null : lines('coTrust', 3), services: lines('coServices', 6),
        }}
        deliveryMethods={deliveries}
        paymentMethods={payments}
        buyNow={buyNow}
        savedAddresses={savedAddresses}
        gaId={gaId}
        conversionId={conversionId}
        conversionLabel={conversionLabel}
        enhancedConversions={enhancedConversions}
        reviewsMerchantId={gads?.reviewsMerchantId}
        minOrder={settings?.minOrder}
        initialPhone={shopUser?.phone ?? undefined}
        initialName={shopUser?.name ?? undefined}
        initialEmail={shopUser?.email ?? undefined}
      />
      <section className="mt-10 rounded-2xl border border-border bg-card p-5 text-sm text-muted-foreground md:p-6">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          {trustLinks.map((l) => (
            <a key={l.href} href={l.href} className="underline underline-offset-2 hover:text-foreground">
              {l.label}
            </a>
          ))}
        </div>
        {sellerLine ? <p className="mt-3">{sellerLine}</p> : null}
      </section>
    </div>
    </PageBlocks>
  )
}
