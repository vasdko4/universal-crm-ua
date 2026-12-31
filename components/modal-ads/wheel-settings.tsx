'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Loader2 } from 'lucide-react'
import { saveWheel, type WheelAdminData } from '@/app/actions/wheel'
import { PrizeList, PrizeTexts, Section, selectClass, Toggle } from '@/components/modal-ads/prize-settings'
import { WheelGraphic } from '@/components/shop/wheel-graphic'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { toast } from '@/lib/admin-toast'
import { useAdminTransition } from '@/lib/hooks/use-admin-transition'
import { useAdminI18n } from '@/lib/i18n/admin/context'
import { getTemplate, TEMPLATES, type TemplateId } from '@/lib/shop/templates'
import { drawnSegments, segmentLabel, type WheelConfig, type WheelSegment } from '@/lib/shop/wheel'
import { WHEEL_LOOKS } from '@/lib/shop/wheel-looks'


export function WheelSettings({ data, template }: { data: WheelAdminData; template: TemplateId }) {
  const router = useRouter()
  const { dict, locale, canWrite } = useAdminI18n()
  const t = dict.wheel
  const readOnly = !canWrite('modal_ads')
  const [form, setForm] = useState<WheelConfig>(data.wheel)
  const [shownIn, setShownIn] = useState<TemplateId>(template)
  const [saving, startSaving] = useAdminTransition()

  const set = (patch: Partial<WheelConfig>) => setForm((f) => ({ ...f, ...patch }))
  const promoOf = (s: WheelSegment) => data.promos.find((p) => p.id === s.promotionId)
  const isLive = (s: WheelSegment) => s.promotionId === null || Boolean(promoOf(s)?.live)

  const live = form.segments.filter(isLive)
  const preset = getTemplate(shownIn)
  const look = WHEEL_LOOKS[preset.id]
  const shownLabels = drawnSegments(
    (live.length > 1 ? live : [newSegmentStub('−10%'), newSegmentStub('−5%'), newSegmentStub('−15%')]).map((s) =>
      segmentLabel(s, promoOf(s), locale),
    ),
  )

  const save = () =>
    startSaving(async () => {
      const res = await saveWheel(form)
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
            <PrizeList form={form} set={set} readOnly={readOnly} promos={data.promos} spins={data.spins} />
          </Section>

          <PrizeTexts form={form} set={set} readOnly={readOnly} titles={WHEEL_LOOKS[template].title} />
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
