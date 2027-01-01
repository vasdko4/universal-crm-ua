'use client'

import { useState } from 'react'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import { codeProblem, MAX_CODE } from '@/lib/design/code'
import { normalizeDesign, type DesignConfig } from '@/lib/design/config'
import type { Values } from '@/lib/design/fields'
import { themeCss, themePalette } from '@/lib/design/theme'
import { useAdminI18n } from '@/lib/i18n/admin/context'
import type { TemplatePreset } from '@/lib/shop/templates'

const CLASSES = [
  'hd-main', 'hd-logo', 'hd-search', 'tpl-hero', 'tpl-headline', 'tpl-section', 'tpl-head', 'tpl-cat', 'tpl-card', 'tpl-card-media',
  'tpl-card-buy', 'tpl-btn-main', 'tpl-benefit', 'blk-btn', 'blk-card', 'blk-html', 'tpl-footer', 'tpl-bottom-nav',
]
const area = 'font-mono text-xs leading-relaxed'

/** Own CSS of the template, and the whole design as text. */
export function CodeForm({ template, theme, code, config, disabled, onCode, onConfig }: {
  template: TemplatePreset
  theme: Values
  code: string
  config: DesignConfig
  disabled: boolean
  onCode: (code: string) => void
  onConfig: (config: DesignConfig) => void
}) {
  const t = useAdminI18n().dict.design
  const [json, setJson] = useState<string | null>(null)
  const [broken, setBroken] = useState(false)
  const problem = codeProblem(code)
  const problems = { braces: t.codeBraces, import: t.codeImport, outside: t.codeOutside }
  const names = ['background', 'foreground', 'card', 'primary', 'primary-foreground', 'border', 'radius', ...(template.id === 'classic' ? [] : ['deep', 'pop'])]
  const example = `/* ${t.codeExampleNote} */\n.tpl-card {\n  border: 2px solid var(--primary);\n}\n@media (max-width: 640px) {\n  .tpl-head h2 {\n    text-align: center;\n  }\n}\n`
  const current = JSON.stringify({ ...config, template: template.id }, null, 2)

  const apply = () => {
    try {
      const raw: unknown = JSON.parse(json ?? current)
      if (typeof raw !== 'object' || raw === null || !('themes' in raw)) throw new Error()
      onConfig(normalizeDesign(raw))
      setJson(null)
      setBroken(false)
    } catch {
      setBroken(true)
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <section className="flex flex-col gap-2">
        <h3 className="text-sm font-semibold text-foreground">{t.codeTitle}</h3>
        <p className="text-xs leading-snug text-muted-foreground">{t.codeHint}</p>
        <Textarea aria-label={t.codeTitle} className={area} rows={16} spellCheck={false} maxLength={MAX_CODE} disabled={disabled} value={code} onChange={(e) => onCode(e.target.value)} placeholder=".tpl-card { … }" />
        {problem && <p role="alert" className="rounded-md bg-destructive/10 p-2 text-xs text-destructive">{problems[problem]}</p>}
        {!code && !disabled && <Button type="button" variant="outline" size="sm" className="self-start" onClick={() => onCode(example)}>{t.codeExample}</Button>}
      </section>

      <details className="rounded-lg border border-border">
        <summary className="cursor-pointer px-3 py-2.5 text-sm font-semibold">{t.codeNames}</summary>
        <div className="flex flex-col gap-3 border-t border-border p-3">
          <div className="flex flex-wrap gap-1">{CLASSES.map((c) => <code key={c} className="rounded bg-muted px-1.5 py-0.5 text-xs">.{c}</code>)}</div>
          <div className="flex flex-wrap gap-1">{names.map((c) => <code key={c} className="rounded bg-muted px-1.5 py-0.5 text-xs">var(--{c})</code>)}</div>
        </div>
      </details>

      <details className="rounded-lg border border-border">
        <summary className="cursor-pointer px-3 py-2.5 text-sm font-semibold">{t.codeMade}</summary>
        <div className="border-t border-border p-3">
          <Textarea readOnly aria-label={t.codeMade} className={area} rows={10} value={themeCss(template, theme).replaceAll('}', '}\n') || t.codeNothing} />
          <p className="mt-2 break-words font-mono text-xs text-muted-foreground">{Object.entries(themePalette(template, theme)).map(([k, v]) => `--${k}: ${v}`).join('; ')}</p>
        </div>
      </details>

      <details className="rounded-lg border border-border">
        <summary className="cursor-pointer px-3 py-2.5 text-sm font-semibold">{t.jsonTitle}</summary>
        <div className="flex flex-col gap-2 border-t border-border p-3">
          <p className="text-xs leading-snug text-muted-foreground">{t.jsonHint}</p>
          <Textarea aria-label={t.jsonTitle} className={area} rows={16} spellCheck={false} disabled={disabled} value={json ?? current} onChange={(e) => { setJson(e.target.value); setBroken(false) }} />
          {broken && <p role="alert" className="text-xs text-destructive">{t.jsonBad}</p>}
          <div className="flex gap-2">
            <Button type="button" size="sm" disabled={disabled || json === null} onClick={apply}>{t.apply}</Button>
            {json !== null && <Button type="button" size="sm" variant="ghost" onClick={() => { setJson(null); setBroken(false) }}>{t.cancel}</Button>}
          </div>
        </div>
      </details>
    </div>
  )
}
