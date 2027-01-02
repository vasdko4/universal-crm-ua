'use client'

import { useState } from 'react'
import { useAdminTransition } from '@/lib/hooks/use-admin-transition'
import { useRouter } from 'next/navigation'
import { toast } from '@/lib/admin-toast'
import { updateDeliveryMethod } from '@/app/actions/settings'
import { loadNovaPoshtaSender } from '@/app/actions/nova-poshta'
import type { DeliveryMethod } from '@/lib/db/schema'
import { DeliveryPriceFields, type DeliveryPriceForm } from './delivery-price-fields'
import { CourierCard } from './courier-card'
import { NovaPoshtaSearch } from './nova-poshta-search'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { COD_MODES, parseCodMode, parseWeightKg, type CodMode } from '@/lib/delivery/ttn'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Loader2, Save, Truck, PackageCheck, Lock } from 'lucide-react'
import { useAdminI18n } from '@/lib/i18n/admin/context'
import { SecretClear } from '@/components/settings/secret-clear'

function priceFormOf(method: DeliveryMethod): DeliveryPriceForm {
  const config = (method.config ?? {}) as Record<string, string>
  return { price: config.price ?? '', freeFrom: config.freeFrom ?? '' }
}

function NovaPoshtaCard({ method }: { method: DeliveryMethod }) {
  const router = useRouter()
  const { dict: t, canWrite } = useAdminI18n()
  const canEdit = canWrite('delivery')
  const [isPending, startTransition] = useAdminTransition()
  const initialConfig = (method.config ?? {}) as Record<string, string>
  // The server never sends the stored key — only whether one exists.
  const hasStoredApiKey =
    (method as { hasSecret?: Record<string, boolean> }).hasSecret?.apiKey === true
  const [apiKey, setApiKey] = useState('')
  const [senderCityRef, setSenderCityRef] = useState(initialConfig.senderCityRef ?? '')
  const [senderRef, setSenderRef] = useState(initialConfig.senderRef ?? '')
  const [senderAddressRef, setSenderAddressRef] = useState(initialConfig.senderAddressRef ?? '')
  const [contactSenderRef, setContactSenderRef] = useState(initialConfig.contactSenderRef ?? '')
  const [senderPhone, setSenderPhone] = useState(initialConfig.senderPhone ?? '')
  const [defaultWeight, setDefaultWeight] = useState(initialConfig.defaultWeight ?? '0.5')
  const [payerType, setPayerType] = useState(initialConfig.payerType === 'Recipient' ? 'Recipient' : 'Sender')
  const [ownPrice, setOwnPrice] = useState(priceFormOf(method))
  const [codMode, setCodMode] = useState<CodMode | null>(parseCodMode(initialConfig.codMode))

  const codLabels: Record<CodMode, string> = {
    transfer: t.delivery.npCodTransfer,
    control: t.delivery.npCodControl,
    manual: t.delivery.npCodManual,
  }

  function pullSender() {
    startTransition(async () => {
      const result = await loadNovaPoshtaSender(apiKey)
      if (!result.ok) {
        toast.error(result.error)
        return
      }
      setSenderCityRef(result.refs.senderCityRef)
      setSenderRef(result.refs.senderRef)
      setSenderAddressRef(result.refs.senderAddressRef)
      setContactSenderRef(result.refs.contactSenderRef)
      if (result.refs.senderPhone) setSenderPhone(result.refs.senderPhone)
      toast.success(
        result.refs.senderName
          ? `${result.refs.senderName}${result.refs.senderAddress ? ` · ${result.refs.senderAddress}` : ''}`
          : t.delivery.npSenderPulled,
      )
    })
  }

  function handleSave() {
    const weight = parseWeightKg(defaultWeight)
    if (defaultWeight.trim() && weight === null) {
      toast.error(t.delivery.npWeightInvalid)
      return
    }
    startTransition(async () => {
      const result = await updateDeliveryMethod('nova_poshta', {
        isActive: true,
        config: {
          apiKey,
          senderCityRef,
          senderRef,
          senderAddressRef,
          contactSenderRef,
          senderPhone,
          defaultWeight: weight === null ? '' : String(weight),
          codMode: codMode ?? '',
          payerType,
          ...ownPrice,
        },
      })
      if (result.ok) {
        toast.success(result.message)
        // Stored now; a key left in the field would be written again on every save.
        setApiKey('')
        router.refresh()
      } else {
        toast.error(result.message)
      }
    })
  }

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3 space-y-0">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
            <Truck className="size-5" />
          </div>
          <div>
            <CardTitle className="text-base">{method.name}</CardTitle>
            <p className="mt-0.5 text-xs text-muted-foreground">{t.delivery.npDesc}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge className="bg-success/15 text-success hover:bg-success/25">{t.delivery.badgeActive}</Badge>
          <Badge variant="outline" className="gap-1 text-muted-foreground">
            <Lock className="size-3" /> {t.delivery.badgeRequired}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <Label htmlFor="np-api-key">{t.delivery.npApiKeyLabel}</Label>
          <Input
            id="np-api-key"
            type="password"
            autoComplete="off"
            value={apiKey}
            placeholder={t.delivery.npApiKeyPlaceholder}
            onChange={(e) => setApiKey(e.target.value)}
            disabled={!canEdit}
          />
          <p className="text-xs text-muted-foreground">
            {apiKey.trim() || hasStoredApiKey ? t.delivery.npApiKeyHintReal : t.delivery.npApiKeyHintDemo}
          </p>
          {hasStoredApiKey && <SecretClear value={apiKey} onChange={setApiKey} disabled={!canEdit} />}
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="delivery-manager-npCitySenderRef">{t.delivery.npCitySenderRef}</Label>
            <Input id="delivery-manager-npCitySenderRef" value={senderCityRef} onChange={(e) => setSenderCityRef(e.target.value)} disabled={!canEdit} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="delivery-manager-npSenderRef">{t.delivery.npSenderRef}</Label>
            <Input id="delivery-manager-npSenderRef" value={senderRef} onChange={(e) => setSenderRef(e.target.value)} disabled={!canEdit} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="delivery-manager-npSenderAddressRef">{t.delivery.npSenderAddressRef}</Label>
            <Input id="delivery-manager-npSenderAddressRef" value={senderAddressRef} onChange={(e) => setSenderAddressRef(e.target.value)} disabled={!canEdit} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="delivery-manager-npContactSenderRef">{t.delivery.npContactSenderRef}</Label>
            <Input id="delivery-manager-npContactSenderRef" value={contactSenderRef} onChange={(e) => setContactSenderRef(e.target.value)} disabled={!canEdit} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="delivery-manager-npSenderPhoneLabel">{t.delivery.npSenderPhoneLabel}</Label>
            <Input id="delivery-manager-npSenderPhoneLabel" value={senderPhone} onChange={(e) => setSenderPhone(e.target.value)} placeholder="+380..." disabled={!canEdit} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="delivery-manager-npDefaultWeightLabel">{t.delivery.npDefaultWeightLabel}</Label>
            <Input id="delivery-manager-npDefaultWeightLabel" inputMode="decimal" value={defaultWeight} onChange={(e) => setDefaultWeight(e.target.value)} disabled={!canEdit} />
          </div>
          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <Label htmlFor="np-cod-mode">{t.delivery.npCodLabel}</Label>
            <Select value={codMode ?? ''} onValueChange={(v) => setCodMode(parseCodMode(v))} disabled={!canEdit}>
              <SelectTrigger id="np-cod-mode" className="w-full">
                <SelectValue placeholder={t.delivery.npCodUnset} />
              </SelectTrigger>
              <SelectContent>
                {COD_MODES.map((m) => (
                  <SelectItem key={m} value={m}>
                    {codLabels[m]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">{t.delivery.npCodHint}</p>
          </div>
          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <Label htmlFor="np-payer">{t.delivery.npPayerLabel}</Label>
            <Select value={payerType} onValueChange={setPayerType} disabled={!canEdit}>
              <SelectTrigger id="np-payer" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Sender">{t.delivery.npPayerSender}</SelectItem>
                <SelectItem value="Recipient">{t.delivery.npPayerRecipient}</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">{t.delivery.npPayerHint}</p>
          </div>
        </div>
        <DeliveryPriceFields value={ownPrice} onChange={setOwnPrice} disabled={!canEdit} />
        <p className="text-xs text-muted-foreground">{t.delivery.npPullHint}</p>
        <div className="flex flex-wrap justify-end gap-2">
          {canEdit && (
            <Button type="button" variant="outline" onClick={pullSender} disabled={isPending || (!apiKey.trim() && !hasStoredApiKey)}>
              {isPending ? <Loader2 className="size-4 animate-spin" /> : null}
              {t.delivery.npPullFromCabinet}
            </Button>
          )}
          <Button onClick={handleSave} disabled={isPending || !canEdit}>
            {isPending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
            {t.common.save}
          </Button>
        </div>
        <div className="rounded-lg border bg-muted/30 p-4">
          <div className="mb-3 flex items-center gap-2 text-sm font-medium">
            <PackageCheck className="size-4 text-primary" />
            {t.delivery.npCheckTitle}
          </div>
          <NovaPoshtaSearch />
        </div>
      </CardContent>
    </Card>
  )
}

/** A method with nothing but a switch and a price. */
function SimpleCard({ method, texts }: {
  method: DeliveryMethod
  texts: { title: string; desc: string; toggle: string; toggleDesc: string; on: string; off: string; priceHint?: string }
}) {
  const router = useRouter()
  const { dict: t, canWrite } = useAdminI18n()
  const canEdit = canWrite('delivery')
  const [isPending, startTransition] = useAdminTransition()
  const [isActive, setIsActive] = useState(method.isActive ?? false)

  const [ownPrice, setOwnPrice] = useState(priceFormOf(method))

  function savePrice() {
    startTransition(async () => {
      const result = await updateDeliveryMethod(method.code, { isActive, config: { ...ownPrice } })
      if (result.ok) {
        toast.success(result.message)
        router.refresh()
      } else {
        toast.error(result.message)
      }
    })
  }

  function handleToggle(next: boolean) {
    setIsActive(next)
    startTransition(async () => {
      const result = await updateDeliveryMethod(method.code, { isActive: next, config: {} })
      if (result.ok) {
        toast.success(next ? texts.on : texts.off)
        router.refresh()
      } else {
        toast.error(result.message)
        setIsActive(!next)
      }
    })
  }

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3 space-y-0">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-lg bg-warning/15 text-warning">
            <Truck className="size-5" />
          </div>
          <div>
            <CardTitle className="text-base">{texts.title}</CardTitle>
            <p className="mt-0.5 text-xs text-muted-foreground">{texts.desc}</p>
          </div>
        </div>
        {isActive ? (
          <Badge className="bg-success/15 text-success hover:bg-success/25">{t.delivery.badgeActive}</Badge>
        ) : (
          <Badge variant="secondary">{t.delivery.badgeDisabled}</Badge>
        )}
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex items-center justify-between rounded-lg border p-3">
          <div>
            <Label htmlFor={`${method.code}-active`}>{texts.toggle}</Label>
            <p className="text-xs text-muted-foreground">{texts.toggleDesc}</p>
          </div>
          <div className="flex items-center gap-2">
            {isPending && <Loader2 className="size-4 animate-spin text-muted-foreground" />}
            {canEdit && (
              <Switch
                id={`${method.code}-active`}
                checked={isActive}
                disabled={isPending}
                onCheckedChange={handleToggle}
              />
            )}
          </div>
        </div>
        <DeliveryPriceFields value={ownPrice} onChange={setOwnPrice} disabled={!canEdit} hint={texts.priceHint} />
        <Button onClick={savePrice} disabled={isPending || !canEdit} className="self-end">
          <Save className="size-4" />
          {t.common.save}
        </Button>
      </CardContent>
    </Card>
  )
}

export function DeliveryManager({ methods }: { methods: DeliveryMethod[] }) {
  const { dict: t, canWrite } = useAdminI18n()
  const canEdit = canWrite('delivery')
  const novaPoshta = methods.find((m) => m.code === 'nova_poshta')
  const ukrPoshta = methods.find((m) => m.code === 'ukrposhta')
  const npCourier = methods.find((m) => m.code === 'np_courier')
  const d = t.delivery
  const courier = methods.find((m) => m.code === 'courier')

  return (
    <div className="flex flex-col gap-6 p-4 md:p-6">
      <header className="flex flex-col gap-1">
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-semibold tracking-tight">{t.delivery.pageTitle}</h1>
          {!canEdit && <Badge variant="secondary">{t.common.readOnly}</Badge>}
        </div>
        <p className="text-sm text-muted-foreground">{t.delivery.pageSubtitle}</p>
      </header>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {novaPoshta && <NovaPoshtaCard method={novaPoshta} />}
        {ukrPoshta && (
          <SimpleCard
            method={ukrPoshta}
            texts={{
              title: ukrPoshta.name, desc: d.ukrDesc, toggle: d.ukrToggleLabel, toggleDesc: d.ukrToggleDesc,
              on: d.toastUkrEnabled, off: d.toastUkrDisabled,
            }}
          />
        )}
        {npCourier && (
          <SimpleCard
            method={npCourier}
            texts={{
              title: d.npCourierTitle, desc: d.npCourierDesc, toggle: d.npCourierToggle, toggleDesc: d.npCourierToggleDesc,
              on: d.npCourierOn, off: d.npCourierOff, priceHint: d.npCourierPriceHint,
            }}
          />
        )}
        {courier && <CourierCard method={courier} />}
      </div>
    </div>
  )
}
