'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Bike, Loader2, MapPin, Save } from 'lucide-react'
import { updateDeliveryMethod } from '@/app/actions/settings'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { toast } from '@/lib/admin-toast'
import type { DeliveryMethod } from '@/lib/db/schema'
import { useAdminTransition } from '@/lib/hooks/use-admin-transition'
import { useAdminI18n } from '@/lib/i18n/admin/context'
import { CourierZoneField, zoneDraft, zoneOfDraft } from './courier-zone-field'
import { DeliveryPriceFields } from './delivery-price-fields'
import { GoogleKeysField, keyDrafts, keysOfDrafts } from './google-keys-field'

const KEYS_PAGE = 'https://console.cloud.google.com/apis/library/places.googleapis.com'

export function CourierCard({ method }: { method: DeliveryMethod }) {
  const router = useRouter()
  const { dict, canWrite } = useAdminI18n()
  const t = dict.delivery
  const canEdit = canWrite('delivery')
  const [isPending, startTransition] = useAdminTransition()
  const config = (method.config ?? {}) as Record<string, string>
  const [isActive, setIsActive] = useState(method.isActive ?? false)
  const [form, setForm] = useState({
    cash: config.cash ?? '',
    noteUk: config.noteUk ?? '',
    noteRu: config.noteRu ?? '',
  })
  const [price, setPrice] = useState({ price: config.price ?? '', freeFrom: config.freeFrom ?? '' })
  const [keys, setKeys] = useState(() => keyDrafts(config.googleKeys))
  const [savedKeys, setSavedKeys] = useState(config.googleKeys)
  // After a save the server knows the new keys by their ids.
  if (savedKeys !== config.googleKeys) {
    setSavedKeys(config.googleKeys)
    setKeys(keyDrafts(config.googleKeys))
  }
  const [zone, setZone] = useState(() => zoneDraft(config.zone ?? ''))
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }))

  function save() {
    const googleKeys = keysOfDrafts(keys)
    if (googleKeys === null) return void toast.error(t.courierDailyInvalid)
    const where = zoneOfDraft(zone)
    if (where === null) return void toast.error(zone.mode === 'cities' ? t.zoneCitiesInvalid : t.zoneCircleInvalid)
    startTransition(async () => {
      const result = await updateDeliveryMethod('courier', {
        isActive,
        config: { ...form, ...price, googleKeys, zone: where },
      })
      if (!result.ok) return void toast.error(result.message)
      toast.success(result.message)
      router.refresh()
    })
  }

  const field = (key: 'noteUk' | 'noteRu', label: string) => (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={`courier-${key}`}>{label}</Label>
      <Input id={`courier-${key}`} value={form[key]} maxLength={200} disabled={!canEdit} onChange={(e) => set({ [key]: e.target.value })} />
    </div>
  )

  return (
    <Card data-testid="courier-card">
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3 space-y-0">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Bike className="size-5" />
          </div>
          <div>
            <CardTitle className="text-base">{t.courierTitle}</CardTitle>
            <p className="mt-0.5 text-xs text-muted-foreground">{t.courierDesc}</p>
          </div>
        </div>
        {method.isActive ? (
          <Badge className="bg-success/15 text-success hover:bg-success/25">{t.badgeActive}</Badge>
        ) : (
          <Badge variant="secondary">{t.badgeDisabled}</Badge>
        )}
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-4 rounded-lg border p-3">
          <Label htmlFor="courier-active">{t.courierToggle}</Label>
          <Switch id="courier-active" checked={isActive} disabled={!canEdit} onCheckedChange={setIsActive} />
        </div>
        <div className="flex items-center justify-between gap-4 rounded-lg border p-3">
          <div>
            <Label htmlFor="courier-cash">{t.courierCash}</Label>
            <p className="text-xs text-muted-foreground">{t.courierCashHint}</p>
          </div>
          <Switch id="courier-cash" checked={form.cash === '1'} disabled={!canEdit} onCheckedChange={(v) => set({ cash: v ? '1' : '' })} />
        </div>
        <div className="flex flex-col gap-2">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {field('noteUk', t.courierNoteUk)}
            {field('noteRu', t.courierNoteRu)}
          </div>
          <p className="text-xs text-muted-foreground">{t.courierNoteHint}</p>
        </div>
        <DeliveryPriceFields value={price} onChange={setPrice} disabled={!canEdit} hint={t.courierPriceHint} />
        <CourierZoneField value={zone} onChange={setZone} disabled={!canEdit} />
        <div className="flex flex-col gap-3 rounded-lg border bg-muted/30 p-4">
          <p className="flex items-center gap-2 text-sm font-medium">
            <MapPin className="size-4 text-primary" /> {t.courierGoogle}
          </p>
          <p className="text-xs text-muted-foreground">
            {t.courierGoogleHint}{' '}
            <a href={KEYS_PAGE} target="_blank" rel="noreferrer" className="text-primary underline underline-offset-2">Google Cloud</a>
          </p>
          <GoogleKeysField value={keys} onChange={setKeys} used={JSON.parse(config.googleUsed || '{}')} disabled={!canEdit} />
        </div>
        <Button onClick={save} disabled={isPending || !canEdit} className="self-end">
          {isPending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
          {dict.common.save}
        </Button>
      </CardContent>
    </Card>
  )
}
