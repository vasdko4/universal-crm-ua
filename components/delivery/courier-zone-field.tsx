'use client'

import { useState } from 'react'
import { Undo2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { parseZone, zoneText, ZONE_MAX_KM, ZONE_MAX_POINTS, type Point } from '@/lib/delivery/zone'
import { useAdminI18n } from '@/lib/i18n/admin/context'
import { cn } from '@/lib/utils'
import { CourierMap } from './courier-map'

type Mode = 'all' | 'circle' | 'area'

/** What is on the map; `text` is null while the zone is not finished. */
export type ZoneDraft = { mode: Mode; points: Point[]; km: string }

export function zoneDraft(raw: string): ZoneDraft {
  const zone = parseZone(raw)
  if (zone?.type === 'circle') return { mode: 'circle', points: [zone.center], km: String(zone.km) }
  return { mode: zone ? 'area' : 'all', points: zone ? zone.points : [], km: '10' }
}

const kmOf = (d: ZoneDraft) => {
  const km = Number(d.km.trim().replace(',', '.'))
  return km > 0 && km <= ZONE_MAX_KM ? km : 0
}

export function zoneOfDraft(d: ZoneDraft): string | null {
  if (d.mode === 'all') return ''
  if (d.mode === 'area') return d.points.length >= 3 ? zoneText({ type: 'area', points: d.points }) : null
  return d.points[0] && kmOf(d) ? zoneText({ type: 'circle', center: d.points[0], km: kmOf(d) }) : null
}

export function CourierZoneField({ value, onChange, disabled }: { value: ZoneDraft; onChange: (d: ZoneDraft) => void; disabled?: boolean }) {
  const t = useAdminI18n().dict.delivery
  // Points of the other kind come back when the owner changes their mind.
  const [kept, setKept] = useState<Partial<Record<Mode, Point[]>>>({})
  const modes: [Mode, string][] = [['all', t.zoneAll], ['circle', t.zoneCircle], ['area', t.zoneArea]]

  function choose(mode: Mode) {
    if (mode === value.mode) return
    setKept({ ...kept, [value.mode]: value.points })
    onChange({ ...value, mode, points: kept[mode] ?? [] })
  }

  const press = (p: Point) => {
    if (value.mode === 'circle') onChange({ ...value, points: [p] })
    else if (value.points.length < ZONE_MAX_POINTS) onChange({ ...value, points: [...value.points, p] })
  }

  return (
    <div className="flex flex-col gap-3 rounded-lg border p-4">
      <p className="text-sm font-medium">{t.zoneTitle}</p>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3" role="radiogroup" aria-label={t.zoneTitle}>
        {modes.map(([mode, label]) => (
          <button
            key={mode}
            type="button"
            role="radio"
            aria-checked={value.mode === mode}
            disabled={disabled}
            onClick={() => choose(mode)}
            className={cn(
              'rounded-lg border px-3 py-2 text-sm transition-colors disabled:opacity-60',
              value.mode === mode ? 'border-primary bg-primary/10 font-medium' : 'text-muted-foreground hover:bg-muted',
            )}
          >
            {label}
          </button>
        ))}
      </div>
      {value.mode !== 'all' && (
        <>
          <p className="text-xs text-muted-foreground">{value.mode === 'circle' ? t.zoneCircleHint : t.zoneAreaHint}</p>
          {value.mode === 'circle' ? (
            <div className="flex items-center gap-2">
              <Label htmlFor="courier-km">{t.zoneKm}</Label>
              <Input id="courier-km" inputMode="decimal" className="w-24" value={value.km} disabled={disabled} onChange={(e) => onChange({ ...value, km: e.target.value })} />
            </div>
          ) : (
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="self-start"
              disabled={disabled || value.points.length === 0}
              onClick={() => onChange({ ...value, points: value.points.slice(0, -1) })}
            >
              <Undo2 className="size-4" /> {t.zoneUndo}
            </Button>
          )}
          <CourierMap key={value.mode} points={value.points} km={value.mode === 'circle' ? kmOf(value) : undefined} onPress={disabled ? undefined : press} label={t.zoneTitle} />
          <p className="text-xs text-muted-foreground">{t.zoneNote}</p>
        </>
      )}
    </div>
  )
}
