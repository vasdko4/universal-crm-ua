import { cache } from 'react'
import { headers } from 'next/headers'
import { codeCss } from '@/lib/design/code'
import { EMPTY_DESIGN } from '@/lib/design/config'
import { templateBlocks, type Block } from '@/lib/design/blocks'
import { PREVIEW_HEADER } from '@/lib/design/preview'
import { readDraftDesign, readShownDesign } from '@/lib/design/store'
import { themeCss, themeLayout, themeMobileScale, themeScheme, themeTabletScale, themeTemplate, themeTitleScale } from '@/lib/design/theme'
import type { Values } from '@/lib/design/fields'
import { getAdminUserWithPermission } from '@/lib/session'
import { getTemplate, type TemplatePreset } from '@/lib/shop/templates'
import type { TemplateLayout } from '@/lib/shop/template-layouts'
import { templateFontCss } from '@/lib/shop/template-fonts'
import { getStoreSettingsInternal } from '@/lib/store-settings'

export type Design = {
  template: TemplatePreset
  layout: TemplateLayout | null
  scheme: 'dark' | 'light'
  /** How blocks appear while scrolling. */
  reveal: string | undefined
  /** Style sheet of the changes; empty for an untouched template. */
  css: string
  /** CSS written by the owner for this template. */
  code: string
  blocks: Block[]
  /** The home page was built in the constructor, not by the template. */
  ownHome: boolean
  /** Blocks of the other pages, by lib/design/pages.ts key. */
  pages: Record<string, Block[]>
  /** Changes of the template; texts and switches the header and footer read. */
  theme: Values
  /** Menu links of the owner; empty = the standard menu. */
  menu: Values[]
  bar: Values
  /** Insides of the product page, catalog, checkout and account (lib/design/shop-fields.ts). */
  shop: Values
  /** The draft shown inside the constructor. */
  preview: boolean
}

/**
 * Design of this request. The draft is shown only to staff allowed to edit it:
 * the header alone (set by proxy.ts for ?design-preview=<value>) opens nothing.
 */
export const getDesign = cache(async (): Promise<Design> => {
  const asked = (await headers()).get(PREVIEW_HEADER) === '1'
  const preview = asked && Boolean(await getAdminUserWithPermission('design'))
  const [settings, { config: stored, planned }] = await Promise.all([
    getStoreSettingsInternal().catch(() => null),
    preview ? readDraftDesign().then((d) => ({ config: d.config, planned: false })) : readShownDesign(),
  ])
  // Switched off: visitors see the template as it is, everything made stays saved.
  const config = stored.off && !preview ? EMPTY_DESIGN : stored
  const template = getTemplate(((preview || planned) && config.template) || settings?.activeTemplate || 'classic')
  const theme = config.themes[template.id] ?? {}
  const layout = themeLayout(template, theme)
  const fonts = templateFontCss(themeTemplate(template, theme), themeTitleScale(theme), themeMobileScale(theme), themeTabletScale(theme)) ?? ''
  return {
    template,
    layout,
    scheme: themeScheme(template, theme),
    reveal: preview ? undefined : String(theme.reveal ?? '') || undefined,
    css: fonts + themeCss(template, theme),
    code: codeCss(config.codes[template.id]),
    blocks: config.blocks ?? templateBlocks(template.style, layout?.hero),
    ownHome: config.blocks !== null,
    pages: config.pages,
    theme,
    menu: config.menu,
    bar: config.bar,
    shop: config.shop,
    preview,
  }
})
