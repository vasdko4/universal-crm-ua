import type React from 'react'
import { redirect } from 'next/navigation'
import { CartProvider } from '@/lib/shop/cart-context'
import { FavoritesProvider } from '@/lib/shop/favorites-context'
import { SiteHeader, type HeaderCategory } from '@/components/shop/site-header'
import { StyledHeader } from '@/components/shop/styled-header'
import { SiteFooter, formatWorkingHours } from '@/components/shop/site-footer'
import { ContactWidgetButton } from '@/components/shop/contact-widget'
import { MobileBottomNav } from '@/components/shop/mobile-bottom-nav'
import { AnalyticsTracker } from '@/components/shop/analytics-tracker'
import { PhoneGuard } from '@/components/shop/auth/phone-guard'
import { AuthDialogProvider } from '@/components/shop/auth/auth-dialog'
import { GoogleTag, GoogleAnalyticsPageview } from '@/components/shop/google-ads'
import { CookieConsentModal } from '@/components/shop/cookie-consent-modal'
import { LocaleModal } from '@/components/shop/locale-modal'
import { ModalAdHost } from '@/components/shop/modal-ad'
import { PromoPopupHost } from '@/components/shop/promo-popup'
import { LocaleProvider } from '@/lib/i18n/client'
import { getGoogleAuthEnabled } from '@/app/actions/settings-store'
import { getStoreSettingsInternal } from '@/lib/store-settings'
import { getActiveModalAds } from '@/app/actions/modal-ads'
import { isSetupNeeded } from '@/app/actions/setup'
import { getShopCategories } from '@/lib/shop/queries'
import { getActivePromotions } from '@/lib/shop/queries'
import { getMenuPages, getPublishedLegalPages } from '@/lib/shop/pages'
import { getTemplate, isDarkTemplate } from '@/lib/shop/templates'
import { templateLayout } from '@/lib/shop/template-layouts'
import { templateFontCss } from '@/lib/shop/template-fonts'
import { headers } from 'next/headers'
import { getLocale, hasLocaleCookie, getDictionary } from '@/lib/i18n/server'
import { ensureProductSizesBackfill } from '@/lib/shop/backfill-product-sizes'
import { ensureFeedTitlesBackfill } from '@/lib/shop/backfill-feed-titles'
import './shop-styles.css'

export const dynamic = 'force-dynamic'

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  // Fresh install (no users yet): guide the visitor through the setup wizard.
  if (await isSetupNeeded()) redirect('/setup')
  await ensureProductSizesBackfill()
  await ensureFeedTitlesBackfill()

  const [settings, locale, chosenLocale, googleAuthEnabled] = await Promise.all([
    getStoreSettingsInternal().catch(() => null),
    getLocale(),
    hasLocaleCookie(),
    getGoogleAuthEnabled(),
  ])
  const dict = getDictionary(locale)
  const [categoriesRaw, legalLinks, menuPages, modalAdsList, activePromos] = await Promise.all([
    getShopCategories(locale).catch(() => []),
    getPublishedLegalPages(locale).catch(() => []),
    getMenuPages(locale).catch(() => []),
    getActiveModalAds().catch(() => []),
    getActivePromotions().catch(() => []),
  ])
  // Soonest-ending active campaign first (getActivePromotions orders that
  // way); open-ended campaigns sort last, so [0] is the one to announce.
  const promoPopup = activePromos.length > 0 ? activePromos[0] : null

  const nonce = (await headers()).get('x-nonce')
  const storeName = settings?.storeName?.trim() || 'Мій магазин'
  const template = getTemplate(settings?.activeTemplate ?? 'classic')
  const layout = templateLayout(template)
  const fontCss = templateFontCss(template)
  const Header = template.style === 'classic' ? SiteHeader : StyledHeader
  const categories: HeaderCategory[] = categoriesRaw.map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    parentId: c.parentId ?? null,
    image: c.image ?? null,
  }))
  const social = {
    instagram: settings?.social.instagram.enabled ? settings.social.instagram.url : undefined,
    telegram: settings?.social.telegram.enabled ? settings.social.telegram.url : undefined,
    viber: settings?.social.viber.enabled ? settings.social.viber.url : undefined,
    tiktok: settings?.social.tiktok.enabled ? settings.social.tiktok.url : undefined,
  }
  // Prefer the public support email from the contact widget; fall back to the
  // transactional sender address when email notifications are enabled.
  const widgetEmail = settings?.contact.widget.channels.email
  const email =
    (widgetEmail?.value.trim() ? widgetEmail.value.trim() : null) ??
    (settings?.emailSettings.enabled ? settings.emailSettings.fromEmail : null)

  return (
    <LocaleProvider locale={locale}>
      <CartProvider
        gaId={settings?.googleAds.gaEnabled ? settings.googleAds.gaMeasurementId : undefined}
        openCartAfterAdd={settings?.openCartAfterAdd ?? true}
      >
        <FavoritesProvider>
          <AuthDialogProvider googleEnabled={googleAuthEnabled}>
          {fontCss && <style>{fontCss}</style>}
          <div data-template={template.id} data-style={template.style} data-header={layout?.header} data-card={layout?.card} data-scheme={isDarkTemplate(template) ? 'dark' : 'light'} className="flex min-h-screen flex-col bg-background text-foreground">
            <AnalyticsTracker gaId={settings?.googleAds.gaEnabled ? settings.googleAds.gaMeasurementId : undefined} />
            <GoogleTag
              adsId={settings?.googleAds.enabled ? settings.googleAds.conversionId : undefined}
              gaId={settings?.googleAds.gaEnabled ? settings.googleAds.gaMeasurementId : undefined}
              nonce={nonce}
            />
            <GoogleAnalyticsPageview
              gaId={settings?.googleAds.gaEnabled ? settings.googleAds.gaMeasurementId : undefined}
            />
            <Header
              layout={layout?.header}
              storeName={storeName}
              logoUrl={settings?.logoUrl ?? null}
              faviconUrl={settings?.faviconUrl ?? null}
              categories={categories}
              menuPages={menuPages}
              googleAuthEnabled={googleAuthEnabled}
              phone={settings?.contact.phones?.[0] ?? null}
              workingHoursShort={
                settings?.contact.workingHours
                  ? formatWorkingHours(settings.contact.workingHours, locale)
                      .map((r) => `${r.label} ${r.value}`)
                      .join(' · ')
                  : null
              }
            />
            <main className="flex-1">{children}</main>
            <SiteFooter
              storeName={storeName}
              phones={settings?.contact.phones ?? []}
              address={settings?.contact.address ?? null}
              workingHours={settings?.contact.workingHours}
              email={email}
              categories={categories}
              social={social}
              dict={dict}
              legalLinks={legalLinks}
              locale={locale}
            />
          </div>
          <MobileBottomNav googleAuthEnabled={googleAuthEnabled} categories={categories} />
          <PhoneGuard />
          {settings?.contact.widget && <ContactWidgetButton widget={settings.contact.widget} />}
          {!chosenLocale && (
            <LocaleModal
              defaultLocale={settings?.defaultLocale ?? 'uk'}
              mode={settings?.localePromptMode === 'modal' ? 'modal' : 'browser'}
            />
          )}
          {chosenLocale && modalAdsList.length > 0 && <ModalAdHost ads={modalAdsList} />}
          {chosenLocale && process.env.PROMO_POPUP_ENABLED !== '0' && promoPopup && (
            <PromoPopupHost promo={promoPopup} />
          )}
          {((settings?.googleAds.enabled && settings.googleAds.conversionId) ||
            (settings?.googleAds.gaEnabled && settings.googleAds.gaMeasurementId)) && (
            <CookieConsentModal />
          )}
          </AuthDialogProvider>
        </FavoritesProvider>
      </CartProvider>
    </LocaleProvider>
  )
}
