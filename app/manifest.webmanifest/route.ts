import { NextResponse } from 'next/server'
import { getDesign } from '@/lib/design/current'
import { themeColors } from '@/lib/design/theme'
import { getDictionary } from '@/lib/i18n/dictionaries'
import { appIconUrl, ICON_SIZES } from '@/lib/shop/app-icon-url'
import { getStoreSettingsInternal } from '@/lib/store-settings'

export const dynamic = 'force-dynamic'

/** "Install as an app": name, colours and icon of this shop. */
export async function GET() {
  const [s, { template, theme }] = await Promise.all([getStoreSettingsInternal().catch(() => null), getDesign()])
  const words = getDictionary('uk').seoDefaults
  const name = s?.storeName?.trim() || words.defaultStoreName.trim()
  const colors = themeColors(template, theme)
  const picture = `${s?.faviconUrl ?? ''}|${s?.logoUrl ?? ''}`
  const icons = ICON_SIZES.flatMap((size) =>
    [false, true].map((maskable) => ({
      src: appIconUrl(size, picture, maskable), sizes: `${size}x${size}`, type: 'image/png', purpose: maskable ? 'maskable' : 'any',
    })),
  )
  return new NextResponse(
    JSON.stringify({
      name,
      short_name: name,
      description: s?.storeDescription?.trim() || words.defaultDescription,
      lang: 'uk', dir: 'ltr', start_url: '/', scope: '/', display: 'standalone', orientation: 'any',
      background_color: colors.background,
      theme_color: colors.primary,
      icons,
    }),
    { headers: { 'Content-Type': 'application/manifest+json; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } },
  )
}
