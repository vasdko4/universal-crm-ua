import type { Locale } from '@/lib/i18n/config'
import { resolveHeroSlides } from '@/lib/shop/home-hero-slides'
import { heroText } from '@/lib/shop/hero-text'
import { templateHeroCopy } from '@/lib/shop/template-copy'
import type { HomeHeroSettings } from '@/lib/store-settings-normalize'

export type HeroTexts = { badge: string; title: string; text: string; button: string }

const DEFAULTS: Record<Locale, HeroTexts> = {
  uk: {
    badge: 'Магазин', title: 'Доставка, оплата і гарантія — без сюрпризів', button: 'До каталогу',
    text: 'Нова Пошта по Україні, наложка або за реквізитами, підтримка по кожному замовленню.',
  },
  ru: {
    badge: 'Магазин', title: 'Доставка, оплата и гарантия — без сюрпризов', button: 'В каталог',
    text: 'Новая Почта по Украине, наложенный платёж или по реквизитам, поддержка по каждому заказу.',
  },
}

/** First screen without the constructor: the settings, then the template, then the same for all. */
export function heroTexts(template: string, settings: HomeHeroSettings | undefined, locale: Locale): HeroTexts {
  const own = settings?.[locale]
  const niche = templateHeroCopy(template, locale)
  const common = DEFAULTS[locale]
  return {
    badge: heroText(own?.badge, niche?.badge ?? common.badge),
    title: heroText(own?.title, niche?.title ?? common.title),
    text: heroText(own?.text, niche?.text ?? common.text),
    button: heroText(own?.buttonText, common.button),
  }
}

/** The same for the fields of the constructor; the classic template opens with the first slide. */
export function heroInherited(template: string, settings: HomeHeroSettings | undefined): Record<keyof HeroTexts, { uk: string; ru: string }> {
  const of = (locale: Locale): HeroTexts => {
    const texts = heroTexts(template, settings, locale)
    if (template !== 'classic') return texts
    const [{ badge, title, text, cta }] = resolveHeroSlides(locale, texts.button, settings?.slides)
    return { badge, title, text, button: cta }
  }
  const uk = of('uk')
  const ru = of('ru')
  return Object.fromEntries((Object.keys(uk) as (keyof HeroTexts)[]).map((k) => [k, { uk: uk[k], ru: ru[k] }])) as Record<keyof HeroTexts, { uk: string; ru: string }>
}
