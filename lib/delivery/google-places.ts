import { decryptSecret } from '@/lib/secrets'
import { parseZone, zoneBounds, type Point, type Zone } from './zone'

/**
 * Address suggestions for the courier: Google Places API (New), Autocomplete.
 * and the coordinates of the chosen one (Place Details, Essentials fields only).
 * Every request is billed on its own, 10 000 of each kind a month are free, so
 * the shop keeps a daily limit (`googleDaily`) that stays under it.
 */
const API = 'https://places.googleapis.com/v1'
/** Streets and houses only: names of companies may not be stored by Google's rules. */
const TYPES = ['street_address', 'premise', 'subpremise', 'route']
/** Without a bias Google looks around the server, which is often abroad. */
const UKRAINE = { low: { lat: 44.2, lng: 22.1 }, high: { lat: 52.4, lng: 40.3 } }
const toGoogle = (p: Point) => ({ latitude: p.lat, longitude: p.lng })

export const GOOGLE_DAILY_DEFAULT = 300
export const ADDRESS_MIN_LENGTH = 4

/** What the courier's row in delivery_methods says; the key never leaves the server. */
export function courierOptions(method: { code: string; config?: unknown } | undefined) {
  const c = (method?.code === 'courier' ? method.config ?? {} : {}) as Record<string, unknown>
  const text = (key: string) => String(c[key] ?? '').trim()
  const daily = Number(text('googleDaily') || GOOGLE_DAILY_DEFAULT)
  return {
    cash: c.cash === '1',
    hasSearch: text('apiKey') !== '',
    noteUk: text('noteUk'),
    noteRu: text('noteRu') || text('noteUk'),
    /** undefined: saved broken, so nobody can say where the courier goes. */
    zone: parseZone(text('zone')),
    daily: Number.isInteger(daily) && daily >= 0 ? daily : GOOGLE_DAILY_DEFAULT,
  }
}

export function courierApiKey(method: { config?: unknown } | undefined): string {
  return (decryptSecret(((method?.config ?? {}) as Record<string, string>).apiKey) || '').trim()
}

/** Every address is in Ukraine, so the country only takes room on a parcel. */
const withoutCountry = (text: string) => text.replace(/,\s*(Україна|Украина|Ukraine)\s*(,\s*\d{5})?$/i, '$2').trim()

type Failed = { ok: false; error: string }

async function ask<T>(apiKey: string, path: string, fields: string, body?: object): Promise<{ ok: true; data: T } | Failed> {
  try {
    const res = await fetch(`${API}/${path}`, {
      method: body ? 'POST' : 'GET',
      headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': apiKey, 'X-Goog-FieldMask': fields },
      body: body && JSON.stringify(body),
      cache: 'no-store',
      signal: AbortSignal.timeout(5_000),
    })
    const json = (await res.json().catch(() => null)) as (T & { error?: { message?: string } }) | null
    if (!res.ok || !json) return { ok: false, error: (json?.error?.message ?? `HTTP ${res.status}`).slice(0, 300) }
    return { ok: true, data: json }
  } catch {
    return { ok: false, error: 'places.googleapis.com не відповідає' }
  }
}

export type Suggestion = { text: string; placeId: string }

export async function suggestAddresses(
  apiKey: string,
  query: string,
  locale: 'uk' | 'ru',
  zone?: Zone | null,
): Promise<{ ok: true; items: Suggestion[] } | Failed> {
  const near = zone && zone.type !== 'cities' ? zoneBounds(zone) : UKRAINE
  const res = await ask<{ suggestions?: { placePrediction?: { placeId?: string; text?: { text?: string } } }[] }>(
    apiKey,
    'places:autocomplete',
    'suggestions.placePrediction.text.text,suggestions.placePrediction.placeId',
    {
      input: query,
      languageCode: locale,
      includedRegionCodes: ['ua'],
      includedPrimaryTypes: TYPES,
      locationBias: { rectangle: { low: toGoogle(near.low), high: toGoogle(near.high) } },
    },
  )
  if (!res.ok) return res
  const items = new Map<string, Suggestion>()
  for (const { placePrediction: p } of res.data.suggestions ?? []) {
    const text = withoutCountry(p?.text?.text ?? '')
    if (text && !items.has(text)) items.set(text, { text, placeId: p?.placeId ?? '' })
  }
  return { ok: true, items: [...items.values()] }
}

export type Place = Point & { city: string; street: string; house: string }

export async function placeDetails(apiKey: string, placeId: string): Promise<{ ok: true; place: Place } | Failed> {
  const res = await ask<{
    location?: { latitude?: number; longitude?: number }
    addressComponents?: { longText?: string; types?: string[] }[]
  }>(apiKey, `places/${encodeURIComponent(placeId)}?languageCode=uk`, 'location,addressComponents')
  if (!res.ok) return res
  const { latitude: lat, longitude: lng } = res.data.location ?? {}
  if (typeof lat !== 'number' || typeof lng !== 'number') return { ok: false, error: 'Google: адреса без координат' }
  const part = (type: string) => res.data.addressComponents?.find((c) => c.types?.includes(type))?.longText ?? ''
  return { ok: true, place: { lat, lng, city: part('locality'), street: part('route'), house: part('street_number') } }
}
