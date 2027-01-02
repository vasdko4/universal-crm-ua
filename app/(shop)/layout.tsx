import { preorderTerm } from '@/lib/shop/preorder'
import type { Viewport } from 'next'
import type React from 'react'
import { redirect } from 'next/navigation'
import { PhotoFillProvider } from '@/components/shop/photo-fill'
import { CartProvider } from '@/lib/shop/cart-context'
import { socialHrefs } from '@/lib/shop/contact-links'
import { FavoritesProvider } from '@/lib/shop/favorites-context'
import { SiteHeader, type HeaderCategory } from '@/components/shop/site-header'
import { StyledHeader } from '@/components/shop/styled-header'
import { SiteFooter, formatWorkingHours } from '@/components/shop/site-footer'
import { ContactWidgetButton } from '@/components/shop/contact-widget'
import { MobileBottomNav } from '@/components/shop/mobile-bottom-nav'
import { BlockStats } from '@/components/shop/blocks/block-stats'
import { AnalyticsTracker } from '@/components/shop/analytics-tracker'
import { PhoneGuard } from '@/components/shop/auth/phone-guard'
import { AuthDialogProvider } from '@/components/shop/auth/auth-dialog'
import { GoogleTag, GoogleAnalyticsPageview } from '@/components/shop/google-ads'
import { CookieConsentModal } from '@/components/shop/cookie-consent-modal'
import { AfterLocale } from '@/components/shop/after-locale'
import { LocaleModal } from '@/components/shop/locale-modal'
import { ModalAdHost } from '@/components/shop/modal-ad'
import { PromoPopupHost } from '@/components/shop/promo-popup'
import { FestiveLayer } from '@/components/shop/festive-layer'
import { GameHost } from '@/components/shop/game-host'
import { WheelHost } from '@/components/shop/wheel-host'
import { LocaleProvider } from '@/lib/i18n/client'
import { getGoogleAuthEnabled } from '@/app/actions/settings-store'
import { getStoreSettingsInternal } from '@/lib/store-settings'
import { getActiveModalAds } from '@/app/actions/modal-ads'
import { getPublicWheel } from '@/app/actions/wheel'
import { getPublicFestive } from '@/app/actions/festive'
import { isSetupNeeded } from '@/app/actions/setup'
import { getShopCategories } from '@/lib/shop/queries'
import { getPromotionToAnnounce } from '@/lib/shop/queries'
import { publicChat } from '@/lib/chat/public'
import { getMenuPages, getPublishedLegalPages } from '@/lib/shop/pages'
import { getDesign } from '@/lib/design/current'
import { AnnouncementBar } from '@/components/shop/blocks/announcement-bar'
import { PreviewBridge } from '@/components/shop/blocks/preview-bridge'
import { reader } from '@/lib/design/fields'
import { themeColors } from '@/lib/design/theme'
import { themeWheel } from '@/lib/design/theme-extra'
import { WHEEL_LOOKS } from '@/lib/shop/wheel-looks'
import { headers } from 'next/headers'
import { getLocale, getDictionary } from '@/lib/i18n/server'
import { ensureProductSizesBackfill } from '@/lib/shop/backfill-product-sizes'
import { ensureFeedTitlesBackfill } from '@/lib/shop/backfill-feed-titles'
import './shop-styles.css'
import './wheel.css'
import './festive.css'
import './games.css'
import './popup-motion.css'
import './blocks.css'
import './page-parts.css'

export const dynamic = 'force-dynamic'

/** The bar of the browser in the colour of the template. */
export async function generateViewport(): Promise<Viewport> {
  const { template, theme } = await getDesign()
  return { themeColor: themeColors(template, theme).primary }
}

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  // Fresh install (no users yet): guide the visitor through the setup wizard.
  if (await isSetupNeeded()) redirect('/setup')
  await ensureProductSizesBackfill()
  await ensureFeedTitlesBackfill()

  const [settings, locale, googleAuthEnabled, design] = await Promise.all([
    getStoreSettingsInternal().catch(() => null),
    getLocale(),
    getGoogleAuthEnabled(),
    getDesign(),
  ])
  const dict = getDictionary(locale)
  const [categoriesRaw, legalLinks, menuPages, modalAdsList, promoPopup, wheel, festive] = await Promise.all([
    getShopCategories(locale).catch(() => []),
    getPublishedLegalPages(locale).catch(() => []),
    getMenuPages(locale).catch(() => []),
    getActiveModalAds().catch(() => []),
    getPromotionToAnnounce().catch(() => null),
    getPublicWheel(locale).catch(() => null),
    getPublicFestive(locale).catch(() => ({ effect: null, game: null })),
  ])

  const chat = publicChat(settings, locale, dict)
  const nonce = (await headers()).get('x-nonce')
  const storeName = settings?.storeName?.trim() || 'Мій магазин'
  const { template, layout, preview } = design
  const own = reader(design.theme, locale)
  const ownMenu = design.menu
    .map((m) => reader(m, locale))
    .filter((m) => m.text('title') && m.str('link'))
    .map((m) => ({ href: m.str('link'), label: m.text('title'), accent: m.on('accent') }))
  // No windows over the page in the preview of the constructor, and no statistics.
  const Header = template.style === 'classic' ? SiteHeader : StyledHeader
  const categories: HeaderCategory[] = categoriesRaw.map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    parentId: c.parentId ?? null,
    image: c.image ?? null,
  }))
  const social = socialHrefs(settings?.social)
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
        preorderDays={preorderTerm(design.shop.pdPreorderDays)}
      >
        <PhotoFillProvider mode={template.style === 'classic' ? 'plain' : layout?.card === 'room' ? 'room' : 'blur'}>
        <FavoritesProvider>
          <AuthDialogProvider googleEnabled={googleAuthEnabled}>
          {design.css && <style dangerouslySetInnerHTML={{ __html: design.css }} />}
          {design.code && <style dangerouslySetInnerHTML={{ __html: design.code }} />}
          <div data-template={template.id} data-style={template.style} data-header={layout?.header} data-card={layout?.card} data-scheme={design.scheme} data-reveal={design.reveal} className="flex min-h-screen flex-col bg-background text-foreground">
            {preview ? (
              <PreviewBridge />
            ) : (
              <>
                <AnalyticsTracker />
                <BlockStats />
                <GoogleTag
                  adsId={settings?.googleAds.enabled ? settings.googleAds.conversionId : undefined}
                  gaId={settings?.googleAds.gaEnabled ? settings.googleAds.gaMeasurementId : undefined}
                  nonce={nonce}
                />
                <GoogleAnalyticsPageview
                  gaId={settings?.googleAds.gaEnabled ? settings.googleAds.gaMeasurementId : undefined}
                />
              </>
            )}
            <AnnouncementBar bar={design.bar} locale={locale} />
            <Header
              layout={layout?.header}
              storeName={storeName}
              logoUrl={settings?.logoUrl ?? null}
              faviconUrl={settings?.faviconUrl ?? null}
              categories={categories}
              menuPages={menuPages}
              ownMenu={ownMenu.length > 0 ? ownMenu : null}
              note={own.text('hdNote')}
              hideCategoryLinks={own.on('hdNoCats')}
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
            {festive.effect && !preview && <FestiveLayer effect={festive.effect} />}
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
              festive={Boolean(festive.effect)}
              about={own.text('ftText')}
              benefits={settings?.homeBenefits?.[locale]}
              hideCategories={own.on('ftNoCats')}
              // Asked for by the owner: the furniture footer ends with the name of the shop.
              hidePayments={template.id === 'furniture'}
            />
          </div>
          <MobileBottomNav googleAuthEnabled={googleAuthEnabled} categories={categories} />
          <PhoneGuard />
          {settings && <ContactWidgetButton widget={settings.contact.widget} chat={chat} />}
          {!preview && (
            <AfterLocale>
              {modalAdsList.length > 0 && <ModalAdHost ads={modalAdsList} themed={template.style !== 'classic'} />}
              {festive.game && <GameHost game={festive.game} style={template.style} />}
              {/* One floating prize button at a time: a holiday game takes the place of the wheel. */}
              {wheel && !festive.game && <WheelHost wheel={wheel} look={themeWheel(WHEEL_LOOKS[template.id], design.theme)} style={template.style} />}
              {process.env.PROMO_POPUP_ENABLED !== '0' && promoPopup && (
                <PromoPopupHost promo={promoPopup} themed={template.style !== 'classic'} />
              )}
            </AfterLocale>
          )}
          {!preview && (
            <LocaleModal
              defaultLocale={settings?.defaultLocale ?? 'uk'}
              mode={settings?.localePromptMode === 'modal' ? 'modal' : 'browser'}
            />
          )}
          {!preview && ((settings?.googleAds.enabled && settings.googleAds.conversionId) ||
            (settings?.googleAds.gaEnabled && settings.googleAds.gaMeasurementId)) && (
            <CookieConsentModal />
          )}
          </AuthDialogProvider>
        </FavoritesProvider>
        </PhotoFillProvider>
      </CartProvider>
    </LocaleProvider>
  )
}
