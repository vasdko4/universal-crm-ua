import { contrast, inkOn, isDark, luminance, mix, readable, toHex } from '@/lib/design/color'
import { extraCss, FOOTER, HEADER, MOBILE, TABLET, WHEEL } from '@/lib/design/theme-extra'
import { cleanValues, defaultValue, sameValue, type Field, type Option, type Values } from '@/lib/design/fields'
import { isDarkTemplate, type TemplateFont, type TemplatePreset } from '@/lib/shop/templates'
import { templateLayout, type CardLayout, type HeaderLayout, type HeroLayout, type TemplateLayout } from '@/lib/shop/template-layouts'

/**
 * Look of a template changed by the owner. Every field has an "as in the
 * template" value, so an untouched theme adds no CSS at all.
 */

const ASIS = ['', ['Як у шаблоні', 'Как в шаблоне']] as const satisfies Option

const FONTS: readonly (readonly [TemplateFont, string])[] = [
  ['manrope', 'Manrope'], ['golos', 'Golos Text'], ['onest', 'Onest'], ['rubik', 'Rubik'], ['nunito', 'Nunito'],
  ['jost', 'Jost'], ['comfortaa', 'Comfortaa'], ['unbounded', 'Unbounded'], ['oswald', 'Oswald'], ['russo', 'Russo One'],
  ['tenor', 'Tenor Sans'], ['bitter', 'Bitter'], ['lora', 'Lora'], ['literata', 'Literata'],
  ['playfair', 'Playfair Display'], ['cormorant', 'Cormorant'],
]
const fontOptions: readonly Option[] = [ASIS, ...FONTS.map(([id, name]): Option => [id, [name, name]])]

const HEADERS: readonly (readonly [HeaderLayout, ...Option[1]])[] = [
  ['inline', 'Усе в один рядок', 'Всё в одну строку'],
  ['float', 'Плаваюча картка', 'Парящая карточка'],
  ['split', 'Логотип у центрі, один рядок', 'Логотип в центре, одна строка'],
  ['center', 'Логотип у центрі, меню знизу', 'Логотип в центре, меню снизу'],
  ['stack', 'Широкий пошук і рядок категорій', 'Широкий поиск и строка категорий'],
  ['band', 'Кольорова стрічка меню', 'Цветная лента меню'],
]
const HEROES: readonly (readonly [HeroLayout, ...Option[1]])[] = [
  ['split', 'Текст і фото поруч', 'Текст и фото рядом'],
  ['panel', 'Кольорова панель', 'Цветная панель'],
  ['bento', 'Плитки-бенто', 'Плитки-бенто'],
  ['poster', 'Плакат', 'Плакат'],
  ['market', 'Категорії та банер', 'Категории и баннер'],
  ['arches', 'Арки', 'Арки'],
  ['type', 'Великий заголовок', 'Крупный заголовок'],
  ['stage', 'Товар на сцені', 'Товар на сцене'],
  ['lineup', 'Ряд товарів', 'Ряд товаров'],
  ['mosaic', 'Мозаїка', 'Мозаика'],
  ['showcase', 'Вітрина одного товару', 'Витрина одного товара'],
  ['index', 'Список категорій', 'Список категорий'],
  ['finder', 'Пошук і категорії', 'Поиск и категории'],
  ['fan', 'Віяло фото', 'Веер фото'],
  ['room', 'Велике фото інтер’єру', 'Большое фото интерьера'],
]
const CARDS: readonly (readonly [CardLayout, ...Option[1]])[] = [
  ['base', 'Звичайна', 'Обычная'],
  ['quick', 'Швидка кнопка поруч із ціною', 'Быстрая кнопка рядом с ценой'],
  ['center', 'Без рамки, по центру', 'Без рамки, по центру'],
  ['framed', 'У рамці', 'В рамке'],
  ['tint', 'На кольоровій підкладці', 'На цветной подложке'],
  ['room', 'Широке фото без рамки', 'Широкое фото без рамки'],
]
const options = (list: readonly (readonly [string, string, string])[]): readonly Option[] => [
  ASIS,
  ...list.map(([id, uk, ru]): Option => [id, [uk, ru]]),
]

const COLORS: Field[] = [
  { key: 'primary', kind: 'color', label: ['Основний: кнопки та посилання', 'Основной: кнопки и ссылки'] },
  { key: 'background', kind: 'color', label: ['Фон сторінки', 'Фон страницы'] },
  { key: 'card', kind: 'color', label: ['Фон карток', 'Фон карточек'] },
  { key: 'text', kind: 'color', label: ['Текст', 'Текст'] },
  { key: 'deep', kind: 'color', label: ['Темні поверхні: футер, стрічка меню', 'Тёмные поверхности: подвал, лента меню'] },
  { key: 'pop', kind: 'color', label: ['Акцент: значки та виділення', 'Акцент: значки и выделение'] },
]
const TYPE: Field[] = [
  { key: 'displayFont', kind: 'select', label: ['Шрифт заголовків', 'Шрифт заголовков'], options: fontOptions, fonts: true },
  { key: 'textFont', kind: 'select', label: ['Шрифт тексту', 'Шрифт текста'], options: fontOptions, fonts: true },
  { key: 'titleScale', kind: 'number', label: ['Розмір заголовків', 'Размер заголовков'], min: 70, max: 140, step: 5, def: 100, unit: '%' },
  { key: 'textScale', kind: 'number', label: ['Розмір усього тексту', 'Размер всего текста'], min: 90, max: 120, step: 5, def: 100, unit: '%' },
  {
    key: 'titleCase', kind: 'select', label: ['Заголовки літерами', 'Заголовки буквами'],
    options: [ASIS, ['upper', ['ВЕЛИКІ', 'ЗАГЛАВНЫЕ']], ['normal', ['Звичайні', 'Обычные']]],
  },
]
const SHAPES: Field[] = [
  { key: 'radius', kind: 'number', label: ['Заокруглення', 'Скругление'], min: -1, max: 32, def: -1, unit: 'px', asis: true },
  {
    key: 'buttons', kind: 'select', label: ['Форма кнопок', 'Форма кнопок'],
    options: [ASIS, ['square', ['Прямі кути', 'Прямые углы']], ['round', ['Заокруглені', 'Скруглённые']], ['pill', ['Овальні', 'Овальные']]],
  },
  {
    key: 'shadow', kind: 'select', label: ['Тінь карток', 'Тень карточек'],
    options: [ASIS, ['none', ['Без тіні', 'Без тени']], ['soft', ['Легка', 'Лёгкая']], ['strong', ['Помітна', 'Заметная']]],
  },
  {
    key: 'pattern', kind: 'select', label: ['Візерунок фону', 'Узор фона'],
    options: [ASIS, ['dots', ['Крапки', 'Точки']], ['grid', ['Клітинка', 'Клетка']], ['lines', ['Діагональ', 'Диагональ']], ['glow', ['Кольорове світіння', 'Цветное свечение']]],
  },
]
const LAYOUT: Field[] = [
  { key: 'header', kind: 'select', label: ['Шапка', 'Шапка'], options: options(HEADERS) },
  { key: 'hero', kind: 'select', label: ['Перший екран', 'Первый экран'], options: options(HEROES) },
  {
    key: 'width', kind: 'select', label: ['Ширина сайту', 'Ширина сайта'],
    options: [ASIS, ['68rem', ['Вузька', 'Узкая']], ['80rem', ['Звичайна', 'Обычная']], ['92rem', ['Широка', 'Широкая']], ['110rem', ['На весь екран', 'На весь экран']]],
  },
  {
    key: 'spacing', kind: 'select', label: ['Відстань між блоками', 'Расстояние между блоками'],
    options: [ASIS, ['0.75', ['Щільно', 'Плотно']], ['2', ['Звичайна', 'Обычное']], ['4', ['Просторо', 'Просторно']], ['6', ['Дуже просторо', 'Очень просторно']]],
  },
  {
    key: 'reveal', kind: 'select', label: ['Поява блоків під час прокручування', 'Появление блоков при прокрутке'],
    options: [ASIS, ['fade', ['Плавно', 'Плавно']], ['up', ['Знизу', 'Снизу']], ['zoom', ['Наближення', 'Приближение']]],
  },
]
const CARD: Field[] = [
  { key: 'productCard', kind: 'select', label: ['Вигляд картки товару', 'Вид карточки товара'], options: options(CARDS) },
  { key: 'columns', kind: 'number', label: ['Товарів у ряд на комп’ютері', 'Товаров в ряд на компьютере'], min: 1, max: 6, def: 1, asis: true },
  {
    key: 'hover', kind: 'select', label: ['Наведення на картку', 'Наведение на карточку'],
    options: [ASIS, ['none', ['Без руху', 'Без движения']], ['lift', ['Піднімається', 'Поднимается']], ['glow', ['Кольорова рамка', 'Цветная рамка']]],
  },
  { key: 'hideOneClick', kind: 'switch', label: ['Сховати «Купити в 1 клік»', 'Скрыть «Купить в 1 клик»'] },
  { key: 'hideStock', kind: 'switch', label: ['Сховати рядок наявності', 'Скрыть строку наличия'] },
  { key: 'hideFavorite', kind: 'switch', label: ['Сховати сердечко', 'Скрыть сердечко'] },
  { key: 'hideBadges', kind: 'switch', label: ['Сховати значки знижок', 'Скрыть значки скидок'] },
]

export const THEME_GROUPS: readonly { id: string; label: [string, string]; fields: readonly Field[] }[] = [
  { id: 'colors', label: ['Кольори', 'Цвета'], fields: COLORS },
  { id: 'type', label: ['Шрифти', 'Шрифты'], fields: TYPE },
  { id: 'layout', label: ['Розташування', 'Расположение'], fields: LAYOUT },
  { id: 'shapes', label: ['Форма і фон', 'Форма и фон'], fields: SHAPES },
  { id: 'card', label: ['Картка товару', 'Карточка товара'], fields: CARD },
  { id: 'header', label: ['Шапка', 'Шапка'], fields: HEADER },
  { id: 'footer', label: ['Футер', 'Подвал'], fields: FOOTER },
  { id: 'mobile', label: ['Телефон', 'Телефон'], fields: MOBILE },
  { id: 'tablet', label: ['Планшет', 'Планшет'], fields: TABLET },
  { id: 'wheel', label: ['Рулетка', 'Рулетка'], fields: WHEEL },
]
const THEME_FIELDS = THEME_GROUPS.flatMap((g) => g.fields)

/** The classic template has its own header, banner and card, and no painted surfaces. */
const NOT_FOR_CLASSIC = new Set(['header', 'hero', 'productCard', 'deep', 'pop', 'titleScale', 'mbTitle', 'tbTitle', 'mbNoBrand', 'hdNoCats'])
/** The other templates always have a row with the logo on a phone. */
const ONLY_CLASSIC = new Set(['mbBrand'])
export const themeFieldsFor = (templateId: string, fields: readonly Field[]) =>
  fields.filter((f) => !(templateId === 'classic' ? NOT_FOR_CLASSIC : ONLY_CLASSIC).has(f.key))

/** Only what the owner changed: everything else keeps following the template. */
export function normalizeTheme(raw: unknown): Values {
  const clean = cleanValues(THEME_FIELDS, raw)
  return Object.fromEntries(THEME_FIELDS.filter((f) => !sameValue(clean[f.key], defaultValue(f))).map((f) => [f.key, clean[f.key]]))
}

const color = (theme: Values, key: string) => (typeof theme[key] === 'string' && theme[key] ? (theme[key] as string) : null)

export type Palette = Record<string, string>

/** Colours for what lies outside the page (browser bar, installed app): plain #rrggbb. */
export function themeColors(template: TemplatePreset, theme: Values): { background: string; primary: string } {
  const own = themePalette(template, theme)
  return { background: toHex(own.background ?? template.swatches.bg), primary: toHex(own.primary ?? template.swatches.primary) }
}

/**
 * CSS variables for the chosen colours. The owner picks up to six; the rest is
 * derived, and a colour that could not be read on its surface is moved until it
 * can (WCAG AA, tested for every template).
 */
export function themePalette(template: TemplatePreset, theme: Values): Palette {
  const own = (key: string) => color(theme, key)
  const vars: Palette = {}
  let bg = toHex(template.swatches.bg)
  let card = toHex(template.swatches.card)
  const surfaces = [bg, card]

  if (own('background') || own('card') || own('text')) {
    bg = own('background') ?? bg
    // A card of the template on a page of the opposite brightness would be a hole.
    card = own('card') ?? (own('background') ? mix(bg, '#ffffff', isDark(bg) ? 0.06 : 0.7) : card)
    if (isDark(card) !== isDark(bg)) card = mix(bg, card, 0.08)
    const text = readable(own('text') ?? inkOn(bg), [bg, card], 7)
    // On a page of middle brightness a shade towards the text would eat its contrast.
    const soft = contrast(text, bg) >= 7 ? mix(bg, text, 0.06) : mix(bg, inkOn(text), 0.1)
    const border = mix(bg, text, 0.15)
    Object.assign(vars, {
      background: bg, foreground: text,
      card, 'card-foreground': text,
      popover: card, 'popover-foreground': text,
      secondary: soft, 'secondary-foreground': text,
      muted: soft, 'muted-foreground': readable(mix(text, bg, 0.35), [bg, card, soft]),
      border, input: border,
    })
    const danger = readable(isDark(bg) ? '#f87171' : '#c81e1e', [bg, card])
    Object.assign(vars, {
      destructive: danger, 'destructive-foreground': inkOn(danger),
      success: readable(isDark(bg) ? '#4ade80' : '#15803d', [bg, card]),
    })
    surfaces.splice(0, 2, bg, card, soft)
  }
  if (own('primary') || vars.background) {
    const primary = readable(own('primary') ?? template.swatches.primary, surfaces)
    const accent = mix(bg, primary, 0.1)
    Object.assign(vars, { primary, 'primary-foreground': inkOn(primary), ring: primary })
    if (vars.background) Object.assign(vars, { accent, 'accent-foreground': vars.foreground })
  }
  const deep = own('deep')
  if (deep) Object.assign(vars, { deep, 'deep-foreground': inkOn(deep) })
  if (own('pop') || deep) {
    // Links of the footer use the accent on the dark surface.
    const pop = readable(own('pop') ?? template.swatches.accent, [deep ?? DEEPEST])
    Object.assign(vars, { pop, 'pop-foreground': inkOn(pop) })
  }
  return vars
}
/** The lightest "deep" surface among the templates, when the owner has not set one. */
const DEEPEST = 'oklch(0.36 0.06 12)'

/** Chosen colours that had to be moved to stay readable: key → colour in use. */
export function adjustedColors(template: TemplatePreset, theme: Values): Record<string, string> {
  const palette = themePalette(template, theme)
  const used: Record<string, string | undefined> = {
    primary: palette.primary, card: palette.card, text: palette.foreground, pop: palette.pop,
  }
  const out: Record<string, string> = {}
  for (const [key, value] of Object.entries(used)) {
    const chosen = color(theme, key)
    if (chosen && value && chosen !== value) out[key] = value
  }
  return out
}

export function themeScheme(template: TemplatePreset, theme: Values): 'dark' | 'light' {
  const bg = themePalette(template, theme).background
  if (!bg) return isDarkTemplate(template) ? 'dark' : 'light'
  return luminance(bg) < 0.18 ? 'dark' : 'light'
}

/** Header, first screen and card: the owner's choice over the template's own. */
export function themeLayout(template: TemplatePreset, theme: Values): TemplateLayout | null {
  const own = templateLayout(template)
  if (!own) return null
  return {
    header: (theme.header as HeaderLayout) || own.header,
    hero: (theme.hero as HeroLayout) || own.hero,
    card: (theme.productCard as CardLayout) || own.card,
  }
}

/** Headline size on top of the one the font needs. */
export const themeMobileScale = (theme: Values) => (typeof theme.mbTitle === 'number' ? theme.mbTitle / 100 : 1)
export const themeTabletScale = (theme: Values) => (typeof theme.tbTitle === 'number' ? theme.tbTitle / 100 : null)
export const themeTitleScale = (theme: Values) => (typeof theme.titleScale === 'number' ? theme.titleScale / 100 : 1)

/** The template with the owner's fonts, for templateFontCss. Classic keeps the site font unless asked. */
export function themeTemplate(template: TemplatePreset, theme: Values): TemplatePreset {
  const display = (theme.displayFont as TemplateFont) || null
  const text = (theme.textFont as TemplateFont) || null
  if (!display && !text) return template
  const own = template.fonts
  return {
    ...template,
    fonts: {
      display: display ?? own?.display ?? text!,
      text: text ?? own?.text ?? display!,
    },
  }
}

const SHADOWS: Record<string, string> = {
  none: 'none',
  soft: '0 2px 10px rgb(0 0 0 / .07)',
  strong: '0 10px 30px rgb(0 0 0 / .16)',
}
const PATTERNS: Record<string, string> = {
  dots: 'radial-gradient(color-mix(in oklab,var(--foreground) 14%,transparent) 1px,transparent 1.5px) 0 0/22px 22px',
  grid: 'linear-gradient(color-mix(in oklab,var(--foreground) 7%,transparent) 1px,transparent 1px) 0 0/32px 32px,linear-gradient(90deg,color-mix(in oklab,var(--foreground) 7%,transparent) 1px,transparent 1px) 0 0/32px 32px',
  lines: 'repeating-linear-gradient(135deg,color-mix(in oklab,var(--foreground) 5%,transparent) 0 1px,transparent 1px 14px)',
  glow: 'radial-gradient(60rem 30rem at 0% 0%,color-mix(in oklab,var(--primary) 18%,transparent),transparent 70%),radial-gradient(50rem 30rem at 100% 20rem,color-mix(in oklab,var(--primary) 12%,transparent),transparent 70%)',
}
const BUTTONS: Record<string, string> = { square: '0px', round: '.75rem', pill: '999px' }

/**
 * CSS of the changed settings; empty when nothing was changed. Values come from
 * normalizeTheme (hex colours, numbers, known options), so nothing typed by a
 * person reaches the style sheet. The owner's own CSS is lib/design/code.ts.
 */
export function themeCss(template: TemplatePreset, theme: Values): string {
  const page = `[data-template='${template.id}'][data-template]`
  // Dialogs and the cart drawer render outside the shop wrapper.
  const body = `body:has(${page})`
  const rules: string[] = []
  const add = (selector: string, css: string) => css && rules.push(`${selector}{${css}}`)

  const vars = Object.entries(themePalette(template, theme)).map(([k, v]) => `--${k}:${v}`)
  if (vars.length) add(`${page},${body}`, [...vars, ...(vars[0].startsWith('--background') ? [`color-scheme:${themeScheme(template, theme)}`] : [])].join(';'))

  // Classic was never dark: its photo tiles must stay white like everywhere else.
  if (template.id === 'classic' && themeScheme(template, theme) === 'dark') add(`${page} .tpl-card-media`, 'background:#fff')

  if (typeof theme.radius === 'number') {
    const r = `${theme.radius / 16}rem`
    add(`${page},${body}`, `--radius:${r};--radius-sm:calc(${r}*.6);--radius-md:calc(${r}*.8);--radius-2xl:calc(${r}*1.15);--radius-3xl:calc(${r}*1.5)`)
  }
  const buttons = BUTTONS[String(theme.buttons)]
  if (buttons) {
    add(`${page},${body}`, `--btn-radius:${buttons}`)
    add(`${page} :is(.tpl-card-buy,.tpl-cta,.tpl-btn,.blk-btn)`, `border-radius:${buttons}`)
  }
  // The other templates read the fonts from their own style sheet.
  if (template.id === 'classic' && (theme.displayFont || theme.textFont)) {
    add(`${page},${body}`, 'font-family:var(--font-text),system-ui,sans-serif')
    add(`${page} :is(h1,h2)`, 'font-family:var(--font-display),sans-serif;font-weight:var(--display-weight);letter-spacing:var(--display-tracking)')
  }
  if (typeof theme.textScale === 'number') add(`html:has(${page})`, `font-size:${theme.textScale}%`)
  if (theme.titleCase) add(`${page} :is(h1,h2)`, `text-transform:${theme.titleCase === 'upper' ? 'uppercase' : 'none'}`)
  if (theme.width) add(page, `--container-7xl:${theme.width}`)
  if (theme.spacing) add(`${page} .tpl-section.tpl-section`, `padding-block:${Number(theme.spacing) * 0.6}rem`)
  if (theme.spacing) add(`@media(min-width:1024px){${page} .tpl-section.tpl-section`, `padding-block:${theme.spacing}rem}`)
  const pattern = PATTERNS[String(theme.pattern)]
  if (pattern) add(page, `background:${pattern},var(--background)`)

  const shadow = SHADOWS[String(theme.shadow)]
  if (shadow) add(`${page} :is(.tpl-card,.tpl-cat,.tpl-deal,.blk-card)`, `box-shadow:${shadow}`)
  if (theme.hover === 'none') add(`${page} .tpl-card:hover`, 'translate:none')
  if (theme.hover === 'lift') add(`${page} .tpl-card:hover`, 'translate:0 -6px')
  if (theme.hover === 'glow') add(`${page} .tpl-card:hover`, 'translate:none;box-shadow:0 0 0 2px var(--primary)')

  const hidden = [
    theme.hideOneClick && '.tpl-card-oneclick',
    theme.hideStock && '.tpl-card-stock',
    theme.hideFavorite && '.tpl-card-fav',
    theme.hideBadges && '.tpl-card-badges',
  ].filter(Boolean)
  if (hidden.length) add(`${page} .tpl-card :is(${hidden.join(',')})`, 'display:none')

  const grid = `${page} :is(.product-grid,.grid:has(>.tpl-card))`
  const columns = (n: number) => `grid-template-columns:repeat(${n},minmax(0,1fr))`
  if (theme.mobileColumns) add(`@media(max-width:639.98px){${grid}`, `${columns(Number(theme.mobileColumns))}}`)
  if (typeof theme.columns === 'number') add(`@media(min-width:1024px){${grid}`, `${columns(Math.max(2, theme.columns))}}`)
  return rules.join('') + extraCss(page, body, theme)
}
