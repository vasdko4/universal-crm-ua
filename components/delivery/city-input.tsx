'use client'

import { useRef } from 'react'
import { searchCities, type NpCity } from '@/app/actions/nova-poshta'
import { AddressInput } from '@/components/shop/address-input'
import { useAdminI18n } from '@/lib/i18n/admin/context'

/** A settlement typed by hand or taken from the suggestions of Nova Poshta. */
export function CityInput({ id, value, onChange, onPick }: {
  id: string
  value: string
  onChange: (text: string) => void
  /** Only for a name of the directory; a typed one stays just text. */
  onPick: (city: NpCity) => void
}) {
  const t = useAdminI18n().dict.delivery
  const known = useRef(new Map<string, NpCity>())
  return (
    <AddressInput
      id={id}
      value={value}
      onChange={onChange}
      onSettled={(name) => {
        const city = known.current.get(name)
        if (city) onPick(city)
      }}
      search={async (text) => {
        const found = await searchCities(text)
        for (const c of found) known.current.set(c.name, c)
        return found.map((c) => c.name)
      }}
      min={2}
      label={t.zoneCity}
      placeholder={t.zoneCityPlaceholder}
    />
  )
}
