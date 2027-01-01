'use client'

import { useState } from 'react'
import { searchStreets } from '@/app/actions/courier'
import { searchWarehouses, type NpCity } from '@/app/actions/nova-poshta'
import { CityInput } from '@/components/delivery/city-input'
import { AddressInput } from '@/components/shop/address-input'
import { Label } from '@/components/ui/label'
import { useAdminI18n } from '@/lib/i18n/admin/context'

/** Brought to the door: the place is an address, not a branch. */
export const isDoorDelivery = (method: string | null | undefined) => method === 'courier' || method === 'np_courier'

export type DeliveryPlace = { city: string; place: string }

export const placeFields = (method: string | null | undefined, { city, place }: DeliveryPlace) => ({
  deliveryCity: city.trim(),
  ...(isDoorDelivery(method) ? { deliveryAddress: place.trim() } : { deliveryBranch: place.trim() }),
})

/** City and street or branch of an order: typed by hand, suggestions only help. */
export function DeliveryPlaceFields({ method, value, onChange }: { method: string | null; value: DeliveryPlace; onChange: (value: DeliveryPlace) => void }) {
  const t = useAdminI18n().dict.orders
  const [city, setCity] = useState<NpCity | null>(null)
  const door = isDoorDelivery(method)
  let search: ((text: string) => Promise<string[]>) | undefined
  if (city && door) search = (text) => searchStreets(city.ref, text)
  if (city && method === 'nova_poshta') search = async (text) => (await searchWarehouses(city.deliveryCityRef || city.ref, text)).map((w) => w.name)

  return (
    <>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="order-city">{t.city}</Label>
        <CityInput
          id="order-city"
          value={value.city}
          onChange={(text) => {
            setCity(null)
            onChange({ ...value, city: text })
          }}
          onPick={setCity}
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="order-place">{door ? t.doorAddress : t.branch}</Label>
        <AddressInput
          key={city?.ref ?? ''}
          id="order-place"
          value={value.place}
          onChange={(place) => onChange({ ...value, place })}
          search={search}
          min={door ? 2 : 1}
          label={door ? t.doorAddress : t.branch}
          placeholder={door ? t.doorPlaceholder : t.branch}
        />
      </div>
    </>
  )
}
