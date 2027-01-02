import type { Locale } from '@/lib/i18n/config'
import type { HomeBenefitItem } from '@/lib/store-settings-normalize'

/**
 * The four advantages on the home page and in the footer. What they say about
 * the delivery and the payment comes from the methods that are switched on: a
 * shop without cash on delivery must not promise it.
 */

type Codes = { code: string }[]

export const hasNovaPoshta = (delivery: Codes) => delivery.some((m) => m.code === 'nova_poshta' || m.code === 'np_courier')

const WORDS = {
  uk: {
    and: 'та', or: 'або', everywhere: 'по всій Україні', np: 'Нова Пошта', ukrposhta: 'Укрпошта', courier: "Кур'єром магазину", any: 'Зручний спосіб на вибір',
    cod: 'накладений платіж', online: 'онлайн', requisites: 'за реквізитами',
  },
  ru: {
    and: 'и', or: 'или', everywhere: 'по всей Украине', np: 'Нова Пошта', ukrposhta: 'Укрпошта', courier: 'Курьером магазина', any: 'Удобный способ на выбор',
    cod: 'наложенный платёж', online: 'онлайн', requisites: 'по реквизитам',
  },
} satisfies Record<Locale, Record<string, string>>

export function deliveryPromise(locale: Locale, delivery: Codes): string {
  const w = WORDS[locale]
  const has = (code: string) => delivery.some((m) => m.code === code)
  const carriers = [hasNovaPoshta(delivery) && w.np, has('ukrposhta') && w.ukrposhta].filter(Boolean)
  if (carriers.length > 0) return `${carriers.join(` ${w.and} `)} ${w.everywhere}`
  return has('courier') ? w.courier : w.any
}

export function paymentPromise(locale: Locale, payment: Codes): string {
  const w = WORDS[locale]
  const ways = (['cod', 'requisites', 'online'] as const).filter((code) => payment.some((m) => m.code === code)).map((code) => w[code])
  if (ways.length === 0) return w.any
  const text = [ways.slice(0, -1).join(', '), ways.at(-1)].filter(Boolean).join(` ${w.or} `)
  return text[0].toUpperCase() + text.slice(1)
}

const BENEFITS: Record<Locale, { title: string; text: string }[]> = {
  uk: [
    { title: 'Швидка доставка', text: '' },
    { title: 'Гарантія якості', text: 'Обмін і повернення протягом 14 днів' },
    { title: 'Зручна оплата', text: '' },
    { title: 'Підтримка', text: 'Допоможемо з вибором і замовленням' },
  ],
  ru: [
    { title: 'Быстрая доставка', text: '' },
    { title: 'Гарантия качества', text: 'Обмен и возврат в течение 14 дней' },
    { title: 'Удобная оплата', text: '' },
    { title: 'Поддержка', text: 'Поможем с выбором и заказом' },
  ],
}

/** Texts the program itself put into the settings, also in old versions: not the words of the owner. */
const STOCK_TEXTS = new Set([
  'Нова Пошта по всій Україні', 'Нова Пошта та Укрпошта по всій Україні', 'Накладений платіж або за реквізитами', 'Накладений платіж або онлайн',
  'Нова Пошта по всей Украине', 'Нова Пошта и Укрпошта по всей Украине', 'Наложенный платёж или по реквизитам', 'Наложенный платёж или онлайн',
  'Офіційна гарантія на всі товари', 'Підтримка 24/7', "Завжди на зв'язку та готові допомогти",
  'Официальная гарантия на все товары', 'Поддержка 24/7', 'Всегда на связи и готовы помочь',
])
const ownWords = (typed: string | undefined) => {
  const text = typed?.trim() ?? ''
  return STOCK_TEXTS.has(text) ? '' : text
}

export function shopBenefits(
  locale: Locale,
  own: HomeBenefitItem[] | undefined,
  delivery: Codes,
  payment: Codes,
): { title: string; text: string; iconUrl: string }[] {
  return BENEFITS[locale].map((b, i) => ({
    title: ownWords(own?.[i]?.title) || b.title,
    text: ownWords(own?.[i]?.text) || b.text || (i === 0 ? deliveryPromise(locale, delivery) : paymentPromise(locale, payment)),
    iconUrl: own?.[i]?.iconUrl?.trim() || '',
  }))
}

/** Built-in slides about Nova Poshta or about paying on delivery leave when the shop does not offer it. */
export function honestSlides<T extends { title: string }>(slides: T[], delivery: Codes, payment: Codes): T[] {
  const has = (code: string) => payment.some((m) => m.code === code)
  return slides.filter(({ title }) => {
    if (title === 'Нова Пошта по всій Україні' || title === 'Новая Почта по всей Украине') return hasNovaPoshta(delivery)
    if (title === 'Оплата при отриманні або за реквізитами' || title === 'Оплата при получении или по реквизитам') return has('cod') && has('requisites')
    return true
  })
}
