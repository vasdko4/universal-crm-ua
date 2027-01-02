'use client'

import { useState } from 'react'
import { MapPin, Plus, X } from 'lucide-react'
import { findCourierStart, searchStreets } from '@/app/actions/courier'
import { AddressInput } from '@/components/shop/address-input'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { parseZone, plainCity, sameCity, zoneText, ZONE_MAX_CITIES, ZONE_MAX_KM, ZONE_MAX_TEXT, type Zone } from '@/lib/delivery/zone'
import { toast } from '@/lib/admin-toast'
import { useAdminI18n } from '@/lib/i18n/admin/context'
import { cn } from '@/lib/utils'
import { CityInput } from './city-input'

type Mode = 'all' | Zone['type']
type Circle = Extract<Zone, { type: 'circle' }>

/** Each way keeps what was entered, so the owner can look at another one and come back. */
export type ZoneDraft = {
  mode: Mode
  cities: string[]
  start: Pick<Circle, 'center' | 'from'> | null
  km: string
  /** Drawn on the map of an older version. */
  area: Extract<Zone, { type: 'area' }> | null
}

export function zoneDraft(raw: string): ZoneDraft {
  const zone = parseZone(raw)
  return {
    mode: zone?.type ?? 'all',
    cities: zone?.type === 'cities' ? zone.cities : [],
    start: zone?.type === 'circle' ? { center: zone.center, from: zone.from } : null,
    km: zone?.type === 'circle' ? String(zone.km) : '10',
    area: zone?.type === 'area' ? zone : null,
  }
}

/** What to save; null while the zone is not finished. */
export function zoneOfDraft(d: ZoneDraft): string | null {
  if (d.mode === 'all') return ''
  if (d.mode === 'area') return d.area && zoneText(d.area)
  if (d.mode === 'cities') return d.cities.length > 0 ? zoneText({ type: 'cities', cities: d.cities }) : null
  const km = Number(d.km.trim().replace(',', '.'))
  return d.start && km > 0 && km <= ZONE_MAX_KM ? zoneText({ type: 'circle', ...d.start, km }) : null
}

type Part = { value: ZoneDraft; onChange: (d: ZoneDraft) => void; disabled?: boolean }

function Cities({ value, onChange, disabled }: Part) {
  const t = useAdminI18n().dict.delivery
  const [text, setText] = useState('')

  function add(name: string) {
    const city = name.trim().slice(0, 120)
    if (!plainCity(city)) return
    setText('')
    if (value.cities.some((c) => sameCity(c, city))) return
    const cities = [...value.cities, city]
    if (cities.length > ZONE_MAX_CITIES || zoneText({ type: 'cities', cities }).length > ZONE_MAX_TEXT) return void toast.error(t.zoneFull)
    onChange({ ...value, cities })
  }

  return (
    <>
      <p className="text-xs text-muted-foreground">{t.zoneCitiesHint}</p>
      <fieldset disabled={disabled} className="flex flex-col gap-1.5">
        <Label htmlFor="courier-city">{t.zoneCity}</Label>
        <div className="flex gap-2">
          <div
            className="min-w-0 flex-1"
            onKeyDown={(e) => {
              // A suggestion chosen with Enter is already taken by the field.
              if (e.key !== 'Enter' || e.defaultPrevented || e.nativeEvent.isComposing) return
              e.preventDefault()
              add(text)
            }}
          >
            <CityInput id="courier-city" value={text} onChange={setText} onPick={(c) => add(c.name)} />
          </div>
          <Button type="button" variant="outline" disabled={!plainCity(text)} onClick={() => add(text)}>
            <Plus className="size-4" /> {t.zoneAdd}
          </Button>
        </div>
      </fieldset>
      {value.cities.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {value.cities.map((city) => (
            <li key={city} className="flex items-center gap-1 rounded-full border bg-muted/40 py-1 pl-3 pr-1 text-sm">
              <span className="break-words">{city}</span>
              <button
                type="button"
                disabled={disabled}
                aria-label={t.zoneRemove.replace('{city}', city)}
                onClick={() => onChange({ ...value, cities: value.cities.filter((c) => c !== city) })}
                className="flex size-6 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

function Distance({ value, onChange, disabled }: Part) {
  const t = useAdminI18n().dict.delivery
  const [city, setCity] = useState({ name: '', ref: '' })
  const [street, setStreet] = useState('')
  const [rough, setRough] = useState(false)

  async function settle(name: string) {
    const found = await findCourierStart(city.ref, name).catch(() => null)
    if (!found) return void toast.error(t.zoneNoPlace)
    setRough(!found.exact)
    onChange({ ...value, start: { center: found.point, from: `${city.name}, ${name.trim()}`.slice(0, 300) } })
  }

  return (
    <>
      <p className="text-xs text-muted-foreground">{t.zoneCircleHint}</p>
      <fieldset disabled={disabled} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="courier-from-city">{t.zoneCity}</Label>
          <CityInput
            id="courier-from-city"
            value={city.name}
            onChange={(name) => {
              setCity({ name, ref: '' })
              setStreet('')
            }}
            onPick={({ name, ref }) => setCity({ name, ref })}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="courier-from-street">{t.zoneStreet}</Label>
          <AddressInput
            key={city.ref}
            id="courier-from-street"
            value={street}
            onChange={setStreet}
            onSettled={(name) => void settle(name)}
            search={city.ref ? (text) => searchStreets(city.ref, text) : undefined}
            min={2}
            label={t.zoneStreet}
            placeholder={t.zoneStreetPlaceholder}
          />
        </div>
      </fieldset>
      {value.start && (
        <p role="status" className="flex items-start gap-2 text-sm">
          <MapPin className="mt-0.5 size-4 shrink-0 text-primary" />
          {value.start.from ? t.zoneFrom.replace('{address}', value.start.from) : t.zoneFromOld}
        </p>
      )}
      {value.start && rough && <p className="text-xs text-muted-foreground">{t.zoneRough}</p>}
      <div className="flex items-center gap-2">
        <Label htmlFor="courier-km">{t.zoneKm}</Label>
        <Input id="courier-km" inputMode="decimal" className="w-24" value={value.km} disabled={disabled} onChange={(e) => onChange({ ...value, km: e.target.value })} />
      </div>
    </>
  )
}

export function CourierZoneField(props: Part) {
  const { value, onChange, disabled } = props
  const t = useAdminI18n().dict.delivery
  const modes: [Mode, string][] = [['all', t.zoneAll], ['cities', t.zoneCities], ['circle', t.zoneCircle]]
  if (value.area) modes.push(['area', t.zoneArea])

  return (
    <div className="flex flex-col gap-3 rounded-lg border p-4">
      <p className="text-sm font-medium">{t.zoneTitle}</p>
      <div className={cn('grid grid-cols-1 gap-2', value.area ? 'sm:grid-cols-2' : 'sm:grid-cols-3')} role="radiogroup" aria-label={t.zoneTitle}>
        {modes.map(([mode, label]) => (
          <button
            key={mode}
            type="button"
            role="radio"
            aria-checked={value.mode === mode}
            disabled={disabled}
            onClick={() => onChange({ ...value, mode })}
            className={cn(
              'rounded-lg border px-3 py-2 text-sm transition-colors disabled:opacity-60',
              value.mode === mode ? 'border-primary bg-primary/10 font-medium' : 'text-muted-foreground hover:bg-muted',
            )}
          >
            {label}
          </button>
        ))}
      </div>
      {value.mode === 'cities' && <Cities {...props} />}
      {value.mode === 'circle' && <Distance {...props} />}
      {value.mode === 'area' && <p className="text-xs text-muted-foreground">{t.zoneAreaHint}</p>}
      {value.mode !== 'all' && <p className="text-xs text-muted-foreground">{t.zoneNote}</p>}
    </div>
  )
}
