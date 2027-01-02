import { isRateLimited } from '@/lib/api/rate-limit'
import { reportError } from '@/lib/server-errors'
import { restGoogleKey, usableGoogleKeys } from './google-keys'
import { courierOptions, placeDetails, suggestAddresses, type Place, type Suggestion } from './google-places'
import { placeOfStreet } from './np-streets'
import { hasRegion, inZone, sameCity, type Point } from './zone'

/** City and street, `cityRef` when the city is from the Nova Poshta directory, or one line for Google. */
export type CourierPlace = { city?: string | null; cityRef?: string | null; street?: string | null; address?: string | null }
/** `unknown`: nobody could tell, the order is taken and the staff see it in its history. */
export type ZoneAnswer = { status: 'inside' | 'outside' | 'unknown'; city?: string; street?: string; house?: string }

const DAY = 86_400_000
/** How far a street may lie from the middle of its town, km. */
const TOWN_KM = 5
const KEEP = 6 * 3_600_000
/** Actions and pages are separate bundles; the picked line must find the id its suggestion came with. */
const shared = globalThis as { __courierPlaces?: Map<string, { until: number; placeId: string; place?: Place }> }
const places = (shared.__courierPlaces ??= new Map())

function remember(text: string, placeId: string, place?: Place) {
  if (places.size > 2000) for (const key of [...places.keys()].slice(0, 1000)) places.delete(key)
  places.set(text, { until: Date.now() + KEEP, placeId, place })
}

type Method = Parameters<typeof courierOptions>[0]
type Answer<T> = ({ ok: true } & T) | { ok: false; error: string; key?: boolean }

/** Asks Google with the first key that has something left today and is not refused. */
async function withKey<T>(courier: Method, ip: string, ask: (key: string) => Promise<Answer<T>>): Promise<({ ok: true } & T) | null> {
  if (!courierOptions(courier).hasSearch) return null
  // Google bills each request to the shop: one visitor may not spend the day's share of everybody.
  if (await isRateLimited('courier-address', ip, 30)) return null
  if (await isRateLimited('courier-address-day', ip, 100, DAY)) return null
  for await (const { id, key } of usableGoogleKeys(courier)) {
    const res = await ask(key)
    if (res.ok) return res
    void reportError('courier.address', new Error(res.error))
    if (!res.key) return null
    restGoogleKey(id)
  }
  return null
}

export async function googleSuggestions(courier: Method, text: string, locale: 'uk' | 'ru', ip: string): Promise<Suggestion[]> {
  const { zone } = courierOptions(courier)
  const items = (await withKey(courier, ip, (key) => suggestAddresses(key, text, locale, zone)))?.items ?? []
  for (const s of items) remember(s.text, s.placeId)
  return items
}

async function locate(courier: Method, text: string, ip: string): Promise<Place | null> {
  let known = places.get(text)
  if (known && known.until < Date.now()) known = undefined
  if (known?.place) return known.place
  // Typed to the end without choosing: the first suggestion is what Google takes it for.
  const placeId = known?.placeId || (await googleSuggestions(courier, text, 'uk', ip))[0]?.placeId
  if (!placeId) return null
  const place = (await withKey(courier, ip, (key) => placeDetails(key, placeId)))?.place ?? null
  if (place) remember(text, placeId, place)
  return place
}

async function inCities(courier: Method, cities: string[], at: CourierPlace, ip: string): Promise<ZoneAnswer> {
  const goes = (name: string) => cities.some((c) => sameCity(c, name))
  const city = at.city?.trim()
  if (city) {
    if (goes(city)) return { status: 'inside' }
    // Typed by hand: it may be a mistake or another language, people will see.
    return { status: hasRegion(city) ? 'outside' : 'unknown' }
  }
  const address = at.address?.trim().slice(0, 400)
  if (!address) return { status: 'unknown' }
  // The city often stands in the line itself, then no paid request is needed.
  if (address.split(',').some(goes)) return { status: 'inside' }
  const place = courierOptions(courier).hasSearch ? await locate(courier, address, ip) : null
  if (!place?.city) return { status: 'unknown' }
  return goes(place.city) ? { status: 'inside' } : { status: 'outside', city: place.city, street: place.street, house: place.house }
}

/** The same answer for the form and for the order itself: the form can be skipped, the order cannot. */
export async function courierZone(courier: Method, at: CourierPlace, ip: string): Promise<ZoneAnswer> {
  const { zone, hasSearch } = courierOptions(courier)
  if (zone === null) return { status: 'inside' }
  if (!zone) return { status: 'unknown' }
  if (zone.type === 'cities') return inCities(courier, zone.cities, at, ip)
  let point: Point | null = null
  let exact = true
  let parts: Partial<Place> = {}
  if (at.cityRef && at.street) {
    const found = await placeOfStreet(at.cityRef, at.street)
    if (found) ({ point, exact } = found)
  } else if (hasSearch && at.address?.trim()) {
    const place = await locate(courier, at.address.trim().slice(0, 400), ip)
    if (place) {
      point = place
      parts = { city: place.city, street: place.street, house: place.house }
    }
  }
  if (!point) return { status: 'unknown' }
  if (!exact) {
    // Only the town is known: near the edge people decide, nobody is refused or promised by a guess.
    if (zone.type !== 'circle') return { status: 'unknown' }
    if (zone.km > TOWN_KM && inZone({ ...zone, km: zone.km - TOWN_KM }, point)) return { status: 'inside' }
    return { status: inZone({ ...zone, km: zone.km + TOWN_KM }, point) ? 'unknown' : 'outside' }
  }
  if (inZone(zone, point)) return { status: 'inside' }
  return { status: 'outside', ...parts }
}
