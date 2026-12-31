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

export function IpBansManager({ initial, t }: { initial: IpBansAdminData; t: Dict }) {
  const router = useRouter()
  const { locale } = useAdminI18n()
  const [pending, start] = useAdminTransition()
  const [enabled, setEnabled] = useState(initial.settings.autoBanEnabled)
  const [minutes, setMinutes] = useState(String(initial.settings.autoBanMinutes))
  const [ip, setIp] = useState('')
  const [reason, setReason] = useState('')
  const [duration, setDuration] = useState('forever')
  const [now] = useState(() => Date.now())

  const saveSettings = (nextEnabled: boolean, nextMinutes: string) => {
    start(async () => {
      const res = await saveIpBanSettingsAction(nextEnabled, Number(nextMinutes) || 10)
      if (!res.ok) toast.error(t.failed)
      else toast.success(t.saved)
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

      <Card className="flex flex-col gap-4 p-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-semibold text-foreground">{t.autoBanTitle}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{t.autoBanHint}</p>
          </div>
          <Switch
            checked={enabled}
            disabled={pending}
            onCheckedChange={(v) => {
              setEnabled(v)
              saveSettings(v, minutes)
            }}
          />
        </div>
        <label className="flex items-center gap-3 text-sm text-foreground">
          {t.autoBanMinutes}
          <Input
            type="number"
            min={1}
            max={10080}
            value={minutes}
            disabled={pending}
            onChange={(e) => setMinutes(e.target.value)}
            onBlur={() => {
              if (Number(minutes) !== initial.settings.autoBanMinutes) saveSettings(enabled, minutes)
            }}
            className="w-24"
          />
        </label>
      </Card>

      <Card className="flex flex-col gap-3 p-5">
        <h2 className="font-semibold text-foreground">{t.addTitle}</h2>
        <div className="flex flex-wrap gap-2">
          <Input
            value={ip}
            onChange={(e) => setIp(e.target.value)}
            placeholder={t.ipPlaceholder}
            className="w-56"
          />
          <Input
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={t.reasonPlaceholder}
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
