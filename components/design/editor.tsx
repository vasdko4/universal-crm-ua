'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { unstable_isUnrecognizedActionError } from 'next/navigation'
import { Check, CloudOff, Loader2, Redo2, Rocket, Undo2 } from 'lucide-react'
import { discardDesignDraft, openDesignVersion, publishDesignDraft, reloadDesignDraft, saveDesignDraft, setDesignOff, type DesignAdminData } from '@/app/actions/design'
import { BlockForm } from '@/components/design/block-form'
import { BlockList, StatsLine } from '@/components/design/block-list'
import { CodeForm } from '@/components/design/code-form'
import { FieldList } from '@/components/design/inputs'
import { LetterSample } from '@/components/design/letter-sample'
import { MenuForm } from '@/components/design/menu-form'
import { PageOptions, type PageChoice } from '@/components/design/page-options'
import { PreviewPane } from '@/components/design/preview-pane'
import { TemplatesTab } from '@/components/design/templates-tab'
import { ThemeForm } from '@/components/design/theme-form'
import { keepUnsaved, readUnsaved } from '@/components/design/unsaved'
import { useHistory } from '@/components/design/use-history'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { toast } from '@/lib/admin-toast'
import { templateBlocks, type Block } from '@/lib/design/blocks'
import type { Preset } from '@/lib/design/presets'
import { BAR_FIELDS, type DesignConfig } from '@/lib/design/config'
import { categoryPage, contentBlock, infoPage, isCategoryPage, pageKind, SHOP_PAGES, type ShopPage } from '@/lib/design/pages'
import { activePlan } from '@/lib/design/plan-days'
import { CATALOG_BANNER, SHOP_GROUPS } from '@/lib/design/shop-fields'
import type { DesignConflict } from '@/lib/design/store'
import { themeLayout } from '@/lib/design/theme'
import { actionFailure, type ActionFailure } from '@/lib/action-failure'
import { useAdminTransition } from '@/lib/hooks/use-admin-transition'
import { useAdminI18n } from '@/lib/i18n/admin/context'
import { heroInherited } from '@/lib/shop/hero-inherited'
import { getTemplate } from '@/lib/shop/templates'
import { openFreshCopy } from '@/lib/stale-version'
import { cn } from '@/lib/utils'

const TABS = ['blocks', 'theme', 'bar', 'code', 'versions'] as const
type Tab = (typeof TABS)[number]
type SaveState = 'saved' | 'saving' | 'failed'
/** A server that is being restarted is asked again by itself. */
const RETRY_MS = 8000

export function DesignEditor({ data }: { data: DesignAdminData }) {
  const { dict, locale, canWrite } = useAdminI18n()
  const t = dict.design
  const disabled = !canWrite('design')
  const { value: config, set, undo, redo, canUndo, canRedo } = useHistory<DesignConfig>(data.config)
  const [live, setLive] = useState({ template: data.template, versions: data.versions, draft: data.draft, off: data.off })
  const [tab, setTab] = useState<Tab>('blocks')
  const [page, setPage] = useState('home')
  const [picked, setPicked] = useState<string | null>(null)
  const [textLocale, setTextLocale] = useState<'uk' | 'ru'>(locale === 'ru' ? 'ru' : 'uk')
  const [phoneView, setPhoneView] = useState<'form' | 'page'>('form')
  const [state, setState] = useState<SaveState>('saved')
  const [saved, setSaved] = useState(0)
  const [busy, run] = useAdminTransition()
  const [fonts, setFonts] = useState(data.fonts)
  const [plans, setPlans] = useState(data.plans)
  /** Somebody else changed the design: nothing is stored until the person chooses. */
  const [conflict, setConflict] = useState<DesignConflict | null>(null)
  const stamp = useRef<string | null>(data.stamp)
  /** Why the draft is not stored, to say it instead of a bare "not saved". */
  const [why, setWhy] = useState<ActionFailure | 'access' | `database${string}` | null>(null)
  const [empty, setEmpty] = useState<string[]>([])

  const templateId = config.template ?? live.template
  const template = getTemplate(templateId)
  const theme = config.themes[templateId] ?? {}
  const home = page === 'home'
  const own = home ? config.blocks : (config.pages[page] ?? null)
  // A category starts from the blocks of all categories: that is what it shows until changed.
  const given = isCategoryPage(page) ? config.pages.category : undefined
  const blocks = own ?? (home ? templateBlocks(template.style, themeLayout(template, theme)?.hero) : (given ?? [contentBlock()]))
  const block = blocks.find((b) => b.id === picked)

  // --- the draft is stored a moment after the last change, one request at a time ---
  const stored = useRef(data.config)
  const queue = useRef<Promise<void>>(Promise.resolve())
  const save = useCallback((next: DesignConfig) => {
    queue.current = queue.current.then(async () => {
      if (stored.current === next) return
      const fail = (reason: typeof why) => {
        keepUnsaved({ config: next, stamp: stamp.current })
        setWhy(reason)
        setState('failed')
      }
      setState('saving')
      try {
        const res = await saveDesignDraft(next, stamp.current)
        if (res.problem) return fail(res.problem === 'database' ? `database ${res.code}` : res.problem)
        if (res.conflict) {
          setConflict(res.conflict)
          return fail(null)
        }
        stamp.current = res.stamp
        stored.current = next
        keepUnsaved(null)
        setState('saved')
        setSaved((n) => n + 1)
        setLive((l) => ({ ...l, draft: true }))
      } catch (e) {
        fail(actionFailure(e, unstable_isUnrecognizedActionError(e)))
      }
    })
    return queue.current
  }, [])
  const settled = useCallback(() => {
    keepUnsaved(null)
    setState('saved')
  }, [])
  // Left from a visit when the server did not take them. With an old stamp the
  // save ends in the usual question whose version to keep. Stands before the effect
  // below, which clears the copy.
  useEffect(() => {
    const left = disabled ? null : readUnsaved()
    if (!left) return
    if (JSON.stringify(left.config) === JSON.stringify(stored.current)) return keepUnsaved(null)
    stamp.current = left.stamp
    set(() => left.config)
    // The list of messages appears on the page a moment after this screen.
    setTimeout(() => toast.info(t.saveRestored), 300)
    // Once, when the editor opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  useEffect(() => {
    if (disabled || conflict) return
    // Undone back to what is stored: nothing is left to save.
    if (stored.current === config) return settled()
    const timer = setTimeout(() => void save(config), 500)
    return () => clearTimeout(timer)
  }, [config, conflict, disabled, save, settled])
  useEffect(() => {
    if (state !== 'failed' || why !== 'silent') return
    const timer = setTimeout(() => void save(config), RETRY_MS)
    return () => clearTimeout(timer)
  }, [config, save, state, why])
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

  const putBlocks = (next: Block[] | null, mark = '') =>
    set((c) => {
      if (home) return { ...c, blocks: next }
      const { [page]: _, ...pages } = c.pages
      return { ...c, pages: next ? { ...pages, [page]: next } : pages }
    }, mark)
  const choosePage = (key: string) => {
    setPage(key)
    setEmpty([])
    setPicked(null)
  }
  const setBlocks = (next: Block[], pick?: string) => {
    putBlocks(next)
    if (pick !== undefined) setPicked(pick || null)
  }
  const applyPreset = ({ build, kit }: Preset) => {
    set((c) => ({ ...c, blocks: build(), ...(kit && { template: kit.template, shop: { ...c.shop, ...kit.shop } }) }))
    setPicked(null)
  }
  /** What the server answered is already stored: no need to send it back. */
  const replace = ({ config: next, stamp: now }: { config: DesignConfig; stamp: string }) => {
    stamp.current = now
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
      const res = await publishDesignDraft(config, stamp.current)
      if (res.conflict) return setConflict(res.conflict)
      stamp.current = res.stamp
      stored.current = config
      settled()
      setLive({ template: templateId, versions: res.versions, draft: false, off: false })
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
  const takeTheirs = () =>
    run(async () => {
      await queue.current
      const now = await reloadDesignDraft()
      replace(now)
      setLive((l) => ({ ...l, draft: now.draft, versions: now.versions }))
      setConflict(null)
      setState('saved')
    })
  const keepMine = () => {
    stamp.current = null
    setConflict(null)
    void save(config)
  }
  const openVersion = (id: number) =>
    run(async () => {
      await queue.current
      replace(await openDesignVersion(id))
      setLive((l) => ({ ...l, draft: true }))
      toast.success(t.versionOpened)
    })

  /** A whole design from a template, a file or the code; one step back returns the old one. */
  const openConfig = (next: DesignConfig) => {
    set(() => next)
    setPicked(null)
  }
  const switchOff = (off: boolean) => {
    if (off && !window.confirm(t.offConfirm)) return
    run(async () => {
      await setDesignOff(off)
      setLive((l) => ({ ...l, off }))
      toast.success(off ? t.switchedOff : t.switchedOn)
    })
  }

  const lang = locale === 'ru' ? 1 : 0
  const where: Record<ShopPage, string | null> = {
    catalog: '/catalog', category: data.samples.category, product: data.samples.product, promotions: '/promotions', articles: '/articles', cart: '/cart',
    checkout: '/checkout', account: '/account',
  }
  const changed = (key: string, label: string) => (config.pages[key] ? `${label} •` : label)
  const pages: PageChoice[] = [
    { key: 'home', label: t.pageHome, href: '/', group: t.pagesShop },
    ...(Object.keys(SHOP_PAGES) as ShopPage[]).flatMap((key) => (where[key] ? [{ key, label: changed(key, SHOP_PAGES[key][lang]), href: where[key], group: t.pagesShop }] : [])),
    ...data.infoPages.map(({ slug, title }) => ({ key: infoPage(slug), label: changed(infoPage(slug), title), href: `/${slug}`, group: t.pagesInfo })),
    ...data.categories.map(({ id, name, slug }) => ({ key: categoryPage(id), label: changed(categoryPage(id), name), href: `/category/${slug}`, group: t.pagesCategories })),
  ]
  const shopForm = (group: (typeof SHOP_GROUPS)[number]) => (
    <FieldList
      fields={group.fields} values={config.shop} categories={data.categories} textLocale={textLocale} disabled={disabled}
      onChange={(key, v) => set((c) => ({ ...c, shop: { ...c.shop, [key]: v } }), `shop.${key}`)}
    />
  )
  const inside = SHOP_GROUPS.find((g) => g.pages.includes(isCategoryPage(page) ? 'category' : page))
  const pageNote = (isCategoryPage(page) && t.categoryHint) || (pageKind(page) === 'quiet' && t.quietHint) || t.pageHint
  const activeNow = activePlan(plans, new Date())
  const names: Record<Tab, string> = { blocks: t.tabBlocks, theme: t.tabTheme, bar: t.tabBar, code: t.tabCode, versions: t.tabTemplates }
  const failures: Record<string, string> = { stale: t.saveStale, silent: t.saveSilent, access: t.saveAccess }
  const failText = why?.startsWith('database') ? `${t.saveDatabase}${why.slice('database'.length)}` : (failures[why ?? ''] ?? t.saveFailed)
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
            <button type="button" title={t.saveKept} className="flex items-center gap-1 text-left text-destructive underline" onClick={() => (why === 'stale' ? openFreshCopy() : void save(config))}><CloudOff className="size-3.5 shrink-0" /> {failText}</button>
          )}
        </span>
        {live.versions.length > 0 && (
          <label className="flex items-center gap-2 text-xs text-muted-foreground" title={t.offHint}>
            <Switch checked={!live.off} disabled={disabled || busy} onCheckedChange={(on) => switchOff(!on)} /> {live.off ? t.isOff : t.isOn}
          </label>
        )}
        <div className="ml-auto flex flex-wrap justify-end gap-2">
          {live.draft && !disabled && <Button type="button" variant="outline" size="sm" disabled={busy} onClick={discard}>{t.discard}</Button>}
          <Button type="button" size="sm" disabled={disabled || busy || (!live.draft && state !== 'failed')} onClick={publish}>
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
      {conflict && (
        <div role="alert" className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-border bg-warning/15 px-3 py-2 text-sm text-foreground">
          <span className="min-w-0 flex-1 basis-60">
            <strong className="font-semibold">{(conflict.published ? t.conflictPublished : t.conflict).replace('{who}', conflict.author ?? t.conflictSomeone)}.</strong> {t.conflictHint}
          </span>
          <Button type="button" size="sm" variant="outline" disabled={busy} onClick={takeTheirs}>{t.conflictTheirs}</Button>
          <Button type="button" size="sm" disabled={busy} onClick={keepMine}>{t.conflictMine}</Button>
        </div>
      )}
      {activeNow && !live.off && (
        <p className="border-b border-border bg-primary/10 px-3 py-2 text-sm text-foreground">{t.planNowHint} <strong className="font-semibold">{activeNow.name}</strong></p>
      )}

      <div className="flex min-h-0 flex-1">
        <aside className={cn('w-full shrink-0 flex-col border-r border-border bg-background lg:flex lg:w-[22rem]', phoneView === 'form' ? 'flex' : 'hidden')}>
          <div className="flex justify-between overflow-x-auto border-b border-border p-2" role="tablist">
            {TABS.map((id) => (
              <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={cn('shrink-0 rounded-md px-2 py-1.5 text-[13px] font-medium', tab === id ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:text-foreground')}>{names[id]}</button>
            ))}
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-3">
            {tab === 'blocks' && (block ? (
              <BlockForm
                key={block.id} block={block} categories={data.categories} textLocale={textLocale} disabled={disabled} onBack={() => setPicked(null)}
                empty={empty.includes(block.id)} inherited={block.type === 'hero' ? heroInherited(templateId, data.homeHero) : undefined}
                note={block.type === 'hero' && <p className="mt-1 text-xs"><Link href="/admin/settings?tab=homepage" className="text-primary underline">{t.heroSettings}</Link></p>}
                onChange={(next, mark) => putBlocks(blocks.map((b) => (b.id === next.id ? next : b)), mark)}
              />
            ) : (
              <div className="flex flex-col gap-3">
              <label className="flex flex-col gap-1.5 text-sm font-medium">
                {t.page}
                <select value={page} onChange={(e) => choosePage(e.target.value)} className="h-9 rounded-md border border-input bg-background px-2.5 text-sm font-normal">
                  <PageOptions pages={pages} />
                </select>
                {!home && <span className="text-xs font-normal leading-snug text-muted-foreground">{pageNote}{pageNote === t.pageHint && <> <Link href="/admin/pages" className="text-primary underline">{t.pageNew}</Link></>}</span>}
              </label>
              <BlockList
                key={page} page={page} blocks={blocks} picked={picked} disabled={disabled} custom={own !== null} stats={data.stats} empty={empty}
                onPick={setPicked} onChange={setBlocks} onPreset={applyPreset} onReset={() => { putBlocks(null); setPicked(null) }}
              />
              {inside && (
                <details key={`inside-${inside.id}`} open className="rounded-lg border border-border">
                  <summary className="cursor-pointer px-3 py-2.5 text-sm font-semibold text-foreground">{inside.label[lang]}</summary>
                  <div className="flex flex-col gap-4 border-t border-border p-3">
                    {inside.id === 'catalog' && <StatsLine stats={data.stats[CATALOG_BANNER]} label={t.bannerStats} />}
                    {shopForm(inside)}
                  </div>
                </details>
              )}
              </div>
            ))}
            {tab === 'theme' && (
              <ThemeForm
                template={templateId} theme={theme} disabled={disabled} textLocale={textLocale} fonts={fonts} onFonts={setFonts}
                onTemplate={(id) => set((c) => ({ ...c, template: id }))}
                onTheme={(next, mark) => set((c) => ({ ...c, themes: { ...c.themes, [templateId]: next } }), mark)}
              />
            )}
            {tab === 'bar' && (
              <div className="flex flex-col gap-4">
                <h3 className="text-sm font-semibold text-foreground">{t.menuTitle}</h3>
                <MenuForm menu={config.menu} pages={data.infoPages.filter((i) => i.inMenu).map((i) => i.title)} textLocale={textLocale} disabled={disabled} onChange={(menu, mark) => set((c) => ({ ...c, menu }), mark)} />
                <h3 className="border-t border-border pt-4 text-sm font-semibold text-foreground">{t.barTitle}</h3>
                <p className="text-xs text-muted-foreground">{t.barHint}</p>
                <FieldList
                  fields={BAR_FIELDS} values={config.bar} categories={[]} textLocale={textLocale} disabled={disabled}
                  onChange={(key, v) => set((c) => ({ ...c, bar: { ...c.bar, [key]: v } }), `bar.${key}`)}
                />
                <h3 className="border-t border-border pt-4 text-sm font-semibold text-foreground">{t.lettersTitle}</h3>
                <p className="text-xs text-muted-foreground">{t.lettersHint}</p>
                {shopForm(SHOP_GROUPS.find((g) => g.id === 'letters')!)}
                <LetterSample config={config} />
              </div>
            )}
            {tab === 'code' && (
              <CodeForm
                template={template} theme={theme} code={config.codes[templateId] ?? ''} config={config} disabled={disabled}
                onCode={(code) => set((c) => ({ ...c, codes: { ...c.codes, [templateId]: code } }), 'code')}
                onConfig={openConfig}
              />
            )}
            {tab === 'versions' && (
              <TemplatesTab
                config={config} template={templateId} initial={data.ownTemplates} plans={plans} onPlans={setPlans} versions={live.versions} disabled={disabled} busy={busy}
                onOpen={openConfig} onVersion={openVersion}
              />
            )}
          </div>
        </aside>
        <div className={cn('min-w-0 flex-1 flex-col lg:flex', phoneView === 'page' ? 'flex' : 'hidden')}>
          <PreviewPane saved={saved} picked={picked} textLocale={textLocale} pages={pages} page={page} onPage={choosePage} onPick={pickFromPage} onEmpty={setEmpty} />
        </div>
      </div>
    </div>
  )
}
