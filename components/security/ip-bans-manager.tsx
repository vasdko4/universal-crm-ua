'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, Trash2 } from 'lucide-react'
import {
  addIpBanAction,
  removeIpBanAction,
  saveIpBanSettingsAction,
  type IpBansAdminData,
} from '@/app/actions/ip-bans'
import { toast } from '@/lib/admin-toast'
import { useAdminTransition } from '@/lib/hooks/use-admin-transition'
import { useAdminI18n } from '@/lib/i18n/admin/context'
import type { IpBanSettings } from '@/lib/security/ip-bans'
import type { AdminDictionary } from '@/lib/i18n/admin/dictionaries'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

type Dict = AdminDictionary['ipBans']

function formatDate(value: string, locale: string): string {
  return new Date(value).toLocaleString(locale === 'ru' ? 'ru-RU' : 'uk-UA', {
    day: '2-digit',
    month: '2-digit',
    year: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Europe/Kyiv',
  })
}

function Setting({ title, hint, checked, disabled, onChange, children }: {
  title: string; hint: string; checked: boolean; disabled: boolean; onChange: (on: boolean) => void; children?: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="font-semibold text-foreground">{title}</h2>
          <p className="mt-1 max-w-[75ch] text-sm text-muted-foreground">{hint}</p>
        </div>
        <Switch aria-label={title} checked={checked} disabled={disabled} onCheckedChange={onChange} />
      </div>
      {children}
    </div>
  )
}

/** Saved when the field is left, and only if the number has changed. */
function NumberField({ label, value, min, max, disabled, onSave }: {
  label: string; value: number; min: number; max: number; disabled: boolean; onSave: (value: number) => void
}) {
  const [typed, setTyped] = useState(String(value))
  const leave = () => {
    const next = Math.min(Math.max(Math.round(Number(typed)) || value, min), max)
    setTyped(String(next))
    if (next !== value) onSave(next)
  }
  return (
    <label className="flex items-center gap-3 text-sm text-foreground">
      {label}
      <Input type="number" min={min} max={max} value={typed} disabled={disabled} onChange={(e) => setTyped(e.target.value)} onBlur={leave} className="w-24" />
    </label>
  )
}

export function IpBansManager({ initial, t }: { initial: IpBansAdminData; t: Dict }) {
  const router = useRouter()
  const { locale } = useAdminI18n()
  const [pending, start] = useAdminTransition()
  const [settings, setSettings] = useState(initial.settings)
  const [ip, setIp] = useState('')
  const [reason, setReason] = useState('')
  const [duration, setDuration] = useState('forever')
  const [now] = useState(() => Date.now())

  const saveSettings = (patch: Partial<IpBanSettings>) => {
    const before = settings
    const next = { ...before, ...patch }
    setSettings(next)
    start(async () => {
      let saved = false
      try {
        saved = (await saveIpBanSettingsAction(next)).ok
      } finally {
        // A switch must not look on while the protection is off.
        if (!saved) setSettings(before)
      }
      if (saved) toast.success(t.saved)
      else toast.error(t.failed)
      router.refresh()
    })
  }

  const add = () => {
    start(async () => {
      const res = await addIpBanAction(
        ip,
        reason,
        duration === 'forever' ? null : Number(duration),
      )
      if (!res.ok) {
        toast.error(
          res.error === 'invalid_ip' ? t.invalidIp : res.error === 'own_ip' ? t.ownIp : t.failed,
        )
        return
      }
      toast.success(t.added)
      setIp('')
      setReason('')
      router.refresh()
    })
  }

  const remove = (id: number) => {
    start(async () => {
      const res = await removeIpBanAction(id)
      if (!res.ok) toast.error(t.failed)
      else toast.success(t.removed)
      router.refresh()
    })
  }

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">{t.title}</h1>
        <p className="text-sm text-muted-foreground">{t.subtitle}</p>
      </header>

      <Card className="flex flex-col gap-5 p-5">
        <Setting title={t.autoBanTitle} hint={t.autoBanHint} checked={settings.autoBanEnabled} disabled={pending} onChange={(autoBanEnabled) => saveSettings({ autoBanEnabled })}>
          <NumberField label={t.autoBanMinutes} value={settings.autoBanMinutes} min={1} max={10080} disabled={pending} onSave={(autoBanMinutes) => saveSettings({ autoBanMinutes })} />
        </Setting>
        <Setting title={t.botTitle} hint={t.botHint} checked={settings.botLimitEnabled} disabled={pending} onChange={(botLimitEnabled) => saveSettings({ botLimitEnabled })}>
          <NumberField label={t.botPerMinute} value={settings.botLimitPerMinute} min={30} max={10000} disabled={pending} onSave={(botLimitPerMinute) => saveSettings({ botLimitPerMinute })} />
        </Setting>
        <Setting title={t.alertsTitle} hint={t.alertsHint} checked={settings.alertsEnabled} disabled={pending} onChange={(alertsEnabled) => saveSettings({ alertsEnabled })} />
      </Card>

      <Card className="flex flex-col gap-3 p-5">
        <h2 className="font-semibold text-foreground">{t.addTitle}</h2>
        <div className="flex flex-wrap gap-2">
          <Input
            value={ip}
            onChange={(e) => setIp(e.target.value)}
            placeholder={t.ipPlaceholder}
            aria-label={t.ipPlaceholder}
            className="w-56"
          />
          <Input
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={t.reasonPlaceholder}
            aria-label={t.reasonPlaceholder}
            className="w-64"
          />
          <select
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
            aria-label={t.duration}
            className="h-10 rounded-md border border-input bg-background px-3 text-sm text-foreground"
          >
            <option value="10">{t.duration10m}</option>
            <option value="60">{t.duration1h}</option>
            <option value="1440">{t.duration24h}</option>
            <option value="forever">{t.durationForever}</option>
          </select>
          <Button onClick={add} disabled={pending || !ip.trim()}>
            {pending ? <Loader2 className="animate-spin" /> : null}
            {t.add}
          </Button>
        </div>
      </Card>

      <Card className="overflow-x-auto p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t.colIp}</TableHead>
              <TableHead>{t.colReason}</TableHead>
              <TableHead>{t.colSource}</TableHead>
              <TableHead>{t.colUntil}</TableHead>
              <TableHead>{t.colCreated}</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {initial.bans.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-muted-foreground">
                  {t.empty}
                </TableCell>
              </TableRow>
            ) : (
              initial.bans.map((ban) => {
                const expired =
                  ban.bannedUntil !== null && new Date(ban.bannedUntil).getTime() <= now
                return (
                  <TableRow key={ban.id} className={expired ? 'opacity-50' : undefined}>
                    <TableCell className="font-mono">{ban.ip}</TableCell>
                    <TableCell className="max-w-64 truncate">{ban.reason || '—'}</TableCell>
                    <TableCell>
                      <Badge variant="outline">
                        {ban.source === 'auto' ? t.sourceAuto : t.sourceManual}
                        {ban.source === 'auto' && ban.hits > 1 ? ` ×${ban.hits}` : ''}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {ban.bannedUntil === null
                        ? t.forever
                        : expired
                          ? t.expired
                          : formatDate(ban.bannedUntil, locale)}
                    </TableCell>
                    <TableCell>{formatDate(ban.createdAt, locale)}</TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={t.remove}
                        title={t.remove}
                        disabled={pending}
                        onClick={() => remove(ban.id)}
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                )
              })
            )}
          </TableBody>
        </Table>
      </Card>
    </div>
  )
}
