'use client'

import { useState } from 'react'
import { CalendarClock, Trash2 } from 'lucide-react'
import { addDesignPlan, getDesignPlan, removeDesignPlan } from '@/app/actions/design'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { toast } from '@/lib/admin-toast'
import type { DesignConfig } from '@/lib/design/config'
import { activePlan } from '@/lib/design/plan-days'
import type { DesignPlan } from '@/lib/design/plans'
import { useAdminTransition } from '@/lib/hooks/use-admin-transition'
import { useAdminI18n } from '@/lib/i18n/admin/context'

const EMPTY = { name: '', from: '', to: '' }

/** Designs for some days: what is open in the editor now is put on the calendar. */
export function PlansBox({ config, plans, disabled, onPlans, onOpen }: {
  config: DesignConfig
  plans: DesignPlan[]
  disabled: boolean
  onPlans: (plans: DesignPlan[]) => void
  onOpen: (config: DesignConfig) => void
}) {
  const { dict, locale } = useAdminI18n()
  const t = dict.design
  const [form, setForm] = useState(EMPTY)
  const [busy, run] = useAdminTransition()
  const locked = disabled || busy
  const now = activePlan(plans, new Date())
  const day = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString(locale === 'ru' ? 'ru-RU' : 'uk-UA', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

  const add = () =>
    run(async () => {
      const { error, plans: next } = await addDesignPlan({ ...form, config })
      onPlans(next)
      if (error) return void toast.error({ dates: t.planDates, past: t.planPast, full: t.planFull }[error])
      setForm(EMPTY)
      toast.success(t.planned)
    })
  const open = (id: number) =>
    run(async () => {
      const found = await getDesignPlan(id)
      if (!found) return
      onOpen(found)
      toast.success(t.planOpened)
    })

  return (
    <section className="flex flex-col gap-3 border-t border-border pt-4">
      <h3 className="text-sm font-semibold text-foreground">{t.plans}</h3>
      <p className="text-xs leading-snug text-muted-foreground">{t.plansHint}</p>
      <form className="flex flex-col gap-2" onSubmit={(e) => { e.preventDefault(); add() }}>
        <Input aria-label={t.planName} placeholder={t.planName} maxLength={80} disabled={locked} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <div className="grid grid-cols-2 gap-2">
          {(['from', 'to'] as const).map((key) => (
            <label key={key} className="flex flex-col gap-1 text-xs text-muted-foreground">
              {key === 'from' ? t.planFrom : t.planTo}
              <Input type="date" required={key === 'from'} min={key === 'to' ? form.from : undefined} disabled={locked} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
            </label>
          ))}
        </div>
        <Button type="submit" variant="outline" disabled={locked || !form.from}><CalendarClock className="size-4" /> {t.planAdd}</Button>
      </form>
      <ul className="flex flex-col gap-2">
        {plans.map((plan) => (
          <li key={plan.id} className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-sm">
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium">{plan.name}{now?.id === plan.id && <span className="ml-1.5 text-xs font-normal text-success">{t.planNow}</span>}</span>
              <span className="block text-xs text-muted-foreground">{day(plan.from)} – {plan.to ? day(plan.to) : t.planForever}</span>
            </span>
            <Button type="button" variant="outline" size="sm" disabled={locked} onClick={() => open(plan.id)}>{t.open}</Button>
            <Button
              type="button" variant="ghost" size="icon" className="size-8" disabled={locked} aria-label={`${t.planDelete}: ${plan.name}`}
              onClick={() => window.confirm(`${t.planDelete}: ${plan.name}?`) && run(async () => onPlans(await removeDesignPlan(plan.id)))}
            ><Trash2 className="size-4" /></Button>
          </li>
        ))}
      </ul>
    </section>
  )
}
