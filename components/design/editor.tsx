'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Check, CloudOff, Download, Loader2, Redo2, Rocket, Undo2, Upload } from 'lucide-react'
import { discardDesignDraft, openDesignVersion, publishDesignDraft, saveDesignDraft, type DesignAdminData } from '@/app/actions/design'
import { BlockForm } from '@/components/design/block-form'
import { BlockList } from '@/components/design/block-list'
import { FieldList } from '@/components/design/inputs'
import { PreviewPane } from '@/components/design/preview-pane'
import { ThemeForm } from '@/components/design/theme-form'
import { useHistory } from '@/components/design/use-history'
import { Button } from '@/components/ui/button'
import { toast } from '@/lib/admin-toast'
import { templateBlocks, type Block } from '@/lib/design/blocks'
import { BAR_FIELDS, normalizeDesign, type DesignConfig } from '@/lib/design/config'
import { themeLayout } from '@/lib/design/theme'
import { useAdminTransition } from '@/lib/hooks/use-admin-transition'
import { useAdminI18n } from '@/lib/i18n/admin/context'
import { getTemplate } from '@/lib/shop/templates'
import { cn } from '@/lib/utils'

const TABS = ['blocks', 'theme', 'bar', 'versions'] as const
type Tab = (typeof TABS)[number]
type SaveState = 'saved' | 'saving' | 'failed'

export function DesignEditor({ data }: { data: DesignAdminData }) {
  const { dict, locale, canWrite } = useAdminI18n()
  const t = dict.design
  const disabled = !canWrite('design')
  const { value: config, set, undo, redo, canUndo, canRedo } = useHistory<DesignConfig>(data.config)
  const [live, setLive] = useState({ template: data.template, versions: data.versions, draft: data.draft })
  const [tab, setTab] = useState<Tab>('blocks')
  const [picked, setPicked] = useState<string | null>(null)
  const [textLocale, setTextLocale] = useState<'uk' | 'ru'>(locale === 'ru' ? 'ru' : 'uk')
  const [phoneView, setPhoneView] = useState<'form' | 'page'>('form')
  const [state, setState] = useState<SaveState>('saved')
  const [saved, setSaved] = useState(0)
  const [busy, run] = useAdminTransition()

  const templateId = config.template ?? live.template
  const template = getTemplate(templateId)
  const theme = config.themes[templateId] ?? {}
  const blocks = config.blocks ?? templateBlocks(template.style, themeLayout(template, theme)?.hero)
  const block = blocks.find((b) => b.id === picked)

  // --- the draft is stored a moment after the last change, one request at a time ---
  const stored = useRef(data.config)
  const queue = useRef<Promise<void>>(Promise.resolve())
  const save = useCallback((next: DesignConfig) => {
    queue.current = queue.current.then(async () => {
      if (stored.current === next) return
      setState('saving')
      try {
        await saveDesignDraft(next)
        stored.current = next
        setState('saved')
        setSaved((n) => n + 1)
        setLive((l) => ({ ...l, draft: true }))
      } catch {
        setState('failed')
      }
    })
    return queue.current
  }, [])
  useEffect(() => {
    if (disabled || stored.current === config) return
    const timer = setTimeout(() => void save(config), 500)
    return () => clearTimeout(timer)
  }, [config, disabled, save])
  useEffect(() => {
    const onLeave = (e: BeforeUnloadEvent) => stored.current !== config && !disabled && e.preventDefault()
    window.addEventListener('beforeunload', onLeave)
    return () => window.removeEventListener('beforeunload', onLeave)
  }, [config, disabled])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement).closest('input, textarea, select')
      if (typing || !(e.ctrlKey || e.metaKey) || e.code !== 'KeyZ') return
      e.preventDefault()
      if (e.shiftKey) redo()
      else undo()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [undo, redo])

  const setBlocks = (next: Block[], pick?: string) => {
    set((c) => ({ ...c, blocks: next }))
    if (pick !== undefined) setPicked(pick || null)
  }
  /** What the server answered is already stored: no need to send it back. */
  const replace = (next: DesignConfig) => {
    stored.current = next
    set(() => next)
    setPicked(null)
    setSaved((n) => n + 1)
  }
  const pickFromPage = useCallback((id: string) => {
    setTab('blocks')
    setPicked(id)
  }, [])

  const publish = () =>
    run(async () => {
      await queue.current
      const res = await publishDesignDraft(config)
      stored.current = config
      setLive({ template: templateId, versions: res.versions, draft: false })
      toast.success(t.publishedToast)
    })
  const discard = () => {
    if (!window.confirm(t.discardConfirm)) return
    run(async () => {
      await queue.current
      replace(await discardDesignDraft())
      setLive((l) => ({ ...l, draft: false }))
    })
  }
  const openVersion = (id: number) =>
    run(async () => {
      await queue.current
      replace(await openDesignVersion(id))
      setLive((l) => ({ ...l, draft: true }))
      toast.success(t.versionOpened)
    })

  const download = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify({ ...config, template: templateId }, null, 2)], { type: 'application/json' }))
    const a = Object.assign(document.createElement('a'), { href: url, download: 'design.json' })
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  const fileRef = useRef<HTMLInputElement>(null)
  const readFile = async (file: File | undefined) => {
    if (!file) return
    try {
      const raw: unknown = JSON.parse(await file.text())
      if (typeof raw !== 'object' || raw === null || !('themes' in raw)) throw new Error()
      set(() => normalizeDesign(raw))
      setPicked(null)
      toast.success(t.fileOpened)
    } catch {
      toast.error(t.fileBad)
    }
    if (fileRef.current) fileRef.current.value = ''
  }

  const names: Record<Tab, string> = { blocks: t.tabBlocks, theme: t.tabTheme, bar: t.tabBar, versions: t.tabVersions }
  const toggle = 'rounded px-2.5 py-1 text-xs font-medium'

  return (
    <div className="flex h-[calc(100dvh-3.5rem)] min-h-[30rem] flex-col">
      <header className="flex flex-wrap items-center gap-2 border-b border-border bg-card px-3 py-2">
        <h1 className="mr-1 text-base font-semibold text-foreground">{t.title}</h1>
        <Button type="button" variant="ghost" size="icon" className="size-8" disabled={!canUndo || disabled} aria-label={t.undo} title={t.undo} onClick={undo}><Undo2 className="size-4" /></Button>
        <Button type="button" variant="ghost" size="icon" className="size-8" disabled={!canRedo || disabled} aria-label={t.redo} title={t.redo} onClick={redo}><Redo2 className="size-4" /></Button>
        <div className="flex rounded-md border border-border p-0.5" role="group" aria-label={t.textLanguage}>
          {(['uk', 'ru'] as const).map((l) => (
            <button key={l} type="button" aria-pressed={textLocale === l} onClick={() => setTextLocale(l)} className={cn(toggle, textLocale === l ? 'bg-primary text-primary-foreground' : 'text-muted-foreground')}>{l.toUpperCase()}</button>
          ))}
        </div>
        <span className="flex items-center gap-1 text-xs text-muted-foreground" role="status">
          {state === 'saving' && <><Loader2 className="size-3.5 animate-spin" /> {t.saving}</>}
          {state === 'saved' && live.draft && <><Check className="size-3.5" /> {t.draftSaved}</>}
          {state === 'failed' && (
            <button type="button" className="flex items-center gap-1 text-destructive underline" onClick={() => void save(config)}><CloudOff className="size-3.5" /> {t.saveFailed}</button>
          )}
        </span>
        <div className="ml-auto flex gap-2">
          {live.draft && !disabled && <Button type="button" variant="outline" size="sm" disabled={busy} onClick={discard}>{t.discard}</Button>}
          <Button type="button" size="sm" disabled={disabled || busy || !live.draft} onClick={publish}>
            {busy ? <Loader2 className="size-4 animate-spin" /> : <Rocket className="size-4" />} {t.publish}
          </Button>
        </div>
        <div className="flex w-full rounded-md border border-border p-0.5 lg:hidden">
          {(['form', 'page'] as const).map((view) => (
            <button key={view} type="button" aria-pressed={phoneView === view} onClick={() => setPhoneView(view)} className={cn('flex-1 rounded py-1.5 text-sm', phoneView === view ? 'bg-primary text-primary-foreground' : 'text-muted-foreground')}>
              {view === 'form' ? t.settings : t.preview}
            </button>
          ))}
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        <aside className={cn('w-full shrink-0 flex-col border-r border-border bg-background lg:flex lg:w-[22rem]', phoneView === 'form' ? 'flex' : 'hidden')}>
          <div className="flex gap-1 overflow-x-auto border-b border-border p-2" role="tablist">
            {TABS.map((id) => (
              <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={cn('shrink-0 rounded-md px-2.5 py-1.5 text-sm font-medium', tab === id ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:text-foreground')}>{names[id]}</button>
            ))}
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-3">
            {tab === 'blocks' && (block ? (
              <BlockForm
                key={block.id} block={block} categories={data.categories} textLocale={textLocale} disabled={disabled} onBack={() => setPicked(null)}
                onChange={(next, mark) => set((c) => ({ ...c, blocks: blocks.map((b) => (b.id === next.id ? next : b)) }), mark)}
              />
            ) : (
              <BlockList
                blocks={blocks} picked={picked} disabled={disabled} custom={config.blocks !== null}
                onPick={setPicked} onChange={setBlocks} onReset={() => { set((c) => ({ ...c, blocks: null })); setPicked(null) }}
              />
            ))}
            {tab === 'theme' && (
              <ThemeForm
                template={templateId} theme={theme} disabled={disabled}
                onTemplate={(id) => set((c) => ({ ...c, template: id }))}
                onTheme={(next, mark) => set((c) => ({ ...c, themes: { ...c.themes, [templateId]: next } }), mark)}
              />
            )}
            {tab === 'bar' && (
              <div className="flex flex-col gap-4">
                <p className="text-sm text-muted-foreground">{t.barHint}</p>
                <FieldList
                  fields={BAR_FIELDS} values={config.bar} categories={[]} textLocale={textLocale} disabled={disabled}
                  onChange={(key, v) => set((c) => ({ ...c, bar: { ...c.bar, [key]: v } }), `bar.${key}`)}
                />
              </div>
            )}
            {tab === 'versions' && (
              <div className="flex flex-col gap-4">
                <p className="text-sm text-muted-foreground">{t.versionsHint}</p>
                <ul className="flex flex-col gap-2">
                  {live.versions.map((v) => (
                    <li key={v.id} className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-sm">
                      <span className="min-w-0 flex-1">
                        <span className="block font-medium">{new Date(v.at).toLocaleString(locale === 'ru' ? 'ru-RU' : 'uk-UA', { timeZone: 'Europe/Kyiv', dateStyle: 'medium', timeStyle: 'short' })}</span>
                        <span className="block truncate text-xs text-muted-foreground">{v.live ? t.onSite : v.author ?? t.beforeConstructor}</span>
                      </span>
                      {!v.live && <Button type="button" variant="outline" size="sm" disabled={disabled || busy} onClick={() => openVersion(v.id)}>{t.open}</Button>}
                    </li>
                  ))}
                  {live.versions.length === 0 && <li className="text-sm text-muted-foreground">{t.noVersions}</li>}
                </ul>
                <div className="flex flex-col gap-2 border-t border-border pt-4">
                  <p className="text-sm text-muted-foreground">{t.fileHint}</p>
                  <div className="flex gap-2">
                    <Button type="button" variant="outline" size="sm" onClick={download}><Download className="size-4" /> {t.download}</Button>
                    <Button type="button" variant="outline" size="sm" disabled={disabled} onClick={() => fileRef.current?.click()}><Upload className="size-4" /> {t.upload}</Button>
                    <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => void readFile(e.target.files?.[0])} />
                  </div>
                </div>
              </div>
            )}
          </div>
        </aside>
        <div className={cn('min-w-0 flex-1 flex-col lg:flex', phoneView === 'page' ? 'flex' : 'hidden')}>
          <PreviewPane saved={saved} picked={picked} textLocale={textLocale} samples={data.samples} onPick={pickFromPage} />
        </div>
      </div>
    </div>
  )
}
