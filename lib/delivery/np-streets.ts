import type { Point } from './zone'

export type NpStreet = { name: string; point: Point | null }

/** "вул. Хрещатик" → "Хрещатик": the directory is searched by the name alone. */
const bare = (text: string) => text.trim().replace(/^(вул|просп|пр-т|пров|бул|б-р|пл|шосе|узвіз|туп|мкр|ул|пер)\.?\s+/i, '')

const isRef = (ref: string) => /^[0-9a-f-]{36}$/i.test(ref)

/** One question to the Nova Poshta directory; public data, answered without a key. */
async function ask<T>(modelName: string, calledMethod: string, methodProperties: object): Promise<T[]> {
  try {
    const res = await fetch('https://api.novaposhta.ua/v2.0/json/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ apiKey: '', modelName, calledMethod, methodProperties }),
      cache: 'no-store',
      signal: AbortSignal.timeout(8_000),
    })
    return ((await res.json()) as { data?: T[] }).data ?? []
  } catch {
    return []
  }
}

const pointOf = (lat: unknown, lng: unknown): Point | null => (Number(lat) && Number(lng) ? { lat: Number(lat), lng: Number(lng) } : null)

/** Streets of a settlement. In small towns the directory has no places for them: `point` is null. */
export async function streetsOf(settlementRef: string, query: string): Promise<NpStreet[]> {
  const name = bare(String(query ?? '')).slice(0, 100)
  if (!isRef(settlementRef) || name.length < 2) return []
  const [found] = await ask<{ Addresses?: { Present?: string; Location?: { lat?: number; lon?: number } }[] }>(
    'Address',
    'searchSettlementStreets',
    { StreetName: name, SettlementRef: settlementRef, Limit: 20 },
  )
  return (found?.Addresses ?? []).flatMap((a) => (a.Present ? [{ name: a.Present, point: pointOf(a.Location?.lat, a.Location?.lon) }] : []))
}

/** The place of a street, or the middle of its town (`exact: false`) when the directory knows no better. */
export async function placeOfStreet(settlementRef: string, street: string): Promise<{ point: Point; exact: boolean } | null> {
  const name = street.trim()
  const point = (await streetsOf(settlementRef, name)).find((s) => s.name === name)?.point
  if (point) return { point, exact: true }
  if (!isRef(settlementRef)) return null
  const [town] = await ask<{ Latitude?: string; Longitude?: string }>('AddressGeneral', 'getSettlements', { Ref: settlementRef, Limit: 1, Page: 1 })
  const middle = pointOf(town?.Latitude, town?.Longitude)
  return middle && { point: middle, exact: false }
}
