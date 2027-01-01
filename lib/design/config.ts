import { cleanCode } from '@/lib/design/code'
import { normalizePages } from '@/lib/design/pages'
import { normalizeBlocks, type Block } from '@/lib/design/blocks'
import { cleanValues, inDates, type Field, type Values } from '@/lib/design/fields'
import { SHOP_FIELDS } from '@/lib/design/shop-fields'
import { normalizeTheme } from '@/lib/design/theme'
import { isTemplateId, type TemplateId } from '@/lib/shop/templates'

/** Strip above the header, on every page of the shop. */
export const BAR_FIELDS: readonly Field[] = [
  { key: 'on', kind: 'switch', label: ['Показувати смугу', 'Показывать полосу'] },
  { key: 'text', kind: 'text', label: ['Текст', 'Текст'], max: 200 },
  { key: 'link', kind: 'link', label: ['Посилання', 'Ссылка'] },
  {
    key: 'tone', kind: 'select', label: ['Колір', 'Цвет'],
    options: [
      ['primary', ['Основний', 'Основной']], ['deep', ['Темний', 'Тёмный']], ['soft', ['Світлий', 'Светлый']], ['custom', ['Свій', 'Свой']],
    ],
  },
  { key: 'color', kind: 'color', label: ['Свій колір', 'Свой цвет'], when: (v) => v.tone === 'custom' },
  { key: 'moving', kind: 'switch', label: ['Рухомий текст', 'Бегущий текст'] },
  { key: 'from', kind: 'date', label: ['Показувати з', 'Показывать с'] },
  { key: 'to', kind: 'date', label: ['Показувати до', 'Показывать до'] },
]

/** A link of the main menu. */
export const MENU_FIELDS: readonly Field[] = [
  { key: 'title', kind: 'text', label: ['Назва', 'Название'], max: 40 },
  { key: 'link', kind: 'link', label: ['Посилання', 'Ссылка'] },
  { key: 'accent', kind: 'switch', label: ['Виділити кольором', 'Выделить цветом'] },
]
export const MAX_MENU = 12

export type DesignConfig = {
  /** The constructor is switched off: visitors see the template as it is. */
  off: boolean
  /** Template to switch on with this version; null = the one from the settings. */
  template: TemplateId | null
  /** Home page; null = as the template builds it. */
  blocks: Block[] | null
  /** Changes of the look, kept per template: another template starts clean. */
  themes: Partial<Record<TemplateId, Values>>
  bar: Values
  /** Own CSS, kept per template like the themes. */
  codes: Partial<Record<TemplateId, string>>
  /** Blocks around the content of other pages. */
  pages: Record<string, Block[]>
  /** Main menu; empty = the standard one. */
  menu: Values[]
  /** Insides of the product page, catalog, checkout, account and letters. */
  shop: Values
}

export const EMPTY_DESIGN: DesignConfig = {
  off: false, template: null, blocks: null, themes: {}, bar: cleanValues(BAR_FIELDS, {}), codes: {}, pages: {}, menu: [], shop: cleanValues(SHOP_FIELDS, {}),
}

/** The only way a stored or received design gets in: unknown parts are dropped. */
export function normalizeDesign(raw: unknown): DesignConfig {
  const source = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>
  const themes: DesignConfig['themes'] = {}
  for (const [id, theme] of Object.entries((source.themes as object | null) ?? {})) {
    const clean = isTemplateId(id) ? normalizeTheme(theme) : {}
    if (Object.keys(clean).length > 0) themes[id as TemplateId] = clean
  }
  const codes: DesignConfig['codes'] = {}
  for (const [id, code] of Object.entries((source.codes as object | null) ?? {})) {
    const clean = isTemplateId(id) ? cleanCode(code) : ''
    if (clean.trim()) codes[id as TemplateId] = clean
  }
  const template = typeof source.template === 'string' && isTemplateId(source.template) ? (source.template as TemplateId) : null
  return {
    off: source.off === true,
    template,
    blocks: Array.isArray(source.blocks) ? normalizeBlocks(source.blocks) : null,
    themes,
    bar: cleanValues(BAR_FIELDS, source.bar),
    codes,
    pages: normalizePages(source.pages),
    menu: Array.isArray(source.menu) ? source.menu.slice(0, MAX_MENU).map((m) => cleanValues(MENU_FIELDS, m)) : [],
    shop: cleanValues(SHOP_FIELDS, source.shop),
  }
}

export const isBarShown = (bar: Values, now: Date) => bar.on === true && inDates(bar.from, bar.to, now)
