'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Copy, Eye, Loader2, Play } from 'lucide-react'
import { saveEffects, saveGame, type FestiveAdminData } from '@/app/actions/festive'
import { PrizeList, PrizeTexts, Section, selectClass, Toggle } from '@/components/modal-ads/prize-settings'
import { FestiveArt } from '@/components/shop/festive-art'
import { FestivePieces, FestiveStrip } from '@/components/shop/festive-layer'
import { GameWindow } from '@/components/shop/game-window'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { toast } from '@/lib/admin-toast'
import { useAdminTransition } from '@/lib/hooks/use-admin-transition'
import { useAdminI18n } from '@/lib/i18n/admin/context'
import {
  cleanMonthDay,
  defaultPeriod,
  inPeriod,
  OCCASION_NAMES,
  OCCASIONS,
  periodOf,
  type Occasion,
  type Period,
} from '@/lib/shop/festive-calendar'
import { EFFECT_AMOUNTS, EFFECT_LOOKS, type EffectsConfig } from '@/lib/shop/festive-effects'
import { GAME_IDS, GAME_LEVELS, GAMES, prizeLadder, type GameConfig, type GameId } from '@/lib/shop/festive-games'
import { getTemplate, type TemplateId } from '@/lib/shop/templates'
import { cn } from '@/lib/utils'

type Today = { year: number; day: string }

const shown = (monthDay: string) => monthDay.split('-').reverse().join('.')
const stored = (typed: string) => {
  const parts = /^(\d{1,2})[./-](\d{1,2})\.?$/.exec(typed.trim())
  return parts ? cleanMonthDay(`${parts[2].padStart(2, '0')}-${parts[1].padStart(2, '0')}`) : ''
}

/** Two dates as day.month; both empty = the holiday's own days. */
function PeriodFields({ name, value, usual, disabled, onChange }: {
  name: string; value: Partial<Period> | undefined; usual: Period; disabled: boolean; onChange: (period: Period | null) => void
}) {
  const { dict } = useAdminI18n()
  const t = dict.festive
  const [typed, setTyped] = useState<Period>({ from: shown(value?.from ?? ''), to: shown(value?.to ?? '') })
  const bad = Boolean(typed.from.trim() || typed.to.trim()) && !(stored(typed.from) && stored(typed.to))
  const change = (patch: Partial<Period>) => {
    const next = { ...typed, ...patch }
    setTyped(next)
    const from = stored(next.from)
    const to = stored(next.to)
    onChange(from && to ? { from, to } : null)
  }
  return (
    <div className="min-w-0">
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        {(['from', 'to'] as const).map((key) => (
          <label key={key} className="flex items-center gap-1.5">
            {t[key]}
            <Input
              className="w-20"
              inputMode="decimal"
              maxLength={6}
              value={typed[key]}
              placeholder={shown(usual[key])}
              aria-label={`${name}: ${t[key]}`}
              aria-invalid={bad}
              disabled={disabled}
              onChange={(e) => change({ [key]: e.target.value })}
            />
          </label>
        ))}
      </div>
      {bad && <p className="mt-1 max-w-64 text-xs text-destructive">{t.datesError}</p>}
    </div>
  )
}

export function FestiveSettings({ data, template, today }: { data: FestiveAdminData; template: TemplateId; today: Today }) {
  const { dict, canWrite } = useAdminI18n()
  const t = dict.festive
  const readOnly = !canWrite('modal_ads')
  return (
    <div className="flex flex-col gap-6 p-4 md:p-6">
      <header>
        <Link href="/admin/modal-ads" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" /> {dict.wheel.back}
        </Link>
        <h1 className="mt-1 text-xl font-semibold text-foreground">{t.title}</h1>
        <p className="max-w-[70ch] text-sm text-muted-foreground">{t.subtitle}</p>
        {readOnly && (
          <Badge variant="secondary" className="mt-2">
            {dict.common.readOnly}
          </Badge>
        )}
      </header>
      <EffectsForm initial={data.effects} template={template} today={today} readOnly={readOnly} />
      <GamesForm data={data} template={template} today={today} readOnly={readOnly} />
    </div>
  )
}

function EffectsForm({ initial, template, today, readOnly }: { initial: EffectsConfig; template: TemplateId; today: Today; readOnly: boolean }) {
  const router = useRouter()
  const { dict, locale } = useAdminI18n()
  const t = dict.festive
  const lang = locale === 'ru' ? 'ru' : 'uk'
  const [form, setForm] = useState(initial)
  const [saving, startSaving] = useAdminTransition()
  const set = (patch: Partial<EffectsConfig>) => setForm((f) => ({ ...f, ...patch }))

  const byDate = OCCASIONS.find((o) => !form.off.includes(o) && inPeriod(today.day, periodOf(o, form.periods[o], today.year)))
  const current = form.mode === 'auto' ? byDate : form.mode
  const [picked, setPicked] = useState<Occasion | null>(null)
  const preview = picked ?? current ?? 'winter'
  const look = EFFECT_LOOKS[preview]
  const amounts = { light: t.amountLight, normal: t.amountNormal, rich: t.amountRich }

  const save = () =>
    startSaving(async () => {
      const res = await saveEffects(form)
      if (!res.success) {
        toast.error(res.error || dict.wheel.saveError)
        return
      }
      toast.success(t.savedOk)
      router.refresh()
    })

  return (
    <Section title={t.effects} hint={t.effectsHint}>
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="flex min-w-0 flex-col gap-5">
          <Toggle id="fx-on" label={t.effectsOn} hint={t.effectsOnHint} checked={form.enabled} disabled={readOnly} onChange={(enabled) => set({ enabled })} />
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-1.5 text-sm font-medium text-foreground">
              {t.mode}
              <select className={selectClass} value={form.mode} disabled={readOnly} onChange={(e) => set({ mode: e.target.value as EffectsConfig['mode'] })}>
                <option value="auto">{t.modeAuto}</option>
                {OCCASIONS.map((o) => (
                  <option key={o} value={o}>
                    {t.modeAlways} {OCCASION_NAMES[o][lang]}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1.5 text-sm font-medium text-foreground">
              {t.amount}
              <select className={selectClass} value={form.amount} disabled={readOnly} onChange={(e) => set({ amount: e.target.value as EffectsConfig['amount'] })}>
                {EFFECT_AMOUNTS.map((a) => (
                  <option key={a} value={a}>
                    {amounts[a]}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <Toggle id="fx-phone" label={t.onPhone} hint={t.onPhoneHint} checked={form.onPhone} disabled={readOnly} onChange={(onPhone) => set({ onPhone })} />
          <Toggle id="fx-garland" label={t.garland} hint={t.garlandHint} checked={form.garland} disabled={readOnly} onChange={(garland) => set({ garland })} />

          <div>
            <h3 className="text-sm font-medium text-foreground">{t.calendar}</h3>
            <p className="mt-1 max-w-[70ch] text-sm text-muted-foreground">{t.calendarHint}</p>
          </div>
          <ul className="flex flex-col divide-y divide-border">
            {OCCASIONS.map((o) => (
              <li key={o} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-2.5">
                <div className="flex min-w-56 flex-1 items-center gap-3">
                  <Switch
                    id={`fx-${o}`}
                    checked={!form.off.includes(o)}
                    disabled={readOnly}
                    onCheckedChange={(on) => set({ off: on ? form.off.filter((x) => x !== o) : [...form.off, o] })}
                  />
                  <FestiveArt name={EFFECT_LOOKS[o].pieces.at(-1) ?? 'flake'} className="size-6 shrink-0" />
                  <Label htmlFor={`fx-${o}`}>{OCCASION_NAMES[o][lang]}</Label>
                  {form.enabled && current === o && <Badge variant="secondary">{t.today}</Badge>}
                </div>
                <PeriodFields
                  name={OCCASION_NAMES[o][lang]}
                  value={form.periods[o]}
                  usual={defaultPeriod(o, today.year)}
                  disabled={readOnly}
                  onChange={(period) =>
                    setForm((f) => {
                      const periods = { ...f.periods }
                      if (period) periods[o] = period
                      else delete periods[o]
                      return { ...f, periods }
                    })
                  }
                />
                <Button variant="ghost" size="icon" aria-pressed={preview === o} aria-label={`${t.look}: ${OCCASION_NAMES[o][lang]}`} onClick={() => setPicked(o)}>
                  <Eye className={cn('size-4', preview === o && 'text-primary')} />
                </Button>
              </li>
            ))}
          </ul>
        </div>

        <aside className="flex flex-col gap-3 xl:sticky xl:top-6">
          <p className="text-sm font-medium text-foreground">
            {t.previewEffect}: {OCCASION_NAMES[preview][lang]}
          </p>
          <div data-palette={getTemplate(template).id} className="overflow-hidden rounded-xl border border-border">
            <div className="tpl-fx-preview" data-motion={look.motion} data-testid="fx-preview" key={`${preview}-${form.amount}`}>
              {form.garland && look.top && <FestiveStrip kind={look.top} />}
              <FestivePieces effect={{ ...look, count: { light: 5, normal: 9, rich: 16 }[form.amount] }} />
            </div>
          </div>
          <Button onClick={save} disabled={saving || readOnly}>
            {saving && <Loader2 className="size-4 animate-spin" />}
            {t.saveEffects}
          </Button>
        </aside>
      </div>
    </Section>
  )
}

function GamesForm({ data, template, today, readOnly }: { data: FestiveAdminData; template: TemplateId; today: Today; readOnly: boolean }) {
  const router = useRouter()
  const { dict, locale } = useAdminI18n()
  const t = dict.festive
  const lang = locale === 'ru' ? 'ru' : 'uk'
  const preset = getTemplate(template)
  const [forms, setForms] = useState(data.games)
  const [id, setId] = useState<GameId>(GAME_IDS.find((g) => data.games[g].isActive) ?? GAME_IDS[0])
  const [trying, setTrying] = useState(false)
  const [saving, startSaving] = useAdminTransition()
  const form = forms[id]
  const info = GAMES[id]
  const levels = { easy: t.levelEasy, normal: t.levelNormal, hard: t.levelHard }

  const patchGame = (game: GameId, patch: Partial<GameConfig>) =>
    setForms((all) => ({ ...all, [game]: { ...all[game], ...patch } }))
  const set = (patch: Partial<GameConfig>) => patchGame(id, patch)

  const save = (game: GameId, patch: Partial<GameConfig> = {}) =>
    startSaving(async () => {
      const res = await saveGame(game, { ...forms[game], ...patch })
      if (!res.success) {
        // The reason is in this game's prizes: show them.
        setId(game)
        toast.error(res.error || dict.wheel.saveError)
        return
      }
      patchGame(game, patch)
      toast.success(t.savedOk)
      router.refresh()
    })

  const copyPrizes = () =>
    startSaving(async () => {
      const empty = GAME_IDS.filter((g) => g !== id && !forms[g].segments.length)
      if (!empty.length) {
        toast.info(t.copyNone)
        return
      }
      for (const game of empty) {
        const res = await saveGame(game, { ...forms[game], segments: form.segments })
        if (!res.success) {
          toast.error(res.error || dict.wheel.saveError)
          return
        }
        patchGame(game, { segments: form.segments })
      }
      toast.success(t.copied)
      router.refresh()
    })

  const datesOf = (game: GameId) => {
    const { from, to } = periodOf(GAMES[game].occasion, forms[game], today.year)
    return { label: `${shown(from)} – ${shown(to)}`, now: inPeriod(today.day, { from, to }) }
  }

  return (
    <Section title={t.games} hint={t.gamesHint}>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,15.5rem),1fr))] gap-3">
        {GAME_IDS.map((game) => {
          const dates = datesOf(game)
          return (
            <li key={game} className={cn('relative isolate flex items-center gap-3 rounded-lg border p-3', game === id ? 'border-primary bg-primary/5' : 'border-border')}>
              <FestiveArt name={GAMES[game].icon} className="size-9 shrink-0" />
              <div className="min-w-0 flex-1">
                <button type="button" aria-pressed={game === id} onClick={() => setId(game)} className="text-left text-sm font-medium text-foreground after:absolute after:inset-0">
                  {GAMES[game].name[lang]}
                </button>
                <p className="text-xs whitespace-nowrap tabular-nums text-muted-foreground">
                  {dates.label}
                  {dates.now && forms[game].isActive && ` · ${t.today}`}
                </p>
              </div>
              <Switch
                className="relative z-10"
                aria-label={GAMES[game].name[lang]}
                checked={forms[game].isActive}
                disabled={readOnly || saving}
                onCheckedChange={(isActive) => save(game, { isActive })}
              />
            </li>
          )
        })}
      </ul>

      <div key={id} className="flex flex-col gap-6 border-t border-border pt-5" data-testid={`game-${id}`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-foreground">
              {info.name[lang]} · {OCCASION_NAMES[info.occasion][lang]}
            </h3>
            <p className="mt-1 max-w-[70ch] text-sm text-muted-foreground">{info.text[lang]}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => setTrying(true)}>
              <Play className="size-4" />
              {t.tryGame}
            </Button>
            <Button onClick={() => save(id)} disabled={saving || readOnly}>
              {saving && <Loader2 className="size-4 animate-spin" />}
              {t.saveGame}
            </Button>
          </div>
        </div>
        <Toggle
          id="game-on"
          label={t.gameOn}
          hint={t.gameOnHint}
          checked={form.isActive}
          disabled={readOnly || saving}
          onChange={(isActive) => save(id, { isActive })}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <p className="text-sm font-medium text-foreground">{t.dates}</p>
            <PeriodFields
              name={info.name[lang]}
              value={form}
              usual={defaultPeriod(info.occasion, today.year)}
              disabled={readOnly}
              onChange={(period) => set(period ?? { from: '', to: '' })}
            />
            <p className="text-xs text-muted-foreground">{t.datesHint}</p>
          </div>
          <label className="flex flex-col gap-1.5 text-sm font-medium text-foreground">
            {t.level}
            <select className={selectClass} value={form.level} disabled={readOnly} onChange={(e) => set({ level: e.target.value as GameConfig['level'] })}>
              {GAME_LEVELS.map((level) => (
                <option key={level} value={level}>
                  {levels[level]}
                </option>
              ))}
            </select>
          </label>
        </div>
        <Section title={t.prizes} hint={t.prizesHint}>
          <PrizeList form={form} set={set} readOnly={readOnly} promos={data.promos} spins={data.plays[id] ?? {}} stars />
          {form.segments.length > 0 && (
            <div>
              <Button variant="ghost" size="sm" className="h-auto min-h-9 whitespace-normal text-left" disabled={readOnly || saving} onClick={copyPrizes}>
                <Copy className="size-4" />
                {t.copyPrizes}
              </Button>
            </div>
          )}
        </Section>
        <PrizeTexts form={form} set={set} readOnly={readOnly} titles={info.title} texts={info.text} />
      </div>

      <Dialog open={trying} onOpenChange={setTrying}>
        <DialogContent className="tpl-pop tpl-wheel-dialog focus:outline-none" data-palette={preset.id} data-wheel-style={preset.style}>
          <GameWindow
            game={{
              id,
              level: form.level,
              ladder: prizeLadder(form.segments, data.promos, lang),
              title: (lang === 'ru' && form.titleRu) || form.titleUk,
              text: (lang === 'ru' && form.textRu) || form.textUk,
            }}
            style={preset.style}
            locale={lang}
            saved={null}
            trial
            onPrize={() => {}}
            onClose={() => setTrying(false)}
          />
        </DialogContent>
      </Dialog>
    </Section>
  )
}
