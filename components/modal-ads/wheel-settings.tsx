'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Loader2, Plus, Trash2 } from 'lucide-react'
import { saveWheel, type WheelAdminData } from '@/app/actions/wheel'
import { WheelGraphic } from '@/components/shop/wheel-graphic'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { toast } from '@/lib/admin-toast'
import { useAdminTransition } from '@/lib/hooks/use-admin-transition'
import { useAdminI18n } from '@/lib/i18n/admin/context'
import { getTemplate, TEMPLATES, type TemplateId } from '@/lib/shop/templates'
import {
  drawnSegments,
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
import { WHEEL_LOOKS } from '@/lib/shop/wheel-looks'

const selectClass =
  'h-10 w-full min-w-0 rounded-md border border-input bg-background px-2 text-sm text-foreground disabled:opacity-60'

const newSegment = (promotionId: number | null): WheelSegment => ({
  id: crypto.randomUUID().replaceAll('-', ''),
  labelUk: '',
  labelRu: '',
  promotionId,
  weight: 10,
})

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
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

function Toggle({ id, label, hint, checked, disabled, onChange }: {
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

export function WheelSettings({ data, template }: { data: WheelAdminData; template: TemplateId }) {
  const router = useRouter()
  const { dict, locale, canWrite } = useAdminI18n()
  const t = dict.wheel
  const pageNames: Record<WheelPages, string> = {
    all: dict.modalAds.pageAll,
    home: dict.modalAds.pageHome,
    catalog: dict.modalAds.pageCatalog,
    product: dict.modalAds.pageProduct,
    cart: dict.modalAds.pageCart,
  }
  const readOnly = !canWrite('modal_ads')
  const [form, setForm] = useState<WheelConfig>(data.wheel)
  const [delay, setDelay] = useState(String(data.wheel.delaySeconds))
  const [repeat, setRepeat] = useState(String(data.wheel.repeatDays))
  const [shownIn, setShownIn] = useState<TemplateId>(template)
  const [saving, startSaving] = useAdminTransition()

  const set = (patch: Partial<WheelConfig>) => setForm((f) => ({ ...f, ...patch }))
  const setSegment = (id: string, patch: Partial<WheelSegment>) =>
    set({ segments: form.segments.map((s) => (s.id === id ? { ...s, ...patch } : s)) })
  const promoOf = (s: WheelSegment) => data.promos.find((p) => p.id === s.promotionId)
  const isLive = (s: WheelSegment) => s.promotionId === null || Boolean(promoOf(s)?.live)

  const live = form.segments.filter(isLive)
  const total = totalWeight(live)
  const preset = getTemplate(shownIn)
  const look = WHEEL_LOOKS[preset.id]
  const shownLabels = drawnSegments(
    (live.length > 1 ? live : [newSegmentStub('−10%'), newSegmentStub('−5%'), newSegmentStub('−15%')]).map((s) =>
      segmentLabel(s, promoOf(s), locale),
    ),
  )

  const togglePage = (page: WheelPages) => {
    if (page === 'all') return set({ targetPages: ['all'] })
    const rest = form.targetPages.filter((p) => p !== 'all' && p !== page)
    const next = form.targetPages.includes(page) ? rest : [...rest, page]
    set({ targetPages: next.length ? next : ['all'] })
  }

  const save = () =>
    startSaving(async () => {
      const res = await saveWheel({
        ...form,
        delaySeconds: delay.trim() === '' ? 15 : Number(delay),
        repeatDays: repeat.trim() === '' ? 30 : Number(repeat),
      })
      if (!res.success) {
        toast.error(res.error || t.saveError)
        return
      }
      toast.success(t.saved)
      router.refresh()
    })

  return (
    <div className="flex flex-col gap-6 p-4 md:p-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link href="/admin/modal-ads" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeft className="size-4" /> {t.back}
          </Link>
          <h1 className="mt-1 text-xl font-semibold text-foreground">{t.title}</h1>
          <p className="max-w-[70ch] text-sm text-muted-foreground">{t.subtitle}</p>
          {readOnly && (
            <Badge variant="secondary" className="mt-2">
              {dict.common.readOnly}
            </Badge>
          )}
        </div>
        <Button onClick={save} disabled={saving || readOnly}>
          {saving && <Loader2 className="size-4 animate-spin" />}
          {t.save}
        </Button>
      </header>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="flex min-w-0 flex-col gap-6">
          <Section title={t.segments} hint={t.segmentsHint}>
            <Toggle
              id="wheel-on"
              label={t.enabled}
              hint={t.enabledHint}
              checked={form.isActive}
              disabled={readOnly}
              onChange={(isActive) => set({ isActive })}
            />
            {data.promos.length === 0 && (
              <p className="text-sm text-foreground">
                {t.noPromos}.{' '}
                <Link href="/admin/promotions" className="font-medium text-primary underline underline-offset-4">
                  {t.goPromos}
                </Link>
              </p>
            )}
            <ul className="flex flex-col divide-y divide-border">
              {form.segments.map((s) => (
                <li key={s.id} className="grid grid-cols-2 items-end gap-3 py-3 first:pt-0 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)_5rem_7rem_2.25rem]">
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
                      {data.promos.map((p) => (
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
                    {t.spins} <span className="font-medium tabular-nums text-foreground">{data.spins[s.id] ?? 0}</span>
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
                  const free = data.promos.find((p) => p.live && !form.segments.some((s) => s.promotionId === p.id))
                  set({ segments: [...form.segments, newSegment(free?.id ?? null)] })
                }}
              >
                <Plus className="size-4" />
                {t.addSegment}
              </Button>
            </div>
          </Section>

          <Section title={t.texts} hint={t.textsHint}>
            <div className="grid gap-4 md:grid-cols-2">
              {(['titleUk', 'titleRu'] as const).map((key) => (
                <div key={key} className="flex flex-col gap-1.5">
                  <Label htmlFor={`wheel-${key}`}>{t[key]}</Label>
                  <Input
                    id={`wheel-${key}`}
                    value={form[key]}
                    maxLength={120}
                    disabled={readOnly}
                    placeholder={WHEEL_LOOKS[template].title[key === 'titleRu' ? 'ru' : 'uk']}
                    onChange={(e) => set({ [key]: e.target.value })}
                  />
                </div>
              ))}
              {(['textUk', 'textRu'] as const).map((key) => (
                <div key={key} className="flex flex-col gap-1.5">
                  <Label htmlFor={`wheel-${key}`}>{t[key]}</Label>
                  <Textarea
                    id={`wheel-${key}`}
                    rows={3}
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
              id="wheel-auto"
              label={t.autoOpen}
              hint={t.autoOpenHint}
              checked={form.autoOpen}
              disabled={readOnly}
              onChange={(autoOpen) => set({ autoOpen })}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="wheel-delay">{t.delay}</Label>
                <Input id="wheel-delay" type="number" min={8} max={300} value={delay} disabled={readOnly || !form.autoOpen} onChange={(e) => setDelay(e.target.value)} />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="wheel-repeat">{t.repeat}</Label>
                <Input id="wheel-repeat" type="number" min={0} max={3650} value={repeat} disabled={readOnly} onChange={(e) => setRepeat(e.target.value)} />
                <p className="text-xs text-muted-foreground">{t.repeatHint}</p>
              </div>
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
        </div>

        <aside className="flex flex-col gap-3 xl:sticky xl:top-6">
          <Label htmlFor="wheel-template">{t.preview}</Label>
          <select id="wheel-template" className={selectClass} value={shownIn} onChange={(e) => setShownIn(e.target.value as TemplateId)}>
            {TEMPLATES.map((p) => (
              <option key={p.id} value={p.id}>
                {locale === 'ru' ? p.nameRu : p.name} {p.id === template ? t.current : ''}
              </option>
            ))}
          </select>
          <div data-palette={preset.id} className="overflow-hidden rounded-(--radius) border border-border">
            <div className="tpl-wheel tpl-wheel-preview" data-wheel-style={preset.style}>
              <div className="tpl-wheel-stage">
                <div className="tpl-wheel-disc">
                  <WheelGraphic labels={shownLabels} look={look} style={preset.style} />
                </div>
              </div>
              <div className="tpl-wheel-copy">
                <p className="tpl-wheel-title">
                  {(locale === 'ru' && form.titleRu) || form.titleUk || look.title[locale === 'ru' ? 'ru' : 'uk']}
                </p>
                <span className="tpl-wheel-spin">{locale === 'ru' ? 'Крутить' : 'Крутити'}</span>
              </div>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">{t.previewHint}</p>
        </aside>
      </div>
    </div>
  )
}

/** Sample segment for the preview while the wheel has no prizes of its own. */
function newSegmentStub(label: string): WheelSegment {
  return { id: label, labelUk: label, labelRu: '', promotionId: null, weight: 1 }
}
