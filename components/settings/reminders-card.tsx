'use client'

import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { useAdminI18n } from '@/lib/i18n/admin/context'
import type { StoreSettingsData } from '@/app/actions/settings-store'
import type { SectionProps } from './settings-types'

type Notifications = StoreSettingsData['notifications']
type Flag = 'stockAlertEnabled' | 'reviewRequestEnabled' | 'cartReminderEnabled' | 'lowStockEnabled'
type Amount = 'reviewRequestDays' | 'cartReminderHours' | 'lowStockThreshold'

/** What the shop sends on its own, without staff (cron job `reminders`). */
export function RemindersCard({ data, setData, t }: SectionProps) {
  const canEdit = useAdminI18n().canWrite('settings')
  const n = data.notifications
  const set = (patch: Partial<Notifications>) =>
    setData((d) => ({ ...d, notifications: { ...d.notifications, ...patch } }))

  const rows: { flag: Flag; title: string; desc: string; amount?: Amount; label?: string; min?: number; max?: number }[] = [
    { flag: 'stockAlertEnabled', title: t.stockAlertTitle, desc: t.stockAlertDesc },
    { flag: 'cartReminderEnabled', title: t.cartReminderTitle, desc: t.cartReminderDesc, amount: 'cartReminderHours', label: t.cartReminderLabel, min: 1, max: 48 },
    { flag: 'reviewRequestEnabled', title: t.reviewRequestTitle, desc: t.reviewRequestDesc, amount: 'reviewRequestDays', label: t.reviewRequestLabel, min: 1, max: 60 },
    { flag: 'lowStockEnabled', title: t.lowStockAlertTitle, desc: t.lowStockAlertDesc, amount: 'lowStockThreshold', label: t.lowStockAlertLabel, min: 0, max: 1000 },
  ]

  return (
    <>
      <div>
        <p className="text-sm font-medium text-foreground">{t.remindersTitle}</p>
        <p className="text-xs text-muted-foreground">{t.remindersDesc}</p>
        {!data.emailSettings.enabled && <p className="mt-1 text-xs text-warning">{t.remindersMailOff}</p>}
      </div>
      {rows.map(({ flag, title, desc, amount, label, min, max }) => (
        <div key={flag} className="flex flex-col gap-3 rounded-lg border border-border p-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-foreground">{title}</p>
              <p className="text-xs text-muted-foreground">{desc}</p>
            </div>
            <Switch aria-label={title} checked={n[flag]} disabled={!canEdit} onCheckedChange={(v) => set({ [flag]: v })} />
          </div>
          {amount && n[flag] && (
            <label className="flex items-center justify-between gap-4 text-sm text-foreground">
              {label}
              <Input
                type="number"
                min={min}
                max={max}
                className="w-24"
                value={n[amount]}
                disabled={!canEdit}
                onChange={(e) => set({ [amount]: e.target.value === '' ? '' : Number(e.target.value) } as Partial<Notifications>)}
              />
            </label>
          )}
        </div>
      ))}
    </>
  )
}
