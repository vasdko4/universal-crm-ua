'use client'

import { useRef, useState } from 'react'
import { Download, Save, Trash2, Upload } from 'lucide-react'
import { deleteDesignTemplate, getDesignTemplate, saveDesignTemplate } from '@/app/actions/design'
import { PlansBox } from '@/components/design/plans-box'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { toast } from '@/lib/admin-toast'
import { normalizeDesign, type DesignConfig } from '@/lib/design/config'
import type { DesignPlan } from '@/lib/design/plans'
import type { DesignVersion, OwnTemplate } from '@/lib/design/store'
import { useAdminTransition } from '@/lib/hooks/use-admin-transition'
import { useAdminI18n } from '@/lib/i18n/admin/context'
import { getTemplate, type TemplateId } from '@/lib/shop/templates'

/** Own templates, a design file and the published versions. */
export function TemplatesTab({ config, template, initial, plans, versions, disabled, busy, onOpen, onPlans, onVersion }: {
  config: DesignConfig
  template: TemplateId
  initial: OwnTemplate[]
  plans: DesignPlan[]
  versions: DesignVersion[]
  disabled: boolean
  busy: boolean
  onOpen: (config: DesignConfig) => void
  onPlans: (plans: DesignPlan[]) => void
  onVersion: (id: number) => void
}) {
  const { dict, locale } = useAdminI18n()
  const t = dict.design
  const [list, setList] = useState(initial)
  const [name, setName] = useState('')
  const [working, run] = useAdminTransition()
  const fileRef = useRef<HTMLInputElement>(null)
  const when = (at: string) => new Date(at).toLocaleString(locale === 'ru' ? 'ru-RU' : 'uk-UA', { timeZone: 'Europe/Kyiv', dateStyle: 'medium', timeStyle: 'short' })
  const locked = disabled || busy || working

  const save = (id: number | null, title: string) =>
    run(async () => {
      const res = await saveDesignTemplate({ id, name: title, config: { ...config, template } })
      setList(res.templates)
      if (!res.ok) return void toast.error(t.templateNotSaved)
      setName('')
      toast.success(t.templateSaved)
    })
  const open = (id: number) =>
    run(async () => {
      const saved = await getDesignTemplate(id)
      if (!saved) return void toast.error(t.templateNotSaved)
      onOpen(saved)
      toast.success(t.templateOpened)
    })
  const remove = (own: OwnTemplate) => {
    if (window.confirm(`${t.templateDelete}: ${own.name}?`)) run(async () => setList(await deleteDesignTemplate(own.id)))
  }

  const download = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify({ ...config, template }, null, 2)], { type: 'application/json' }))
    Object.assign(document.createElement('a'), { href: url, download: 'design.json' }).click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  const readFile = async (file: File | undefined) => {
    if (!file) return
    try {
      const raw: unknown = JSON.parse(await file.text())
      if (typeof raw !== 'object' || raw === null || !('themes' in raw)) throw new Error()
      onOpen(normalizeDesign(raw))
      toast.success(t.fileOpened)
    } catch {
      toast.error(t.fileBad)
    }
    if (fileRef.current) fileRef.current.value = ''
  }

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-3">
        <h3 className="text-sm font-semibold text-foreground">{t.ownTemplates}</h3>
        <p className="text-xs leading-snug text-muted-foreground">{t.ownTemplatesHint}</p>
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (name.trim()) save(null, name) }}>
          <Input aria-label={t.templateName} placeholder={t.templateName} maxLength={80} disabled={locked} value={name} onChange={(e) => setName(e.target.value)} />
          <Button type="submit" disabled={locked || !name.trim()}><Save className="size-4" /> {t.templateSave}</Button>
        </form>
        <ul className="flex flex-col gap-2">
          {list.map((own) => {
            const base = getTemplate(own.base)
            return (
              <li key={own.id} className="flex flex-col gap-2 rounded-lg border border-border bg-card p-3">
                <div className="flex items-center gap-2">
                  <span className="flex overflow-hidden rounded border border-border" aria-hidden="true">{own.colors.map((c, i) => <span key={i} className="h-8 w-3" style={{ backgroundColor: c }} />)}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{own.name}</span>
                    <span className="block truncate text-xs text-muted-foreground">{locale === 'ru' ? base.nameRu : base.name}, {when(own.at)}</span>
                  </span>
                  <Button type="button" variant="ghost" size="icon" className="size-8" disabled={locked} aria-label={`${t.templateDelete}: ${own.name}`} onClick={() => remove(own)}><Trash2 className="size-4" /></Button>
                </div>
                <div className="flex gap-2">
                  <Button type="button" size="sm" variant="outline" disabled={locked} onClick={() => open(own.id)}>{t.open}</Button>
                  <Button type="button" size="sm" variant="ghost" disabled={locked} onClick={() => window.confirm(`${t.templateOverwrite}: ${own.name}?`) && save(own.id, own.name)}>{t.templateOverwrite}</Button>
                </div>
              </li>
            )
          })}
        </ul>
      </section>

      <PlansBox config={{ ...config, template }} plans={plans} disabled={locked} onPlans={onPlans} onOpen={onOpen} />

      <section className="flex flex-col gap-2 border-t border-border pt-4">
        <p className="text-sm text-muted-foreground">{t.fileHint}</p>
        <div className="flex gap-2">
          <Button type="button" variant="outline" size="sm" onClick={download}><Download className="size-4" /> {t.download}</Button>
          <Button type="button" variant="outline" size="sm" disabled={disabled} onClick={() => fileRef.current?.click()}><Upload className="size-4" /> {t.upload}</Button>
          <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => void readFile(e.target.files?.[0])} />
        </div>
      </section>

      <section className="flex flex-col gap-3 border-t border-border pt-4">
        <h3 className="text-sm font-semibold text-foreground">{t.tabVersions}</h3>
        <p className="text-xs leading-snug text-muted-foreground">{t.versionsHint}</p>
        <ul className="flex flex-col gap-2">
          {versions.map((v) => (
            <li key={v.id} className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-sm">
              <span className="min-w-0 flex-1">
                <span className="block font-medium">{when(v.at)}</span>
                <span className="block truncate text-xs text-muted-foreground">{v.live ? t.onSite : v.author ?? t.beforeConstructor}</span>
              </span>
              {!v.live && <Button type="button" variant="outline" size="sm" disabled={locked} onClick={() => onVersion(v.id)}>{t.open}</Button>}
            </li>
          ))}
          {versions.length === 0 && <li className="text-sm text-muted-foreground">{t.noVersions}</li>}
        </ul>
      </section>
    </div>
  )
}
