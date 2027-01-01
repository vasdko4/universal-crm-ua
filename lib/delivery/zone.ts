/** Where the shop's own courier goes, set in Доставка → Кур'єр. Plain maths, used on both sides. */
export type Point = { lat: number; lng: number }
/** `from`: the address the courier starts at. An area was drawn on a map up to 3.4.132 and still works. */
export type MapZone = { type: 'circle'; center: Point; km: number; from?: string } | { type: 'area'; points: Point[] }
export type Zone = MapZone | { type: 'cities'; cities: string[] }

export const ZONE_MAX_POINTS = 60
export const ZONE_MAX_KM = 1000
export const ZONE_MAX_CITIES = 40
/** One value of the settings holds no more. */
export const ZONE_MAX_TEXT = 2000

const coordinate = (v: unknown, max: number) => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= max
const toPoint = (v: unknown): Point | null => {
  const [lat, lng] = Array.isArray(v) ? v : []
  return coordinate(lat, 90) && coordinate(lng, 180) ? { lat, lng } : null
}

/** '' = the courier goes everywhere; undefined = broken text, never treated as "everywhere". */
export function parseZone(raw: unknown): Zone | null | undefined {
  const text = String(raw ?? '').trim()
  if (!text) return null
  try {
    const z = JSON.parse(text) as { center?: unknown; km?: unknown; points?: unknown; from?: unknown; cities?: unknown }
    if (z.cities !== undefined) {
      const cities = Array.isArray(z.cities) ? z.cities.filter((c): c is string => typeof c === 'string' && plainCity(c) !== '') : []
      return cities.length > 0 && cities.length <= ZONE_MAX_CITIES ? { type: 'cities', cities } : undefined
    }
    const center = toPoint(z.center)
    if (center) {
      if (typeof z.km !== 'number' || !(z.km > 0 && z.km <= ZONE_MAX_KM)) return undefined
      return { type: 'circle', center, km: z.km, ...(typeof z.from === 'string' && z.from && { from: z.from }) }
    }
    const points = Array.isArray(z.points) ? z.points.map(toPoint) : []
    if (points.length < 3 || points.length > ZONE_MAX_POINTS || points.includes(null)) return undefined
    return { type: 'area', points: points as Point[] }
  } catch {
    return undefined
  }
}

/** "м. Бровари, Броварський р-н, Київська обл." → "бровари". */
export const plainCity = (name: string) =>
  name.split(',')[0].trim().replace(/^(?:м|с|смт|сщ|с-ще|місто|село|селище|г|город|пгт)(?:\.\s*|\s+)/iu, '').replace(/[’ʼ`]/g, "'").toLowerCase()
/** A name from the directory says its region, one typed by hand may not. */
export const hasRegion = (name: string) => /обл\./i.test(name)
export function sameCity(a: string, b: string): boolean {
  if (hasRegion(a) && hasRegion(b)) return a.trim().toLowerCase() === b.trim().toLowerCase()
  return plainCity(a) !== '' && plainCity(a) === plainCity(b)
}

/** Five digits are a metre. */
const short = (p: Point) => [Number(p.lat.toFixed(5)), Number(p.lng.toFixed(5))]
export function zoneText(zone: Zone | null): string {
  if (!zone) return ''
  if (zone.type === 'cities') return JSON.stringify({ cities: zone.cities })
  return JSON.stringify(zone.type === 'circle' ? { center: short(zone.center), km: zone.km, from: zone.from } : { points: zone.points.map(short) })
}

export function distanceKm(a: Point, b: Point): number {
  const rad = Math.PI / 180
  const h =
    Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lng - a.lng) * rad) / 2) ** 2
  return 12742 * Math.asin(Math.sqrt(h))
}

export function inZone(zone: MapZone, p: Point): boolean {
  if (zone.type === 'circle') return distanceKm(zone.center, p) <= zone.km
  // A ray to the east crosses the border an odd number of times from inside.
  let inside = false
  for (let i = 0, j = zone.points.length - 1; i < zone.points.length; j = i++) {
    const [a, b] = [zone.points[i], zone.points[j]]
    if (a.lat > p.lat !== b.lat > p.lat && p.lng < ((b.lng - a.lng) * (p.lat - a.lat)) / (b.lat - a.lat) + a.lng) inside = !inside
  }
  return inside
}

/** The rectangle around the zone: Google looks for an address there first. */
export function zoneBounds(zone: MapZone): { low: Point; high: Point } {
  const pad = zone.type === 'circle' ? zone.km / 111 : 0
  const points = zone.type === 'circle' ? [zone.center] : zone.points
  const lat = points.map((p) => p.lat)
  const lng = points.map((p) => p.lng)
  const padLng = pad / Math.max(0.2, Math.cos((lat[0] * Math.PI) / 180))
  return {
    low: { lat: Math.max(-90, Math.min(...lat) - pad), lng: Math.max(-180, Math.min(...lng) - padLng) },
    high: { lat: Math.min(90, Math.max(...lat) + pad), lng: Math.min(180, Math.max(...lng) + padLng) },
  }
}
