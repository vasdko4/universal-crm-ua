import type { Point } from './zone'

/** Web Mercator, as every tile map draws: the whole world is one tile at zoom 0. */
export const TILE = 256
export const MIN_ZOOM = 4
export const MAX_ZOOM = 17
/** The projection ends here; the tiles do too. */
const MAX_LAT = 85.05
export type Pixels = { x: number; y: number }

export function toPixels({ lat, lng }: Point, zoom: number): Pixels {
  const size = TILE * 2 ** zoom
  const s = Math.sin((Math.max(-MAX_LAT, Math.min(MAX_LAT, lat)) * Math.PI) / 180)
  return { x: ((lng + 180) / 360) * size, y: (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * size }
}

export function toPoint({ x, y }: Pixels, zoom: number): Point {
  const size = TILE * 2 ** zoom
  const n = Math.PI * (1 - (2 * y) / size)
  const lat = (Math.atan(Math.sinh(n)) * 180) / Math.PI
  const turn = ((((x / size) % 1) + 1) % 1) * 360
  return { lat: Math.max(-MAX_LAT, Math.min(MAX_LAT, lat)), lng: turn - 180 }
}

export function kmToPixels(km: number, lat: number, zoom: number): number {
  return (km * TILE * 2 ** zoom) / (40075.017 * Math.cos((lat * Math.PI) / 180))
}

/** The closest zoom at which both corners are on the map. */
export function fitZoom(low: Point, high: Point, width: number, height: number): number {
  for (let zoom = 14; zoom > MIN_ZOOM; zoom--) {
    const [a, b] = [toPixels(low, zoom), toPixels(high, zoom)]
    if (b.x - a.x <= width && a.y - b.y <= height) return zoom
  }
  return MIN_ZOOM
}
