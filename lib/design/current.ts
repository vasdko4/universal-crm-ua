import { cache } from 'react'
import { headers } from 'next/headers'
import { templateBlocks, type Block } from '@/lib/design/blocks'
import { PREVIEW_HEADER } from '@/lib/design/preview'
import { readDraftDesign, readLiveDesign } from '@/lib/design/store'
import { themeCss, themeLayout, themeScheme, themeTemplate, themeTitleScale } from '@/lib/design/theme'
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
  blocks: Block[]
  bar: Values
  /** The draft shown inside the constructor. */
  preview: boolean
}

/**
 * Design of this request. The draft is shown only to staff allowed to edit it:
 * the header alone (set by proxy.ts for ?design-preview=1) opens nothing.
 */
export const getDesign = cache(async (): Promise<Design> => {
  const asked = (await headers()).get(PREVIEW_HEADER) === '1'
  const preview = asked && Boolean(await getAdminUserWithPermission('design'))
  const [settings, config] = await Promise.all([
    getStoreSettingsInternal().catch(() => null),
    preview ? readDraftDesign().then((d) => d.config) : readLiveDesign(),
  ])
  const template = getTemplate((preview && config.template) || settings?.activeTemplate || 'classic')
  const theme = config.themes[template.id] ?? {}
  const layout = themeLayout(template, theme)
  const fonts = templateFontCss(themeTemplate(template, theme), themeTitleScale(theme)) ?? ''
  return {
    template,
    layout,
    scheme: themeScheme(template, theme),
    reveal: preview ? undefined : String(theme.reveal ?? '') || undefined,
    css: fonts + themeCss(template, theme),
    blocks: config.blocks ?? templateBlocks(template.style, layout?.hero),
    bar: config.bar,
    preview,
  }
})
