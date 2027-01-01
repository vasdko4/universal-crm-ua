'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { useAdminI18n } from '@/lib/i18n/admin/context'
import type { PromoOption } from '@/lib/shop/prize-draw'
import {
  MAX_LABEL,
  MAX_SEGMENTS,
  promoLabel,
  segmentLabel,
  totalWeight,
  WHEEL_PAGES,
  type WheelConfig,
  type WheelPages,
  type WheelSegment,
} from '@/lib/shop/wheel'
import { cn } from '@/lib/utils'
import { newUuid } from '@/lib/uuid'

export const selectClass =
  'h-10 w-full min-w-0 rounded-md border border-input bg-background px-2 text-sm text-foreground disabled:opacity-60'

const newSegment = (promotionId: number | null): WheelSegment => ({
  id: newUuid().replaceAll('-', ''),
  labelUk: '',
  labelRu: '',
  promotionId,
  weight: 10,
})

export function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4 md:p-5">
      <div>
        <h2 className="text-base font-semibold text-foreground">{title}</h2>
        {hint && <p className="mt-1 max-w-[70ch] text-sm text-muted-foreground">{hint}</p>}
      </div>
      {children}
    </section>
  )
}

export function Toggle({ id, label, hint, checked, disabled, onChange }: {
  id: string; label: string; hint: string; checked: boolean; disabled: boolean; onChange: (on: boolean) => void
}) {
  return (
    <div className="flex items-start gap-3">
      <Switch id={id} checked={checked} disabled={disabled} onCheckedChange={onChange} />
      <div>
        <Label htmlFor={id}>{label}</Label>
        <p className="mt-1 max-w-[70ch] text-sm text-muted-foreground">{hint}</p>
      </div>
    </div>
  )
}

/** Keeps what is typed; an emptied field means `fallback`. */
function NumberField({ id, label, hint, value, fallback, min, max, disabled, onChange }: {
  id: string; label: string; hint?: string; value: number; fallback: number; min: number; max: number; disabled: boolean
  onChange: (value: number) => void
}) {
  const [typed, setTyped] = useState(String(value))
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        type="number"
        min={min}
        max={max}
        value={typed}
        disabled={disabled}
        onChange={(e) => {
          setTyped(e.target.value)
          onChange(e.target.value.trim() === '' ? fallback : Number(e.target.value))
        }}
      />
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  )
}

export type PrizeFormProps = {
  form: WheelConfig
  set: (patch: Partial<WheelConfig>) => void
  readOnly: boolean
}

/** Prizes with their chances: promo codes of the shop or "no prize". */
export function PrizeList({ form, set, readOnly, promos, spins, stars = false }: PrizeFormProps & {
  promos: PromoOption[]
  spins: Record<string, number>
  /** Games: the prize may ask for a better result. */
  stars?: boolean
}) {
  const { dict, locale } = useAdminI18n()
  const t = dict.wheel
  const setSegment = (id: string, patch: Partial<WheelSegment>) =>
    set({ segments: form.segments.map((s) => (s.id === id ? { ...s, ...patch } : s)) })
  const promoOf = (s: WheelSegment) => promos.find((p) => p.id === s.promotionId)
  const isLive = (s: WheelSegment) => s.promotionId === null || Boolean(promoOf(s)?.live)
  const total = totalWeight(form.segments.filter(isLive))
  return (
    <>
      {promos.length === 0 && (
        <p className="text-sm text-foreground">
          {t.noPromos}.{' '}
          <Link href="/admin/promotions" className="font-medium text-primary underline underline-offset-4">
            {t.goPromos}
          </Link>
        </p>
      )}
      <ul className="flex flex-col divide-y divide-border">
        {form.segments.map((s) => (
          <li key={s.id} className={cn('grid grid-cols-2 items-end gap-3 py-3 first:pt-0', stars ? 'md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)_6rem_5rem_7rem_2.25rem]' : 'md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)_5rem_7rem_2.25rem]')}>
            <label className="col-span-2 flex min-w-0 flex-col gap-1.5 text-xs text-muted-foreground md:col-span-1">
              {t.prize}
              <select
                className={selectClass}
                value={s.promotionId ?? ''}
                disabled={readOnly}
                onChange={(e) => setSegment(s.id, { promotionId: Number(e.target.value) || null })}
              >
                <option value="">{t.noPrize}</option>
                {s.promotionId !== null && !promoOf(s) && <option value={s.promotionId}>#{s.promotionId}</option>}
                {promos.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code} · {promoLabel(p, locale)} · {p.name}
                  </option>
                ))}
              </select>
            </label>
            {(['labelUk', 'labelRu'] as const).map((key) => (
              <label key={key} className="flex min-w-0 flex-col gap-1.5 text-xs text-muted-foreground">
                {t[key]}
                <Input
                  value={s[key]}
                  maxLength={MAX_LABEL}
                  disabled={readOnly}
                  placeholder={segmentLabel({ ...s, labelUk: '', labelRu: '' }, promoOf(s), key === 'labelRu' ? 'ru' : 'uk')}
                  onChange={(e) => setSegment(s.id, { [key]: e.target.value })}
                />
              </label>
            ))}
            {stars && (
              <label className="flex flex-col gap-1.5 text-xs text-muted-foreground">
                {dict.festive.needStars}
                <select className={selectClass} value={s.stars ?? 1} disabled={readOnly} onChange={(e) => setSegment(s.id, { stars: Number(e.target.value) })}>
                  {[1, 2, 3].map((n) => (
                    <option key={n} value={n}>
                      {'★'.repeat(n)}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label className="flex flex-col gap-1.5 text-xs text-muted-foreground" title={t.weightHint}>
              {t.weight}
              <Input
                type="number"
                min={1}
                max={100}
                value={s.weight || ''}
                disabled={readOnly}
                onChange={(e) => setSegment(s.id, { weight: Number(e.target.value) })}
              />
            </label>
            <p className="text-xs leading-5 text-muted-foreground">
              {t.chance}{' '}
              <span className="font-medium tabular-nums text-foreground">
                {isLive(s) && total > 0 ? `${Math.round((s.weight / total) * 1000) / 10}%` : '0%'}
              </span>
              <br />
              {t.spins} <span className="font-medium tabular-nums text-foreground">{spins[s.id] ?? 0}</span>
            </p>
            <Button
              variant="ghost"
              size="icon"
              disabled={readOnly}
              aria-label={t.removeSegment}
              onClick={() => set({ segments: form.segments.filter((x) => x.id !== s.id) })}
            >
              <Trash2 className="size-4" />
            </Button>
            {!isLive(s) && <p className="col-span-full text-sm text-destructive">{t.dead}</p>}
          </li>
        ))}
      </ul>
      <div>
        <Button
          variant="outline"
          disabled={readOnly || form.segments.length >= MAX_SEGMENTS}
          onClick={() => {
            const free = promos.find((p) => p.live && !form.segments.some((s) => s.promotionId === p.id))
            set({ segments: [...form.segments, newSegment(free?.id ?? null)] })
          }}
        >
          <Plus className="size-4" />
          {t.addSegment}
        </Button>
      </div>
    </>
  )
}

/** Texts and showing, the same for the wheel and the games. */
export function PrizeTexts({ form, set, readOnly, titles, texts }: PrizeFormProps & {
  titles: Record<'uk' | 'ru', string>
  texts?: Record<'uk' | 'ru', string>
}) {
  const { dict } = useAdminI18n()
  const t = dict.wheel
  const pageNames: Record<WheelPages, string> = {
    all: dict.modalAds.pageAll,
    home: dict.modalAds.pageHome,
    catalog: dict.modalAds.pageCatalog,
    product: dict.modalAds.pageProduct,
    cart: dict.modalAds.pageCart,
  }
  const togglePage = (page: WheelPages) => {
    if (page === 'all') return set({ targetPages: ['all'] })
    const rest = form.targetPages.filter((p) => p !== 'all' && p !== page)
    const next = form.targetPages.includes(page) ? rest : [...rest, page]
    set({ targetPages: next.length ? next : ['all'] })
  }
  return (
    <>
      <Section title={t.texts} hint={t.textsHint}>
        <div className="grid gap-4 md:grid-cols-2">
          {(['titleUk', 'titleRu'] as const).map((key) => (
            <div key={key} className="flex flex-col gap-1.5">
              <Label htmlFor={`prize-${key}`}>{t[key]}</Label>
              <Input
                id={`prize-${key}`}
                value={form[key]}
                maxLength={120}
                disabled={readOnly}
                placeholder={titles[key === 'titleRu' ? 'ru' : 'uk']}
                onChange={(e) => set({ [key]: e.target.value })}
              />
            </div>
          ))}
          {(['textUk', 'textRu'] as const).map((key) => (
            <div key={key} className="flex flex-col gap-1.5">
              <Label htmlFor={`prize-${key}`}>{t[key]}</Label>
              <Textarea
                id={`prize-${key}`}
                rows={3}
                placeholder={texts?.[key === 'textRu' ? 'ru' : 'uk']}
                value={form[key]}
                maxLength={300}
                disabled={readOnly}
                onChange={(e) => set({ [key]: e.target.value })}
              />
            </div>
          ))}
        </div>
      </Section>

      <Section title={t.show}>
        <Toggle
          id="prize-auto"
          label={t.autoOpen}
          hint={t.autoOpenHint}
          checked={form.autoOpen}
          disabled={readOnly}
          onChange={(autoOpen) => set({ autoOpen })}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <NumberField id="prize-delay" label={t.delay} value={form.delaySeconds} fallback={15} min={8} max={300} disabled={readOnly || !form.autoOpen} onChange={(delaySeconds) => set({ delaySeconds })} />
          <NumberField id="prize-repeat" label={t.repeat} hint={t.repeatHint} value={form.repeatDays} fallback={30} min={0} max={3650} disabled={readOnly} onChange={(repeatDays) => set({ repeatDays })} />
        </div>
        <fieldset className="flex flex-wrap gap-2" disabled={readOnly}>
          <legend className="mb-2 text-sm font-medium text-foreground">{t.pages}</legend>
          {WHEEL_PAGES.map((page) => {
            const on = form.targetPages.includes(page)
            return (
              <Button key={page} type="button" size="sm" variant={on ? 'default' : 'outline'} aria-pressed={on} onClick={() => togglePage(page)}>
                {pageNames[page]}
              </Button>
            )
          })}
        </fieldset>
      </Section>
    </>
  )
}
