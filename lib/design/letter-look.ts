import { inkOn, readable } from '@/lib/design/color'
import type { DesignConfig } from '@/lib/design/config'
import type { Localized } from '@/lib/design/fields'
import { themePalette } from '@/lib/design/theme'
import { getTemplate } from '@/lib/shop/templates'

/** Colours of the letters to buyers. Mail programs know no variables and no dark theme: plain values on white. */
export type LetterLook = {
  button: string
  buttonText: string
  /** Header of the letter and the shop name on it. */
  head: string
  headText: string
  /** Another logo than the one of the shop. */
  logo: string | null
  footer: Localized
}

export const PLAIN_LETTER: LetterLook = {
  button: '#1a1a1a', buttonText: '#ffffff', head: '#ffffff', headText: '#1a1a1a', logo: null, footer: { uk: '', ru: '' },
}

export function letterLook({ shop, off, themes, template }: DesignConfig, activeTemplate: string): LetterLook {
  if (off || shop.ltOn !== true) return PLAIN_LETTER
  const preset = getTemplate(template ?? activeTemplate)
  const chosen = String(shop.ltColor || themePalette(preset, themes[preset.id] ?? {}).primary || preset.swatches.primary)
  const button = readable(chosen, ['#ffffff'])
  const buttonText = inkOn(button)
  return {
    button, buttonText,
    ...(shop.ltHead === true ? { head: button, headText: buttonText } : { head: PLAIN_LETTER.head, headText: PLAIN_LETTER.headText }),
    logo: String(shop.ltLogo ?? '') || null,
    footer: shop.ltFooter as Localized,
  }
}

/** Own text at the bottom of a letter, one language falling back to the other. */
export const letterFooter = ({ footer }: LetterLook, locale: 'uk' | 'ru'): string => (locale === 'ru' ? footer.ru.trim() || footer.uk.trim() : footer.uk.trim() || footer.ru.trim())
