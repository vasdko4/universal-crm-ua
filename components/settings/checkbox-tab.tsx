'use client'

import { useState } from 'react'
import { useAdminTransition } from '@/lib/hooks/use-admin-transition'
import { toast } from '@/lib/admin-toast'
import { Loader2, PlugZap, Receipt } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import type { StoreSettingsData } from '@/app/actions/settings-store'
import { checkboxShift, testCheckbox } from '@/app/actions/checkbox'
import { useAdminI18n } from '@/lib/i18n/admin/context'
import { SecretClear } from './secret-clear'
import type { SectionProps } from './settings-types'

export function CheckboxSection({ data, setData, t }: SectionProps) {
  const { canWrite } = useAdminI18n()
  const canEdit = canWrite('settings')
  const c = data.checkbox
  const set = (patch: Partial<StoreSettingsData['checkbox']>) =>
    setData((d) => ({ ...d, checkbox: { ...d.checkbox, ...patch } }))
  const [testing, startTest] = useAdminTransition()
  const [shiftPending, startShift] = useAdminTransition()
  const [shiftStatus, setShiftStatus] = useState<string | null | undefined>(undefined)

  function testConnection() {
    startTest(async () => {
      try {
        const res = await testCheckbox(c)
        if (res.ok) {
          toast.success(t.checkboxTestOk)
          setShiftStatus(res.shiftStatus ?? null)
        } else {
          toast.error(res.error || t.checkboxError)
        }
      } catch {
        toast.error(t.checkboxError)
      }
    })
  }

  function shift(action: 'status' | 'open' | 'close') {
    startShift(async () => {
      try {
        const res = await checkboxShift(action)
        if (res.ok) setShiftStatus(res.shiftStatus ?? null)
        else toast.error(res.error || t.checkboxError)
      } catch {
        toast.error(t.checkboxError)
      }
    })
  }

  return (
    <div className="flex max-w-xl flex-col gap-5">
      <div>
        <h2 className="flex items-center gap-2 text-base font-semibold text-foreground">
          <Receipt className="size-4" />
          {t.checkboxTitle}
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{t.checkboxDesc}</p>
      </div>

      <div className="flex items-start justify-between gap-4">
        <div>
          <Label>{t.checkboxEnabled}</Label>
          <p className="mt-1 text-xs text-muted-foreground">{t.checkboxEnabledHint}</p>
        </div>
        <Switch aria-label={t.checkboxEnabled} checked={c.enabled} onCheckedChange={(v) => set({ enabled: v })} disabled={!canEdit} />
      </div>

      <div className="flex items-start justify-between gap-4">
        <div>
          <Label>{t.checkboxTestMode}</Label>
          <p className="mt-1 text-xs text-muted-foreground">{t.checkboxTestModeHint}</p>
        </div>
        <Switch aria-label={t.checkboxTestMode} checked={c.testMode} onCheckedChange={(v) => set({ testMode: v })} disabled={!canEdit} />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="checkbox-tab-checkboxLicenseLabel">{t.checkboxLicenseLabel}</Label>
        <Input id="checkbox-tab-checkboxLicenseLabel"
          type="password"
          value={c.licenseKey}
          onChange={(e) => set({ licenseKey: e.target.value })}
          disabled={!canEdit}
          autoComplete="new-password"
        />
        <p className="text-xs text-muted-foreground">{t.checkboxSecretHint}</p>
        <SecretClear value={c.licenseKey} onChange={(licenseKey) => set({ licenseKey })} disabled={!canEdit} />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="checkbox-tab-checkboxPinLabel">{t.checkboxPinLabel}</Label>
        <Input id="checkbox-tab-checkboxPinLabel"
          type="password"
          value={c.pinCode}
          onChange={(e) => set({ pinCode: e.target.value })}
          disabled={!canEdit}
          autoComplete="new-password"
        />
        <p className="text-xs text-muted-foreground">{t.checkboxSecretHint}</p>
        <SecretClear value={c.pinCode} onChange={(pinCode) => set({ pinCode })} disabled={!canEdit} />
      </div>

      <div className="flex items-start justify-between gap-4">
        <div>
          <Label>{t.checkboxAutoShift}</Label>
          <p className="mt-1 text-xs text-muted-foreground">{t.checkboxAutoShiftHint}</p>
        </div>
        <Switch
          aria-label={t.checkboxAutoShift}
          checked={c.autoOpenShift}
          onCheckedChange={(v) => set({ autoOpenShift: v })}
          disabled={!canEdit}
        />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="checkbox-tab-checkboxPaymentLabelLabel">{t.checkboxPaymentLabelLabel}</Label>
        <Input id="checkbox-tab-checkboxPaymentLabelLabel"
          value={c.paymentLabel}
          onChange={(e) => set({ paymentLabel: e.target.value })}
          disabled={!canEdit}
          autoComplete="off"
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="outline" onClick={testConnection} disabled={testing || !canEdit}>
          {testing ? <Loader2 className="size-4 animate-spin" /> : <PlugZap className="size-4" />}
          {t.checkboxTestButton}
        </Button>
        <Button type="button" variant="outline" onClick={() => shift('status')} disabled={shiftPending || !canEdit}>
          {shiftPending ? <Loader2 className="size-4 animate-spin" /> : null}
          {t.checkboxShiftRefresh}
        </Button>
        <Button type="button" variant="outline" onClick={() => shift('open')} disabled={shiftPending || !canEdit}>
          {t.checkboxShiftOpen}
        </Button>
        <Button type="button" variant="outline" onClick={() => shift('close')} disabled={shiftPending || !canEdit}>
          {t.checkboxShiftClose}
        </Button>
      </div>

      {shiftStatus !== undefined && (
        <p className="text-sm text-muted-foreground">
          {t.checkboxShiftLabel}: {shiftStatus === 'OPENED' ? t.checkboxShiftOpened : t.checkboxShiftClosed}
        </p>
      )}
    </div>
  )
}
