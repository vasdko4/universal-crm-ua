'use client'

import { Plus, Trash2 } from 'lucide-react'
import { checkCourierKey } from '@/app/actions/courier'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { toast } from '@/lib/admin-toast'
import type { GoogleKeyRow } from '@/lib/delivery/google-keys'
import { useAdminTransition } from '@/lib/hooks/use-admin-transition'
import { useAdminI18n } from '@/lib/i18n/admin/context'

/** `n` names the row on the page; a new key has no id yet. */
export type KeyDraft = { n: number; id?: string; end?: string; key: string; daily: string }

const empty = (n: number): KeyDraft => ({ n, key: '', daily: '300' })

export function keyDrafts(json: string | undefined): KeyDraft[] {
  const rows = (json ? JSON.parse(json) : []) as GoogleKeyRow[]
  return rows.length > 0 ? rows.map((r, n) => ({ n, id: r.id, end: r.end, key: '', daily: String(r.daily) })) : [empty(0)]
}

/** What to save; null when a limit is not a number. A new row left empty is no key. */
export function keysOfDrafts(drafts: KeyDraft[]): string | null {
  const rows = drafts.filter((d) => d.id || d.key.trim())
  if (rows.some((d) => !/^\d{1,6}$/.test(d.daily.trim()))) return null
  return JSON.stringify(rows.map((d) => ({ id: d.id, key: d.key.trim(), daily: Number(d.daily) }) satisfies GoogleKeyRow))
}

/** Keys of Google in the order they are used, each with its own limit. */
export function GoogleKeysField({ value, onChange, used, disabled }: {
  value: KeyDraft[]
  onChange: (keys: KeyDraft[]) => void
  used: Record<string, number>
  disabled?: boolean
}) {
  const t = useAdminI18n().dict.delivery
  const [isPending, startTransition] = useAdminTransition()
  const set = (n: number, patch: Partial<KeyDraft>) => onChange(value.map((k) => (k.n === n ? { ...k, ...patch } : k)))

  function check({ key, id }: KeyDraft) {
    startTransition(async () => {
      const result = await checkCourierKey(key, id)
      if (result.ok) toast.success(t.courierKeyWorks.replace('{address}', result.example))
      else toast.error(result.error)
    })
  }

  return (
    <div className="flex flex-col gap-3">
      <ul className="flex flex-col gap-3">
        {value.map((k, i) => {
          const title = `${t.courierKey} ${i + 1}`
          return (
            <li key={k.n} className="flex flex-col gap-3 rounded-lg border bg-background p-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor={`courier-key-${k.n}`}>{title}</Label>
                  <Input
                    id={`courier-key-${k.n}`}
                    type="password"
                    autoComplete="new-password"
                    value={k.key}
                    placeholder={k.id ? `••••••••${k.end ?? ''}` : 'AIza...'}
                    disabled={disabled}
                    onChange={(e) => set(k.n, { key: e.target.value })}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor={`courier-daily-${k.n}`}>{t.courierDaily}</Label>
                  <Input id={`courier-daily-${k.n}`} inputMode="numeric" value={k.daily} disabled={disabled} onChange={(e) => set(k.n, { daily: e.target.value })} />
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button type="button" size="sm" variant="outline" disabled={isPending || disabled || (!k.key.trim() && !k.id)} onClick={() => check(k)}>
                  {t.courierCheck}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  disabled={disabled || (value.length === 1 && !k.id && !k.key)}
                  aria-label={`${t.courierKeyRemove}: ${title}`}
                  onClick={() => onChange(value.length > 1 ? value.filter((x) => x.n !== k.n) : [empty(k.n + 1)])}
                >
                  <Trash2 className="size-4" /> {t.courierKeyRemove}
                </Button>
                {k.id && !k.key && (
                  <span className="text-xs tabular-nums text-muted-foreground">{t.courierKeyUsed.replace('{used}', String(used[k.id] ?? 0))}</span>
                )}
              </div>
            </li>
          )
        })}
      </ul>
      <Button
        type="button"
        size="sm"
        variant="outline"
        className="self-start"
        disabled={disabled}
        onClick={() => onChange([...value, empty(Math.max(...value.map((k) => k.n)) + 1)])}
      >
        <Plus className="size-4" /> {t.courierKeyAdd}
      </Button>
      <p className="text-xs text-muted-foreground">{t.courierDailyHint}</p>
    </div>
  )
}
