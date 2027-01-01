'use client'

import { RotateCcw } from 'lucide-react'
import { FieldList } from '@/components/design/inputs'
import { Button } from '@/components/ui/button'
import type { Value, Values } from '@/lib/design/fields'
import { COLOR_SETS } from '@/lib/design/presets'
import { adjustedColors, normalizeTheme, THEME_GROUPS, themeFieldsFor } from '@/lib/design/theme'
import { useAdminI18n } from '@/lib/i18n/admin/context'
import { getTemplate, TEMPLATES, type TemplateId } from '@/lib/shop/templates'

/** Template and everything that can be changed on top of it. */
export function ThemeForm({ template, theme, disabled, onTemplate, onTheme }: {
  template: TemplateId
  theme: Values
  disabled: boolean
  onTemplate: (id: TemplateId) => void
  onTheme: (theme: Values, mark?: string) => void
}) {
  const { dict, locale } = useAdminI18n()
  const t = dict.design
  const lang = locale === 'ru' ? 1 : 0
  const preset = getTemplate(template)
  const moved = adjustedColors(preset, theme)
  const set = (key: string, value: Value) => onTheme(normalizeTheme({ ...theme, [key]: value }), `theme.${key}`)

  return (
    <div className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        {t.template}
        <select
          value={template} disabled={disabled} onChange={(e) => onTemplate(e.target.value as TemplateId)}
          className="h-9 rounded-md border border-input bg-background px-2.5 text-sm font-normal focus:outline-none focus:ring-2 focus:ring-ring"
        >
          {TEMPLATES.map((tpl) => <option key={tpl.id} value={tpl.id}>{lang ? tpl.nameRu : tpl.name}</option>)}
        </select>
        <span className="text-xs font-normal leading-snug text-muted-foreground">{t.templateHint}</span>
      </label>

      <div className="flex flex-col gap-2">
        <h3 className="text-sm font-semibold text-foreground">{t.colorSets}</h3>
        <div className="grid grid-cols-3 gap-2">
          {COLOR_SETS.map((s) => (
            <button
              key={s.id} type="button" disabled={disabled}
              onClick={() => onTheme(normalizeTheme({ ...theme, text: '', ...s.colors }))}
              className="overflow-hidden rounded-lg border border-border text-xs transition-colors hover:border-primary disabled:opacity-50"
            >
              <span className="flex h-7" aria-hidden="true">
                {['background', 'primary', 'deep', 'pop'].map((k) => <span key={k} className="flex-1" style={{ backgroundColor: s.colors[k] }} />)}
              </span>
              <span className="block truncate px-1 py-1">{s.label[lang]}</span>
            </button>
          ))}
        </div>
      </div>

      {THEME_GROUPS.map((group, i) => (
        <details key={group.id} open={i === 0} className="rounded-lg border border-border">
          <summary className="cursor-pointer px-3 py-2.5 text-sm font-semibold text-foreground">{group.label[lang]}</summary>
          <div className="flex flex-col gap-4 border-t border-border p-3">
            <FieldList fields={themeFieldsFor(template, group.fields)} values={theme} onChange={set} categories={[]} textLocale="uk" disabled={disabled} />
            {group.id === 'colors' && Object.keys(moved).length > 0 && (
              <p className="flex flex-wrap items-center gap-2 rounded-md bg-muted p-2.5 text-xs leading-snug text-muted-foreground">
                {t.adjusted}
                {Object.entries(moved).map(([key, hex]) => (
                  <span key={key} className="inline-flex items-center gap-1 font-mono">
                    <span className="size-3.5 rounded border border-border" style={{ backgroundColor: hex }} />{hex}
                  </span>
                ))}
              </p>
            )}
          </div>
        </details>
      ))}
      {Object.keys(theme).length > 0 && !disabled && (
        <Button type="button" variant="ghost" size="sm" onClick={() => onTheme({})}><RotateCcw className="size-4" /> {t.resetTheme}</Button>
      )}
    </div>
  )
}
