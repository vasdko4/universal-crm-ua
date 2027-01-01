import { normalizeBlocks, type Block } from '@/lib/design/blocks'
import { cleanValues, inDates, type Field, type Values } from '@/lib/design/fields'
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

export type DesignConfig = {
  /** Template to switch on with this version; null = the one from the settings. */
  template: TemplateId | null
  /** Home page; null = as the template builds it. */
  blocks: Block[] | null
  /** Changes of the look, kept per template: another template starts clean. */
  themes: Partial<Record<TemplateId, Values>>
  bar: Values
}

export const EMPTY_DESIGN: DesignConfig = { template: null, blocks: null, themes: {}, bar: cleanValues(BAR_FIELDS, {}) }

/** The only way a stored or received design gets in: unknown parts are dropped. */
export function normalizeDesign(raw: unknown): DesignConfig {
  const source = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>
  const themes: DesignConfig['themes'] = {}
  for (const [id, theme] of Object.entries((source.themes as object | null) ?? {})) {
    const clean = isTemplateId(id) ? normalizeTheme(theme) : {}
    if (Object.keys(clean).length > 0) themes[id as TemplateId] = clean
  }
  const template = typeof source.template === 'string' && isTemplateId(source.template) ? (source.template as TemplateId) : null
  return {
    template,
    blocks: Array.isArray(source.blocks) ? normalizeBlocks(source.blocks) : null,
    themes,
    bar: cleanValues(BAR_FIELDS, source.bar),
  }
}

export const isBarShown = (bar: Values, now: Date) => bar.on === true && inDates(bar.from, bar.to, now)
