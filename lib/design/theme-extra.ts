import { inkOn } from '@/lib/design/color'
import type { Field, Option, Values } from '@/lib/design/fields'
import {
  WHEEL_ICON_NAMES, type WheelHub, type WheelIcon, type WheelLook, type WheelPaint, type WheelPointer, type WheelRim,
} from '@/lib/shop/wheel-looks'

/** Header, footer, phone and wheel: the part of a theme beyond colours, fonts and shapes. */

const ASIS = ['', ['Як у шаблоні', 'Как в шаблоне']] as const satisfies Option
const hide = (key: string, uk: string, ru: string): Field => ({ key, kind: 'switch', label: [`Сховати ${uk}`, `Скрыть ${ru}`] })

export const HEADER: Field[] = [
  {
    key: 'hdOrder', kind: 'select', label: ['Порядок у шапці', 'Порядок в шапке'],
    hint: ['Для шапок, де логотип зліва', 'Для шапок, где логотип слева'],
    options: [
      ASIS,
      ['search', ['Логотип, пошук, каталог', 'Логотип, поиск, каталог']],
      ['catalog', ['Каталог, логотип, пошук', 'Каталог, логотип, поиск']],
      ['find', ['Пошук, логотип, каталог', 'Поиск, логотип, каталог']],
    ],
  },
  { key: 'hdLogo', kind: 'number', label: ['Розмір логотипа', 'Размер логотипа'], min: 70, max: 180, step: 5, def: 100, unit: '%' },
  {
    key: 'hdFixed', kind: 'select', label: ['Під час прокручування', 'При прокрутке'],
    options: [ASIS, ['off', ['Шапка їде разом зі сторінкою', 'Шапка уезжает со страницей']]],
  },
  {
    key: 'hdNote', kind: 'text', label: ['Фраза у верхньому рядку', 'Фраза в верхней строке'], max: 80,
    hint: ['Замість «Доставка по Україні»', 'Вместо «Доставка по Украине»'],
  },
  hide('hdNoTop', 'верхній рядок', 'верхнюю строку'),
  hide('hdNoPhone', 'телефон', 'телефон'),
  hide('hdNoHours', 'графік', 'график'),
  hide('hdNoNote', 'фразу', 'фразу'),
  hide('hdNoLang', 'вибір мови', 'выбор языка'),
  hide('hdNoCatalog', 'кнопку каталогу', 'кнопку каталога'),
  hide('hdNoCats', 'категорії в меню', 'категории в меню'),
  hide('hdNoFav', '«Обране»', '«Избранное»'),
  hide('hdNoAccount', 'вхід до кабінету', 'вход в кабинет'),
]

export const FOOTER: Field[] = [
  { key: 'ftText', kind: 'text', label: ['Текст про магазин', 'Текст о магазине'], max: 400, lines: 3, hint: ['Порожньо: стандартний текст', 'Пусто: стандартный текст'] },
  hide('ftNoTrust', 'рядок переваг', 'строку преимуществ'),
  hide('ftNoCats', 'категорії', 'категории'),
  hide('ftNoPay', 'способи оплати', 'способы оплаты'),
]

export const MOBILE: Field[] = [
  { key: 'mbTitle', kind: 'number', label: ['Розмір заголовків', 'Размер заголовков'], min: 60, max: 140, step: 5, def: 100, unit: '%' },
  { key: 'mbText', kind: 'number', label: ['Розмір усього тексту', 'Размер всего текста'], min: 90, max: 125, step: 5, def: 100, unit: '%' },
  {
    key: 'mbSpacing', kind: 'select', label: ['Відстань між блоками', 'Расстояние между блоками'],
    options: [ASIS, ['0.5', ['Щільно', 'Плотно']], ['1.25', ['Звичайна', 'Обычное']], ['2.25', ['Просторо', 'Просторно']]],
  },
  {
    key: 'mobileColumns', kind: 'select', label: ['Товарів у ряд', 'Товаров в ряд'],
    options: [ASIS, ['1', ['Один', 'Один']], ['2', ['Два', 'Два']]],
  },
  {
    key: 'mbBar', kind: 'select', label: ['Нижнє меню', 'Нижнее меню'],
    options: [ASIS, ['icons', ['Лише значки', 'Только значки']], ['primary', ['Основний колір', 'Основной цвет']], ['dark', ['Темне', 'Тёмное']]],
  },
  {
    key: 'mbSearch', kind: 'select', label: ['Пошук угорі', 'Поиск вверху'],
    options: [ASIS, ['scroll', ['Їде разом зі сторінкою', 'Уезжает со страницей']]],
  },
  { key: 'mbWide', kind: 'switch', label: ['Кнопки блоків на всю ширину', 'Кнопки блоков на всю ширину'] },
  { key: 'mbBrand', kind: 'switch', label: ['Логотип над пошуком', 'Логотип над поиском'] },
  hide('mbNoBrand', 'рядок із логотипом', 'строку с логотипом'),
  hide('mbNoFav', '«Обране» в нижньому меню', '«Избранное» в нижнем меню'),
  hide('mbNoOneClick', '«Купити в 1 клік»', '«Купить в 1 клик»'),
  hide('mbNoStock', 'рядок наявності', 'строку наличия'),
  hide('mbNoContact', 'кнопку зв’язку', 'кнопку связи'),
  hide('mbNoTrust', 'переваги у футері', 'преимущества в подвале'),
]

/** Between a phone and a computer. What is not set follows the phone settings. */
export const TABLET: Field[] = [
  { key: 'tbTitle', kind: 'number', label: ['Розмір заголовків', 'Размер заголовков'], min: 55, max: 140, step: 5, def: 55, unit: '%', asis: true },
  { key: 'tbText', kind: 'number', label: ['Розмір усього тексту', 'Размер всего текста'], min: 85, max: 125, step: 5, def: 85, unit: '%', asis: true },
  {
    key: 'tbColumns', kind: 'select', label: ['Товарів у ряд', 'Товаров в ряд'],
    options: [ASIS, ['2', ['Два', 'Два']], ['3', ['Три', 'Три']], ['4', ['Чотири', 'Четыре']]],
  },
  {
    key: 'tbSpacing', kind: 'select', label: ['Відстань між блоками', 'Расстояние между блоками'],
    options: [ASIS, ['0.75', ['Щільно', 'Плотно']], ['1.75', ['Звичайна', 'Обычное']], ['3', ['Просторо', 'Просторно']]],
  },
  {
    key: 'tbButtons', kind: 'select', label: ['Кнопки блоків', 'Кнопки блоков'],
    options: [ASIS, ['wide', ['На всю ширину', 'На всю ширину']], ['auto', ['За розміром тексту', 'По размеру текста']]],
  },
  hide('tbNoOneClick', '«Купити в 1 клік»', '«Купить в 1 клик»'),
  hide('tbNoStock', 'рядок наявності', 'строку наличия'),
  hide('tbNoContact', 'кнопку зв’язку', 'кнопку связи'),
]

const RIMS: readonly (readonly [WheelRim, ...Option[1]])[] = [
  ['line', 'Тонка лінія', 'Тонкая линия'], ['solid', 'Суцільний', 'Сплошной'], ['bulbs', 'Лампочки', 'Лампочки'], ['beads', 'Намистини', 'Бусины'],
  ['ticks', 'Поділки', 'Деления'], ['dash', 'Пунктир', 'Пунктир'], ['petals', 'Пелюстки', 'Лепестки'], ['gear', 'Шестерня', 'Шестерня'],
]
const PAINTS: readonly (readonly [WheelPaint, ...Option[1]])[] = [
  ['duo', 'Основний і світлий', 'Основной и светлый'], ['pop', 'Основний і акцент', 'Основной и акцент'], ['trio', 'Три кольори', 'Три цвета'],
  ['deep', 'Темний і світлий', 'Тёмный и светлый'], ['night', 'Темний і основний', 'Тёмный и основной'], ['paper', 'Світлий', 'Светлый'],
]
const POINTERS: readonly (readonly [WheelPointer, ...Option[1]])[] = [
  ['drop', 'Крапля', 'Капля'], ['needle', 'Голка', 'Игла'], ['chevron', 'Кут', 'Угол'], ['flag', 'Прапорець', 'Флажок'],
  ['leaf', 'Листок', 'Листок'], ['wedge', 'Клин', 'Клин'], ['bar', 'Риска', 'Черта'],
]
const HUBS: readonly (readonly [WheelHub, ...Option[1]])[] = [
  ['circle', 'Коло', 'Круг'], ['ring', 'Кільце', 'Кольцо'], ['hexagon', 'Шестикутник', 'Шестиугольник'], ['square', 'Ромб', 'Ромб'],
]
const options = (list: readonly (readonly [string, string, string])[]): readonly Option[] => [ASIS, ...list.map(([id, uk, ru]): Option => [id, [uk, ru]])]
const sector = (n: number): Field => ({ key: `whColor${n}`, kind: 'color', label: [`Сектор: колір ${n}`, `Сектор: цвет ${n}`] })

export const WHEEL: Field[] = [
  { key: 'whRim', kind: 'select', label: ['Обід', 'Обод'], options: options(RIMS) },
  { key: 'whPaint', kind: 'select', label: ['Розфарбування', 'Раскраска'], options: options(PAINTS) },
  sector(1), sector(2), sector(3),
  { key: 'whIcon', kind: 'select', label: ['Емблема в центрі', 'Эмблема в центре'], options: options(Object.entries(WHEEL_ICON_NAMES).map(([id, [uk, ru]]) => [id, uk, ru])) },
  { key: 'whHub', kind: 'select', label: ['Форма центру', 'Форма центра'], options: options(HUBS) },
  { key: 'whPointer', kind: 'select', label: ['Стрілка', 'Стрелка'], options: options(POINTERS) },
]

/** The wheel of the template with the owner's choice on top. */
export function themeWheel(look: WheelLook, theme: Values): WheelLook {
  const colors = ['whColor1', 'whColor2', 'whColor3'].map((k) => theme[k]).filter((v): v is string => typeof v === 'string' && v !== '')
  return {
    ...look,
    rim: (theme.whRim as WheelRim) || look.rim,
    paint: (theme.whPaint as WheelPaint) || look.paint,
    icon: (theme.whIcon as WheelIcon) || look.icon,
    hub: (theme.whHub as WheelHub) || undefined,
    pointer: (theme.whPointer as WheelPointer) || undefined,
    colors: colors.length > 0 ? colors.map((fill) => ({ fill, text: inkOn(fill) })) : undefined,
  }
}

const ORDERS: Record<string, [logo: number, catalog: number, search: number]> = { search: [1, 3, 2], catalog: [2, 1, 3], find: [2, 3, 1] }

/** CSS of the fields above; `page` is the shop wrapper, `body` the page with it. */
export function extraCss(page: string, body: string, theme: Values): string {
  const rules: string[] = []
  const phone: string[] = []
  const gone = (key: string, selector: string, list = rules) => theme[key] === true && list.push(`${selector}{display:none}`)

  const order = ORDERS[String(theme.hdOrder)]
  if (order) {
    const [logo, catalog, search] = order
    rules.push(
      `${page} .hd-row>*{order:5}${page} .hd-row>.hd-logo{order:${logo}}${page} .hd-row>.hd-catalog{order:${catalog}}` +
      `${page} .hd-row>.hd-search{order:${search};margin-inline:0;flex:1 1 11rem;max-width:none}${page} .hd-row>.hd-actions{order:9}`,
    )
  }
  if (typeof theme.hdLogo === 'number') {
    const k = theme.hdLogo / 100
    rules.push(`${page} .hd-logo img{height:calc(2.25rem*${k});max-width:min(18rem,45vw)}${page} .hd-logo span{font-size:calc(1.375rem*${k})}`)
  }
  if (theme.hdFixed === 'off') rules.push(`${page} .hd-main{position:static}`)
  gone('hdNoTop', `${page} .hd-top.hd-top`)
  gone('hdNoPhone', `${page} .hd-phone`)
  gone('hdNoHours', `${page} .hd-hours`)
  gone('hdNoNote', `${page} .hd-note`)
  gone('hdNoLang', `${page} .hd-lang.hd-lang`)
  gone('hdNoCatalog', `${page} .hd-catalog.hd-catalog`)
  gone('hdNoFav', `${page} .hd-fav.hd-fav`)
  gone('hdNoAccount', `${page} .hd-account.hd-account`)
  gone('ftNoTrust', `${page} .tpl-footer-trust`)
  gone('ftNoPay', `${page} .ft-pay.ft-pay`)

  if (typeof theme.mbText === 'number') phone.push(`html:has(${page}){font-size:${theme.mbText}%}`)
  if (theme.mbSpacing) phone.push(`${page} .tpl-section.tpl-section{padding-block:${Number(theme.mbSpacing) * 0.8}rem}`)
  const bar = `${body} .tpl-bottom-nav.tpl-bottom-nav`
  if (theme.mbBar === 'icons') phone.push(`${bar} :is(a,button)>span:not(.relative){position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}`)
  const paint = { primary: ['var(--primary)', 'var(--primary-foreground)'], dark: ['var(--deep,#1d2330)', 'var(--deep-foreground,#fff)'] }[String(theme.mbBar)]
  if (paint) phone.push(`${bar}{background:${paint[0]};border-color:transparent}${bar} :is(a,button){background:none;color:${paint[1]}}${bar} .bg-primary{background:${paint[1]};color:${paint[0]}}`)
  if (theme.mbSearch === 'scroll') phone.push(`${page} .hd-main{position:static}`)
  if (theme.mbWide === true) phone.push(`${page} .blk-btn{width:100%}${page} .blk-actions{width:100%}`)
  if (theme.mbBrand === true) phone.push(`${page} .hd-brand.hd-brand{display:flex}`)
  gone('mbNoBrand', `${page} .tpl-header-mobile.tpl-header-mobile`, phone)
  gone('mbNoFav', `${bar} .mb-fav.mb-fav`, phone)
  gone('mbNoOneClick', `${page} .tpl-card .tpl-card-oneclick`, phone)
  gone('mbNoStock', `${page} .tpl-card .tpl-card-stock`, phone)
  gone('mbNoContact', `${body} .tpl-contact.tpl-contact`, phone)
  gone('mbNoTrust', `${page} .tpl-footer-trust`, phone)

  // After the phone rules: on a tablet both apply and the last one wins.
  const tablet: string[] = []
  if (typeof theme.tbText === 'number') tablet.push(`html:has(${page}){font-size:${theme.tbText}%}`)
  if (theme.tbColumns) tablet.push(`${page} :is(.product-grid,.grid:has(>.tpl-card)){grid-template-columns:repeat(${Number(theme.tbColumns)},minmax(0,1fr))}`)
  if (theme.tbSpacing) tablet.push(`${page} .tpl-section.tpl-section{padding-block:${Number(theme.tbSpacing)}rem}`)
  if (theme.tbButtons) tablet.push(`${page} :is(.blk-btn,.blk-actions){width:${theme.tbButtons === 'wide' ? '100%' : 'auto'}}`)
  gone('tbNoOneClick', `${page} .tpl-card .tpl-card-oneclick`, tablet)
  gone('tbNoStock', `${page} .tpl-card .tpl-card-stock`, tablet)
  gone('tbNoContact', `${body} .tpl-contact.tpl-contact`, tablet)
  const media = (query: string, list: string[]) => (list.length > 0 ? `@media${query}{${list.join('')}}` : '')
  return rules.join('') + media('(max-width:1023.98px)', phone) + media('(min-width:640px) and (max-width:1023.98px)', tablet)
}
