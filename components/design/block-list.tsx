'use client'

import { useState } from 'react'
import { ArrowDown, ArrowUp, Copy, Eye, EyeOff, GripVertical, Plus, RotateCcw, Sparkles, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { canHideContent, pageKind } from '@/lib/design/pages'
import { BLOCK_DEFS, BLOCK_GROUPS, fitsPage, MAX_BLOCKS, newId, type Block, type BlockType } from '@/lib/design/blocks'
import type { BlockStats } from '@/lib/design/clicks'
import { PRESETS, starterBlock, type Preset } from '@/lib/design/presets'
import { useAdminI18n } from '@/lib/i18n/admin/context'
import { cn } from '@/lib/utils'

const iconButton = 'flex size-7 shrink-0 items-center justify-center rounded text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-30'

export function BlockList({ blocks, page, picked, disabled, custom, stats, empty, onPick, onChange, onPreset, onReset }: {
  blocks: Block[]
  /** 'home' or a key of lib/design/pages.ts. */
  page: string
  picked: string | null
  disabled: boolean
  /** The page differs from the one of the template. */
  custom: boolean
  stats: BlockStats
  /** Blocks with nothing to show: they are in the list and not on the page. */
  empty: string[]
  onPick: (id: string) => void
  onChange: (blocks: Block[], picked?: string) => void
  /** A ready home page, for some trades with a template and settings of other pages. */
  onPreset: (preset: Preset) => void
  onReset: () => void
}) {
  const { dict, locale } = useAdminI18n()
  const t = dict.design
  const lang = locale === 'ru' ? 1 : 0
  const home = page === 'home'
  /** The page itself stays; only the owner's own page may be replaced by blocks. */
  const fixed = (b: Block) => b.type === 'content' && !canHideContent(page)
  const [dialog, setDialog] = useState<'add' | 'presets' | null>(null)
  const [dragged, setDragged] = useState<number | null>(null)
  const [over, setOver] = useState<number | null>(null)

  const move = (from: number, to: number) => {
    if (from === to || to < 0 || to >= blocks.length) return
    const next = [...blocks]
    next.splice(to, 0, ...next.splice(from, 1))
    onChange(next)
  }
  const patch = (id: string, change: Partial<Block>) => onChange(blocks.map((b) => (b.id === id ? { ...b, ...change } : b)))
  const insertAfterPicked = (block: Block) => {
    const at = blocks.findIndex((b) => b.id === picked)
    const next = [...blocks]
    next.splice(at < 0 ? blocks.length : at + 1, 0, block)
    onChange(next, block.id)
  }
  const add = (type: BlockType) => {
    setDialog(null)
    insertAfterPicked(starterBlock(type))
  }
  const title = (b: Block) => {
    const own = b.values.title
    return typeof own === 'object' && !Array.isArray(own) ? own[locale === 'ru' ? 'ru' : 'uk'] || own.uk || own.ru : ''
  }

  return (
    <div className="flex flex-col gap-3">
      <ol className="flex flex-col gap-1.5">
        {blocks.map((b, i) => (
          <li
            key={b.id}
            draggable={!disabled}
            onDragStart={(e) => {
              e.dataTransfer.effectAllowed = 'move'
              setDragged(i)
            }}
            onDragOver={(e) => {
              if (dragged === null) return
              e.preventDefault()
              setOver(i)
            }}
            onDrop={(e) => {
              e.preventDefault()
              if (dragged !== null) move(dragged, i)
            }}
            onDragEnd={() => {
              setDragged(null)
              setOver(null)
            }}
            className={cn(
              'flex items-center gap-0.5 rounded-lg border bg-card py-1 pl-1 pr-1.5',
              picked === b.id ? 'border-primary ring-1 ring-primary' : 'border-border',
              over === i && dragged !== null && dragged !== i && 'border-dashed border-primary',
              dragged === i && 'opacity-40',
            )}
          >
            <GripVertical className="size-4 shrink-0 cursor-grab text-muted-foreground/60" aria-hidden="true" />
            <button type="button" onClick={() => onPick(b.id)} className={cn('min-w-0 flex-1 px-1 py-1 text-left', b.hidden && 'opacity-50')}>
              <span className="block truncate text-sm font-medium text-foreground">{BLOCK_DEFS[b.type].label[lang]}</span>
              {title(b) && <span className="block truncate text-xs text-muted-foreground">{title(b)}</span>}
              {empty.includes(b.id) && !b.hidden && <span className="block text-xs text-warning-foreground dark:text-warning">{t.blockEmpty}</span>}
              <StatsLine stats={stats[b.id]} />
            </button>
            <button type="button" className={cn(iconButton, 'md:hidden')} disabled={disabled || i === 0} aria-label={t.up} onClick={() => move(i, i - 1)}><ArrowUp className="size-4" /></button>
            <button type="button" className={cn(iconButton, 'md:hidden')} disabled={disabled || i === blocks.length - 1} aria-label={t.down} onClick={() => move(i, i + 1)}><ArrowDown className="size-4" /></button>
            <button type="button" className={iconButton} disabled={disabled || fixed(b)} aria-label={b.hidden ? t.show : t.hide} title={b.hidden ? t.show : t.hide} onClick={() => patch(b.id, { hidden: !b.hidden })}>
              {b.hidden ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </li>
        ))}
      </ol>
      {picked && blocks.some((b) => b.id === picked) && (
        <PickedActions
          block={blocks.find((b) => b.id === picked)!} index={blocks.findIndex((b) => b.id === picked)} total={blocks.length} disabled={disabled}
          onMove={move} onCopy={(b) => insertAfterPicked({ ...structuredClone(b), id: newId() })} onRemove={(id) => onChange(blocks.filter((b) => b.id !== id))}
        />
      )}

      <div className={cn('grid gap-2', home && 'grid-cols-2')}>
        <Button type="button" disabled={disabled || blocks.length >= MAX_BLOCKS} onClick={() => setDialog('add')}><Plus className="size-4" /> {t.addBlock}</Button>
        {home && <Button type="button" variant="outline" disabled={disabled} onClick={() => setDialog('presets')}><Sparkles className="size-4" /> {t.presets}</Button>}
      </div>
      {custom && !disabled && (
        <Button type="button" variant="ghost" size="sm" onClick={onReset}><RotateCcw className="size-4" /> {home ? t.resetBlocks : t.resetPage}</Button>
      )}

      <Dialog open={dialog !== null} onOpenChange={(open) => !open && setDialog(null)}>
        <DialogContent className="max-h-[85vh] max-w-3xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{dialog === 'presets' ? t.presets : t.addBlock}</DialogTitle>
            <DialogDescription>{dialog === 'presets' ? t.presetsHint : t.addHint}</DialogDescription>
          </DialogHeader>
          {dialog === 'presets' ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {PRESETS.map((p) => (
                <ChoiceCard key={p.id} title={p.label[lang]} text={p.about[lang]} onClick={() => {
                  setDialog(null)
                  onPreset(p)
                }} />
              ))}
            </div>
          ) : (
            BLOCK_GROUPS.map(([group, label]) => (
              <div key={group} className="flex flex-col gap-2">
                <h3 className="text-sm font-semibold text-foreground">{label[lang]}</h3>
                <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-3">
                  {(Object.keys(BLOCK_DEFS) as BlockType[])
                    .filter((type) => BLOCK_DEFS[type].group === group && fitsPage(type, pageKind(page)) && !(BLOCK_DEFS[type].builtin && blocks.some((b) => b.type === type)))
                    .map((type) => <ChoiceCard key={type} title={BLOCK_DEFS[type].label[lang]} text={BLOCK_DEFS[type].about[lang]} onClick={() => add(type)} />)}
                </div>
              </div>
            ))
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}

/** Views and presses for the last month; nothing until the block was seen. */
export function StatsLine({ stats, label }: { stats?: BlockStats[string]; label?: string }) {
  const t = useAdminI18n().dict.design
  if (!stats) return null
  return (
    <span className="block truncate text-xs tabular-nums text-muted-foreground" title={t.statsHint}>
      {label && `${label}: `}{stats.views} {t.statsViews}, {stats.clicks} {t.statsClicks}
    </span>
  )
}

function ChoiceCard({ title, text, onClick }: { title: string; text: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex flex-col rounded-lg border border-border bg-card p-3 text-left transition-colors hover:border-primary">
      <span className="block text-sm font-medium text-foreground">{title}</span>
      <span className="mt-0.5 block text-xs leading-snug text-muted-foreground">{text}</span>
    </button>
  )
}

function PickedActions({ block, index, total, disabled, onMove, onCopy, onRemove }: {
  block: Block; index: number; total: number; disabled: boolean
  onMove: (from: number, to: number) => void; onCopy: (block: Block) => void; onRemove: (id: string) => void
}) {
  const t = useAdminI18n().dict.design
  return (
    <div className="flex items-center gap-1 rounded-lg bg-muted/60 p-1">
      <button type="button" className={iconButton} disabled={disabled || index === 0} aria-label={t.up} title={t.up} onClick={() => onMove(index, index - 1)}><ArrowUp className="size-4" /></button>
      <button type="button" className={iconButton} disabled={disabled || index === total - 1} aria-label={t.down} title={t.down} onClick={() => onMove(index, index + 1)}><ArrowDown className="size-4" /></button>
      {!BLOCK_DEFS[block.type].builtin && (
        <button type="button" className={iconButton} disabled={disabled || total >= MAX_BLOCKS} aria-label={t.copy} title={t.copy} onClick={() => onCopy(block)}><Copy className="size-4" /></button>
      )}
      <button type="button" className={cn(iconButton, 'ml-auto hover:text-destructive')} disabled={disabled || block.type === 'content'} aria-label={t.remove} title={t.remove} onClick={() => onRemove(block.id)}><Trash2 className="size-4" /></button>
    </div>
  )
}
