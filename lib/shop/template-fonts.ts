import {
  Bitter,
  Comfortaa,
  Cormorant,
  Golos_Text,
  Jost,
  Literata,
  Lora,
  Manrope,
  Nunito,
  Onest,
  Oswald,
  Playfair_Display,
  Rubik,
  Russo_One,
  Tenor_Sans,
  Unbounded,
} from 'next/font/google'
import type { TemplateFont, TemplatePreset } from '@/lib/shop/templates'

// Every family here covers Ukrainian (і ї є ґ). preload is off on purpose: the
// @font-face rules ship with the storefront, but the browser downloads only
// the families the active template really uses.
const bitter = Bitter({ preload: false, display: 'swap' })
const comfortaa = Comfortaa({ preload: false, display: 'swap' })
const cormorant = Cormorant({ preload: false, display: 'swap' })
const golos = Golos_Text({ preload: false, display: 'swap' })
const jost = Jost({ preload: false, display: 'swap' })
const literata = Literata({ preload: false, display: 'swap' })
const lora = Lora({ preload: false, display: 'swap' })
const manrope = Manrope({ preload: false, display: 'swap' })
const nunito = Nunito({ preload: false, display: 'swap' })
const onest = Onest({ preload: false, display: 'swap' })
const oswald = Oswald({ preload: false, display: 'swap' })
const playfair = Playfair_Display({ preload: false, display: 'swap' })
const rubik = Rubik({ preload: false, display: 'swap' })
const russo = Russo_One({ weight: '400', preload: false, display: 'swap' })
const tenor = Tenor_Sans({ weight: '400', preload: false, display: 'swap' })
const unbounded = Unbounded({ preload: false, display: 'swap' })

const FAMILIES: Record<TemplateFont, string> = {
  bitter: bitter.style.fontFamily,
  comfortaa: comfortaa.style.fontFamily,
  cormorant: cormorant.style.fontFamily,
  golos: golos.style.fontFamily,
  jost: jost.style.fontFamily,
  literata: literata.style.fontFamily,
  lora: lora.style.fontFamily,
  manrope: manrope.style.fontFamily,
  nunito: nunito.style.fontFamily,
  onest: onest.style.fontFamily,
  oswald: oswald.style.fontFamily,
  playfair: playfair.style.fontFamily,
  rubik: rubik.style.fontFamily,
  russo: russo.style.fontFamily,
  tenor: tenor.style.fontFamily,
  unbounded: unbounded.style.fontFamily,
}

/**
 * Headline tuning per family: the same px size looks very different in a wide
 * Unbounded and a narrow Oswald, so size, weight and tracking travel with it.
 */
const LOOK: Partial<Record<TemplateFont, { scale?: number; weight?: number; tracking?: string }>> = {
  comfortaa: { scale: 0.9, weight: 700, tracking: '-0.03em' },
  cormorant: { scale: 1.18, weight: 500, tracking: '-0.015em' },
  jost: { weight: 500, tracking: '-0.03em' },
  literata: { scale: 0.94, weight: 500, tracking: '-0.025em' },
  lora: { weight: 500 },
  manrope: { weight: 700, tracking: '-0.035em' },
  nunito: { weight: 800 },
  oswald: { scale: 1.12, weight: 600, tracking: '-0.005em' },
  playfair: { weight: 500, tracking: '-0.015em' },
  russo: { scale: 0.88, weight: 400, tracking: '0' },
  tenor: { weight: 400, tracking: '-0.01em' },
  unbounded: { scale: 0.74, weight: 600, tracking: '-0.03em' },
}

/** "own:3v" of the constructor: a file of design_fonts, see lib/design/fonts.ts. */
const ownFont = (font: string) => /^own:(\d+)(v?)$/.exec(font)
const family = (font: TemplateFont) => {
  const own = ownFont(font)
  return own ? `'own-${own[1]}',system-ui,sans-serif` : FAMILIES[font]
}
/** A file with one weight is shown as it was drawn; one with all of them carries a bold headline. */
const look = (font: TemplateFont): { scale?: number; weight?: number; tracking?: string } => {
  const own = ownFont(font)
  return own ? { weight: own[2] ? 700 : 400, tracking: '0' } : (LOOK[font] ?? {})
}
function ownFontFace(font: TemplateFont): string {
  const own = ownFont(font)
  return own
    ? `@font-face{font-family:'own-${own[1]}';src:url(/api/design-font/${own[1]});font-display:swap${own[2] ? ';font-weight:100 900' : ''}}`
    : ''
}

/**
 * CSS that hands the template fonts to <body>, so dialogs, the cart drawer and
 * the mobile bar (portals outside the shop wrapper) use them too. `titleScale`,
 * `mobileScale` and `tabletScale` are the headline sizes chosen in the constructor.
 */
export function templateFontCss(template: TemplatePreset, titleScale = 1, mobileScale = 1, tabletScale: number | null = null): string | null {
  if (!template.fonts) return null
  const { display, text } = template.fonts
  const { scale = 1, weight = 700, tracking = '-0.02em' } = look(display)
  const body = `body:has([data-template='${template.id}'])`
  const size = (k: number) => `--display-scale:${Number((scale * titleScale * k).toFixed(3))}`
  return (
    [...new Set([display, text])].map(ownFontFace).join('') +
    `${body}{` +
    `--font-display:${family(display)};--font-text:${family(text)};` +
    `${size(1)};--display-weight:${weight};--display-tracking:${tracking}}` +
    (mobileScale === 1 ? '' : `@media(max-width:1023.98px){${body}{${size(mobileScale)}}}`) +
    (tabletScale === null ? '' : `@media(min-width:640px) and (max-width:1023.98px){${body}{${size(tabletScale)}}}`)
  )
}
