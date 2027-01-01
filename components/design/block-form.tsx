'use client'

import { ArrowDown, ArrowLeft, ArrowUp, Plus, Trash2 } from 'lucide-react'
import { FieldList, type CategoryChoice } from '@/components/design/inputs'
import { Button } from '@/components/ui/button'
import { BLOCK_DEFS, emptyItem, LOOK_FIELDS, type Block } from '@/lib/design/blocks'
import type { Value, Values } from '@/lib/design/fields'
import { useAdminI18n } from '@/lib/i18n/admin/context'

/** Settings of one block: its content, its repeated parts, its look. */
export function BlockForm({ block, onChange, onBack, ...ctx }: {
  block: Block
  onChange: (block: Block, mark: string) => void
  onBack: () => void
  categories: CategoryChoice[]
  textLocale: 'uk' | 'ru'
  disabled: boolean
}) {
  const { dict, locale } = useAdminI18n()
  const t = dict.design
  const lang = locale === 'ru' ? 1 : 0
  const def = BLOCK_DEFS[block.type]
  const patch = (part: 'values' | 'look', key: string, value: Value) =>
    onChange({ ...block, [part]: { ...block[part], [key]: value } }, `${block.id}.${part}.${key}`)
  const setItems = (items: Values[], mark = '') => onChange({ ...block, items }, mark)
  const swap = (a: number, b: number) => {
    const items = [...block.items]
    ;[items[a], items[b]] = [items[b], items[a]]
    setItems(items)
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <button type="button" onClick={onBack} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" /> {t.allBlocks}</button>
        <h2 className="mt-1 text-base font-semibold text-foreground">{def.label[lang]}</h2>
        <p className="text-xs text-muted-foreground">{def.about[lang]}</p>
      </div>
      {def.fields.length > 0 && <FieldList fields={def.fields} values={block.values} onChange={(k, v) => patch('values', k, v)} {...ctx} />}

      {def.item && (
        <div className="flex flex-col gap-3">
          {block.items.map((item, i) => (
            <details key={i} open={block.items.length <= 3} className="rounded-lg border border-border">
              <summary className="flex cursor-pointer items-center gap-1 px-3 py-2 text-sm font-medium">
                <span className="mr-auto">{def.item!.label[lang]} {i + 1}</span>
                <ItemButton label={t.up} disabled={ctx.disabled || i === 0} onClick={() => swap(i, i - 1)}><ArrowUp className="size-4" /></ItemButton>
                <ItemButton label={t.down} disabled={ctx.disabled || i === block.items.length - 1} onClick={() => swap(i, i + 1)}><ArrowDown className="size-4" /></ItemButton>
                <ItemButton label={t.remove} disabled={ctx.disabled} onClick={() => setItems(block.items.filter((_, n) => n !== i))}><Trash2 className="size-4" /></ItemButton>
              </summary>
              <div className="border-t border-border p-3">
                <FieldList
                  fields={def.item!.fields} values={item} {...ctx}
                  onChange={(k, v) => setItems(block.items.map((old, n) => (n === i ? { ...old, [k]: v } : old)), `${block.id}.${i}.${k}`)}
                />
              </div>
            </details>
          ))}
          <Button type="button" variant="outline" size="sm" disabled={ctx.disabled || block.items.length >= def.item.max} onClick={() => setItems([...block.items, emptyItem(block.type)])}>
            <Plus className="size-4" /> {t.addItem}: {def.item.label[lang]}
          </Button>
        </div>
      )}

      <details className="border-t border-border pt-3" open={def.fields.length === 0 && !def.item}>
        <summary className="cursor-pointer text-sm font-semibold text-foreground">{t.look}</summary>
        <div className="pt-4">
          <FieldList fields={LOOK_FIELDS} values={block.look} onChange={(k, v) => patch('look', k, v)} {...ctx} />
        </div>
      </details>
    </div>
  )
}

/** A button inside <summary>: the click must not fold the card. */
function ItemButton({ label, disabled, onClick, children }: { label: string; disabled: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button" aria-label={label} title={label} disabled={disabled}
      className="flex size-7 items-center justify-center rounded text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-30"
      onClick={(e) => {
        e.preventDefault()
        onClick()
      }}
    >
      {children}
    </button>
  )
}
