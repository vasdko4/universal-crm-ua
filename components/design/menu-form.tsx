'use client'

import Link from 'next/link'
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react'
import { FieldList } from '@/components/design/inputs'
import { ItemButton } from '@/components/design/item-button'
import { Button } from '@/components/ui/button'
import { MAX_MENU, MENU_FIELDS } from '@/lib/design/config'
import { cleanValues, type Localized, type Values } from '@/lib/design/fields'
import { useAdminI18n } from '@/lib/i18n/admin/context'

const link = (uk: string, ru: string, to: string, accent = false) => cleanValues(MENU_FIELDS, { title: { uk, ru }, link: to, accent })
/** What the shop shows by default, to start from. */
const STANDARD = [link('Усі товари', 'Все товары', '/catalog'), link('Акції', 'Акции', '/catalog?discount=1', true), link('Статті', 'Статьи', '/articles')]

/** Two pages about the same: "Returns" and "Return of goods". */
export function similarPages(titles: string[]): [string, string] | null {
  const words = (s: string) => s.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean)
  for (const [i, a] of titles.entries()) {
    for (const b of titles.slice(i + 1)) {
      const [short, long] = [words(a), words(b)].sort((x, y) => x.length - y.length)
      if (short.length > 0 && short.every((w, n) => w === long[n])) return [a, b]
    }
  }
  return null
}

export function MenuForm({ menu, pages, textLocale, disabled, onChange }: {
  menu: Values[]
  /** Titles of the pages the standard menu shows. */
  pages: string[]
  textLocale: 'uk' | 'ru'
  disabled: boolean
  onChange: (menu: Values[], mark?: string) => void
}) {
  const t = useAdminI18n().dict.design
  const twins = similarPages(menu.length === 0 ? pages : menu.map((m) => (m.title as Localized)[textLocale] || (m.title as Localized).uk))
  const swap = (a: number, b: number) => {
    const next = [...menu]
    ;[next[a], next[b]] = [next[b], next[a]]
    onChange(next)
  }
  return (
    <div className="flex flex-col gap-3">
      <p className="text-xs leading-snug text-muted-foreground">{t.menuHint}</p>
      {twins && (
        <p role="status" className="rounded-md bg-warning/15 p-2.5 text-xs leading-snug text-foreground">
          {t.menuTwins.replace('{a}', twins[0]).replace('{b}', twins[1])}{menu.length === 0 && <> <Link href="/admin/pages" className="text-primary underline">{t.pageNew}</Link></>}
        </p>
      )}
      {menu.map((item, i) => (
        <div key={i} className="rounded-lg border border-border p-3">
          <div className="mb-2 flex items-center text-sm font-medium">
            <span className="mr-auto">{t.menuItem} {i + 1}</span>
            <ItemButton label={t.up} disabled={disabled || i === 0} onClick={() => swap(i, i - 1)}><ArrowUp className="size-4" /></ItemButton>
            <ItemButton label={t.down} disabled={disabled || i === menu.length - 1} onClick={() => swap(i, i + 1)}><ArrowDown className="size-4" /></ItemButton>
            <ItemButton label={t.remove} disabled={disabled} onClick={() => onChange(menu.filter((_, n) => n !== i))}><Trash2 className="size-4" /></ItemButton>
          </div>
          <FieldList
            fields={MENU_FIELDS} values={item} categories={[]} textLocale={textLocale} disabled={disabled}
            onChange={(k, v) => onChange(menu.map((old, n) => (n === i ? { ...old, [k]: v } : old)), `menu.${i}.${k}`)}
          />
        </div>
      ))}
      <Button
        type="button" variant="outline" size="sm" disabled={disabled || menu.length >= MAX_MENU}
        onClick={() => onChange(menu.length === 0 ? STANDARD : [...menu, cleanValues(MENU_FIELDS, {})])}
      >
        <Plus className="size-4" /> {menu.length === 0 ? t.menuOwn : t.addItem}
      </Button>
    </div>
  )
}
