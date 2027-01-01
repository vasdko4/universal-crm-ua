import type { Point } from './zone'

export type NpStreet = { name: string; point: Point | null }

/** "вул. Хрещатик" → "Хрещатик": the directory is searched by the name alone. */
const bare = (text: string) => text.trim().replace(/^(вул|просп|пр-т|пров|бул|б-р|пл|шосе|узвіз|туп|мкр|ул|пер)\.?\s+/i, '')

/** Streets of a settlement in the Nova Poshta directory; public data, answered without a key. */
export async function streetsOf(settlementRef: string, query: string): Promise<NpStreet[]> {
  const name = bare(String(query ?? '')).slice(0, 100)
  if (!/^[0-9a-f-]{36}$/i.test(settlementRef) || name.length < 2) return []
  try {
    const res = await fetch('https://api.novaposhta.ua/v2.0/json/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        apiKey: '',
        modelName: 'Address',
        calledMethod: 'searchSettlementStreets',
        methodProperties: { StreetName: name, SettlementRef: settlementRef, Limit: 20 },
      }),
      cache: 'no-store',
      signal: AbortSignal.timeout(8_000),
    })
    const json = (await res.json()) as { data?: { Addresses?: { Present?: string; Location?: { lat?: number; lon?: number } }[] }[] }
    return (json.data?.[0]?.Addresses ?? []).flatMap((a) => {
      const { lat, lon } = a.Location ?? {}
      return a.Present ? [{ name: a.Present, point: lat && lon ? { lat: Number(lat), lng: Number(lon) } : null }] : []
    })
  } catch {
    return []
  }
}
