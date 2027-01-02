'use client'

import { useAdminI18n } from '@/lib/i18n/admin/context'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import type { StoreSettingsData } from '@/app/actions/settings-store'
import { RemindersCard } from './reminders-card'
import { TelegramSetup } from './telegram-setup'
import type { SectionProps } from './settings-types'

export function NotificationsSection({ data, setData, t }: SectionProps) {
  const { canWrite } = useAdminI18n()
  const canEdit = canWrite('settings')
  const n = data.notifications
  const set = (patch: Partial<StoreSettingsData['notifications']>) =>
    setData((d) => ({ ...d, notifications: { ...d.notifications, ...patch } }))
  return (
    <div className="flex max-w-xl flex-col gap-5">
      <div>
        <p className="text-sm font-medium text-foreground">{t.notifSectionTitle}</p>
        <p className="text-xs text-muted-foreground">{t.notifSectionDesc}</p>
      </div>

      <div className="flex items-center justify-between rounded-lg border border-border p-4">
        <div>
          <p className="text-sm font-medium text-foreground">{t.customerEmailTitle}</p>
          <p className="text-xs text-muted-foreground">{t.customerEmailDesc}</p>
        </div>
        <Switch
          aria-label={t.customerEmailTitle}
          checked={n.customerEmailEnabled}
          disabled={!canEdit}
          onCheckedChange={(v) => set({ customerEmailEnabled: v })}
        />
      </div>

      <div className="flex flex-col gap-4 rounded-lg border border-border p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-foreground">{t.adminEmailTitle}</p>
            <p className="text-xs text-muted-foreground">{t.adminEmailDesc}</p>
          </div>
          <Switch aria-label={t.adminEmailTitle} checked={n.adminEmailEnabled} disabled={!canEdit} onCheckedChange={(v) => set({ adminEmailEnabled: v })} />
        </div>
        {n.adminEmailEnabled && (
          <div className="flex flex-col gap-2">
            <Label htmlFor="notifications-tab-adminEmailLabel">{t.adminEmailLabel}</Label>
            <Input id="notifications-tab-adminEmailLabel"
              type="email"
              value={n.adminEmail}
              placeholder={t.adminEmailPlaceholder}
              onChange={(ev) => set({ adminEmail: ev.target.value })}
            />
          </div>
        )}
      </div>

      <TelegramSetup data={data} setData={setData} t={t} />

      <RemindersCard data={data} setData={setData} t={t} />
    </div>
  )
}
