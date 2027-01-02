'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { ArrowDown, ArrowUp, Eye, EyeOff, ImageIcon, Loader2, Search, Upload, X } from 'lucide-react'
import { findDesignProducts, getDesignProducts, type ProductChoice } from '@/app/actions/design'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { toast } from '@/lib/admin-toast'
import { ItemButton } from '@/components/design/item-button'
import { defaultValue, partsOf, type Field, type Localized, type Option, type Value, type Values } from '@/lib/design/fields'
import type { OwnFont } from '@/lib/design/fonts'
import { fontValue } from '@/lib/design/font-value'
import { useAdminI18n } from '@/lib/i18n/admin/context'
import { cn } from '@/lib/utils'

export type CategoryChoice = { id: number; name: string; child: boolean }
type FormContext = { categories: CategoryChoice[]; textLocale: 'uk' | 'ru'; disabled: boolean; fonts?: OwnFont[]; inherited?: Record<string, Localized> }

const selectClass = 'h-9 w-full rounded-md border border-input bg-background px-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-50'

/** Draws any list of fields described in lib/design. */
export function FieldList({ fields, values, onChange, ...ctx }: { fields: readonly Field[]; values: Values; onChange: (key: string, value: Value) => void } & FormContext) {
  return (
    <div className="flex flex-col gap-4">
      {fields.filter((f) => !f.when || f.when(values)).map((field) => (
        <FieldRow key={field.key} field={field} value={values[field.key] ?? defaultValue(field)} onChange={(v) => onChange(field.key, v)} {...ctx} />
      ))}
    </div>
  )
}

type RowProps<V = Value> = { field: Field; value: V; onChange: (value: Value) => void } & FormContext

function FieldRow(props: RowProps) {
  const { field, value, onChange, disabled, inherited } = props
  const { locale, dict } = useAdminI18n()
  const given = field.kind === 'text' && Object.values(value as Localized).every((text) => !text) ? inherited?.[field.key] : undefined
  const id = useId()
  const t = locale === 'ru' ? 1 : 0
  const label = field.label[t]
  const hint = field.hint && <p className="text-xs leading-snug text-muted-foreground">{field.hint[t]}</p>

  if (field.kind === 'switch') {
    return (
      <div>
        <div className="flex items-center justify-between gap-3">
          <Label htmlFor={id} className="text-sm font-normal">{label}</Label>
          <Switch id={id} checked={value === true} disabled={disabled} onCheckedChange={onChange} />
        </div>
        {hint}
      </div>
    )
  }
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id} className="text-sm">
        {label}
        {field.kind === 'text' && <span className="ml-1.5 text-xs font-normal text-muted-foreground">{props.textLocale.toUpperCase()}</span>}
      </Label>
      <Control {...props} id={id} label={label} />
      {given && !disabled && (
        <button type="button" className="self-start text-xs text-primary underline-offset-2 hover:underline" onClick={() => onChange(given)}>{dict.design.takeText}</button>
      )}
      {hint}
    </div>
  )
}

function Control({ field, value, onChange, disabled, categories, textLocale, fonts = [], inherited, id, label }: RowProps & { id: string; label: string }) {
  const { locale, dict } = useAdminI18n()
  const t = locale === 'ru' ? 1 : 0
  switch (field.kind) {
    case 'text': {
      const text = value as Localized
      const other = textLocale === 'uk' ? text.ru : text.uk
      const props = {
        id, disabled, value: text[textLocale], maxLength: field.max ?? 200, placeholder: (other || inherited?.[field.key]?.[textLocale] || '').split('\n')[0].slice(0, 80),
        onChange: (e: { target: { value: string } }) => onChange({ ...text, [textLocale]: e.target.value }),
      }
      return field.lines ? <Textarea rows={field.lines} {...props} spellCheck={!field.code} className={field.code ? 'font-mono text-xs' : undefined} /> : <Input {...props} />
    }
    case 'plain':
    case 'link':
      return <DraftInput id={id} disabled={disabled} value={value as string} onChange={onChange} placeholder={field.kind === 'link' ? '/catalog' : undefined} />
    case 'select':
      return (
        <select id={id} disabled={disabled} className={selectClass} value={value as string} onChange={(e) => onChange(e.target.value)}>
          {field.options.map(([v, text]) => <option key={v} value={v}>{text[t]}</option>)}
          {field.fonts && fonts.length > 0 && (
            <optgroup label={dict.design.fonts}>
              {fonts.map((f) => <option key={f.id} value={fontValue(f)}>{f.name}</option>)}
            </optgroup>
          )}
        </select>
      )
    case 'parts':
      return <PartsInput options={field.options} value={value} disabled={disabled} onChange={onChange} />
    case 'number': {
      const asis = field.asis && value === field.def
      return (
        <div className="flex items-center gap-3">
          <input
            id={id} type="range" disabled={disabled} min={field.min} max={field.max} step={field.step ?? 1} value={value as number}
            onChange={(e) => onChange(Number(e.target.value))} className="h-2 min-w-0 flex-1 accent-primary"
          />
          <output htmlFor={id} className="w-24 shrink-0 text-right text-xs tabular-nums text-muted-foreground">
            {asis ? dict.design.asIs : `${value}${field.unit ?? ''}`}
          </output>
        </div>
      )
    }
    case 'date':
      return <Input id={id} type="date" disabled={disabled} value={value as string} onChange={(e) => onChange(e.target.value)} />
    case 'color':
      return <ColorInput id={id} label={label} value={value as string} disabled={disabled} onChange={onChange} />
    case 'image':
      return <ImageInput id={id} value={value as string} disabled={disabled} onChange={onChange} />
    case 'category':
      return (
        <select id={id} disabled={disabled} className={selectClass} value={value as number} onChange={(e) => onChange(Number(e.target.value))}>
          <option value={0}>{dict.design.wholeCatalog}</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.child ? `— ${c.name}` : c.name}</option>)}
        </select>
      )
    case 'categories': {
      const chosen = value as number[]
      return (
        <div id={id} role="group" aria-label={label} className="flex max-h-56 flex-col gap-1 overflow-y-auto rounded-md border border-input p-2">
          {categories.map((c) => (
            <label key={c.id} className={cn('flex items-center gap-2 text-sm', c.child && 'pl-4')}>
              <input
                type="checkbox" disabled={disabled} checked={chosen.includes(c.id)} className="accent-primary"
                onChange={(e) => onChange(e.target.checked ? [...chosen, c.id] : chosen.filter((x) => x !== c.id))}
              />
              {c.name}
            </label>
          ))}
        </div>
      )
    }
    case 'products':
      return <ProductsInput id={id} value={value as number[]} disabled={disabled} onChange={onChange} />
    default:
      return null
  }
}

/** Order and presence of the parts of a page. */
function PartsInput({ options, value, disabled, onChange }: { options: readonly Option[]; value: Value; disabled: boolean; onChange: (v: string[]) => void }) {
  const { dict, locale } = useAdminI18n()
  const t = dict.design
  const parts = partsOf(options, value)
  const send = (next: typeof parts) => onChange(next.map((p) => (p.hidden ? `-${p.id}` : p.id)))
  const swap = (a: number, b: number) => {
    const next = [...parts]
    ;[next[a], next[b]] = [next[b], next[a]]
    send(next)
  }
  return (
    <ol className="flex flex-col gap-1">
      {parts.map((part, i) => {
        const text = options.find(([id]) => id === part.id)?.[1][locale === 'ru' ? 1 : 0] ?? part.id
        return (
          <li key={part.id} className="flex items-center gap-0.5 rounded-md border border-border bg-card py-1 pl-2.5 pr-1 text-sm">
            <span className={cn('min-w-0 flex-1', part.hidden && 'opacity-50')}>{text}</span>
            <ItemButton label={`${t.up}: ${text}`} disabled={disabled || i === 0} onClick={() => swap(i, i - 1)}><ArrowUp className="size-4" /></ItemButton>
            <ItemButton label={`${t.down}: ${text}`} disabled={disabled || i === parts.length - 1} onClick={() => swap(i, i + 1)}><ArrowDown className="size-4" /></ItemButton>
            <ItemButton label={`${part.hidden ? t.show : t.hide}: ${text}`} disabled={disabled} onClick={() => send(parts.map((p) => (p.id === part.id ? { ...p, hidden: !p.hidden } : p)))}>
              {part.hidden ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </ItemButton>
          </li>
        )
      })}
    </ol>
  )
}

/** Sends the value when the typing is over: half an address is not an address. */
function DraftInput({ value, onChange, ...rest }: { value: string; onChange: (v: string) => void; id: string; disabled: boolean; placeholder?: string }) {
  const [text, setText] = useState(value)
  const [seen, setSeen] = useState(value)
  if (seen !== value) {
    setSeen(value)
    setText(value)
  }
  const send = () => text !== value && onChange(text.trim())
  return <Input {...rest} value={text} onChange={(e) => setText(e.target.value)} onBlur={send} onKeyDown={(e) => e.key === 'Enter' && send()} />
}

function ColorInput({ id, label, value, disabled, onChange }: { id: string; label: string; value: string; disabled: boolean; onChange: (v: string) => void }) {
  const { dict } = useAdminI18n()
  return (
    <div className="flex items-center gap-2">
      <input
        id={id} type="color" disabled={disabled} value={value || '#888888'} onChange={(e) => onChange(e.target.value)}
        className={cn('size-9 shrink-0 cursor-pointer rounded-md border border-input bg-background p-1', !value && 'opacity-40')}
      />
      <DraftHex label={label} value={value} disabled={disabled} onChange={onChange} placeholder={dict.design.asIs} />
      {value && !disabled && (
        <Button type="button" variant="ghost" size="icon" className="size-8 shrink-0" aria-label={`${dict.design.clear}: ${label}`} onClick={() => onChange('')}>
          <X className="size-4" />
        </Button>
      )}
    </div>
  )
}

function DraftHex({ label, value, disabled, onChange, placeholder }: { label: string; value: string; disabled: boolean; onChange: (v: string) => void; placeholder: string }) {
  const [text, setText] = useState<string | null>(null)
  return (
    <Input
      aria-label={`${label}: HEX`} disabled={disabled} value={text ?? value} placeholder={placeholder} maxLength={7} className="h-9 font-mono text-xs"
      onBlur={() => setText(null)}
      onChange={(e) => {
        setText(e.target.value)
        const hex = e.target.value.trim().replace(/^#?/, '#').toLowerCase()
        if (/^#[0-9a-f]{6}$/.test(hex)) onChange(hex)
      }}
    />
  )
}

function ImageInput({ id, value, disabled, onChange }: { id: string; value: string; disabled: boolean; onChange: (v: string) => void }) {
  const { dict } = useAdminI18n()
  const t = dict.settings
  const fileRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)

  async function upload(file: File | undefined) {
    if (!file) return
    setBusy(true)
    try {
      const body = new FormData()
      body.append('file', file)
      const res = await fetch('/api/admin/upload', { method: 'POST', body })
      const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string }
      if (!res.ok || !data.url) throw new Error(data.error || t.imageUploadError)
      onChange(data.url)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t.imageUploadError)
    } finally {
      setBusy(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <span
          className="flex size-14 shrink-0 items-center justify-center rounded-md border border-border bg-muted bg-cover bg-center"
          style={value ? { backgroundImage: `url(${JSON.stringify(value)})` } : undefined}
        >
          {!value && <ImageIcon className="size-5 text-muted-foreground" aria-hidden="true" />}
        </span>
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => void upload(e.target.files?.[0])} />
        <Button type="button" variant="outline" size="sm" disabled={disabled || busy} onClick={() => fileRef.current?.click()}>
          {busy ? <Loader2 className="size-3.5 animate-spin" /> : <Upload className="size-3.5" />}
          {value ? t.imageReplace : t.imageChooseFile}
        </Button>
        {value && !disabled && (
          <Button type="button" variant="ghost" size="icon" className="size-8" aria-label={t.imageDelete} onClick={() => onChange('')}><X className="size-4" /></Button>
        )}
      </div>
      <DraftInput id={id} disabled={disabled} value={value} onChange={onChange} placeholder={t.imageUrlPlaceholder} />
    </div>
  )
}

function ProductsInput({ id, value, disabled, onChange }: { id: string; value: number[]; disabled: boolean; onChange: (v: number[]) => void }) {
  const { dict } = useAdminI18n()
  const [known, setKnown] = useState<ProductChoice[]>([])
  const [search, setSearch] = useState('')
  // null = the answer has not come yet
  const [found, setFound] = useState<ProductChoice[] | null>(null)
  const missing = value.filter((v) => !known.some((k) => k.id === v)).join(',')

  useEffect(() => {
    if (!missing) return
    let gone = false
    getDesignProducts(missing.split(',').map(Number))
      .then((list) => !gone && setKnown((old) => [...old, ...list]))
      .catch(() => {})
    return () => {
      gone = true
    }
  }, [missing])

  useEffect(() => {
    const query = search.trim()
    let gone = false
    const timer = setTimeout(() => {
      if (!query) return setFound(null)
      findDesignProducts(query)
        .then((list) => !gone && setFound(list))
        .catch(() => !gone && setFound([]))
    }, 300)
    return () => {
      gone = true
      clearTimeout(timer)
    }
  }, [search])

  return (
    <div className="flex flex-col gap-2">
      {value.map((productId) => (
        <div key={productId} className="flex items-center gap-2 rounded-md border border-border px-2 py-1.5 text-sm">
          <span className="min-w-0 flex-1 truncate">{known.find((k) => k.id === productId)?.name ?? `#${productId}`}</span>
          <button type="button" disabled={disabled} aria-label={dict.design.remove} onClick={() => onChange(value.filter((v) => v !== productId))}><X className="size-4 text-muted-foreground" /></button>
        </div>
      ))}
      <div className="relative">
        <Search className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" aria-hidden="true" />
        <Input id={id} disabled={disabled} value={search} onChange={(e) => setSearch(e.target.value)} placeholder={dict.design.findProduct} className="pl-8" />
      </div>
      {search.trim() && found && (
        <div className="flex max-h-56 flex-col overflow-y-auto rounded-md border border-border">
          {found.filter((p) => !value.includes(p.id)).map((p) => (
            <button
              key={p.id} type="button" className="truncate px-2.5 py-1.5 text-left text-sm hover:bg-muted"
              onClick={() => {
                setKnown((old) => [...old, p])
                onChange([...value, p.id])
              }}
            >
              {p.name}
            </button>
          ))}
          {found.length === 0 && <p className="px-2.5 py-2 text-sm text-muted-foreground">{dict.design.nothingFound}</p>}
        </div>
      )}
    </div>
  )
}
