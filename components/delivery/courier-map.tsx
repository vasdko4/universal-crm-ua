'use client'

import { useEffect, useRef, useState } from 'react'
import { Minus, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { fitZoom, kmToPixels, MAX_ZOOM, MIN_ZOOM, TILE, toPixels, toPoint, type Pixels } from '@/lib/delivery/map-math'
import { zoneBounds, type Point } from '@/lib/delivery/zone'
import { useAdminI18n } from '@/lib/i18n/admin/context'

const HEIGHT = 320
const UKRAINE = { center: { lat: 48.7, lng: 31.2 }, zoom: 5 }
/** A hand that moved less than this has pressed, not dragged. */
const SLIP = 5

/**
 * The map of the courier's zone: tiles of OpenStreetMap and one drawing over them. A press adds
 * a point; what it means is decided by the card. No library: Leaflet has an XSS hole without a fix.
 */
export function CourierMap({ points, km, onPress, label }: {
  points: Point[]
  /** Set: the only point is the centre of a circle. */
  km?: number
  onPress?: (p: Point) => void
  label: string
}) {
  const t = useAdminI18n().dict.delivery
  const box = useRef<HTMLDivElement>(null)
  const drag = useRef<{ x: number; y: number; from: Pixels; moved: boolean } | null>(null)
  const [width, setWidth] = useState(0)
  const [view, setView] = useState(() => {
    if (!points[0]) return UKRAINE
    const { low, high } = zoneBounds(km ? { type: 'circle', center: points[0], km } : { type: 'area', points })
    return { center: { lat: (low.lat + high.lat) / 2, lng: (low.lng + high.lng) / 2 }, zoom: fitZoom(low, high, 300, HEIGHT) }
  })

  useEffect(() => {
    const el = box.current
    if (!el) return
    const watch = new ResizeObserver(() => setWidth(el.clientWidth))
    watch.observe(el)
    return () => watch.disconnect()
  }, [])

  const { center, zoom } = view
  const middle = toPixels(center, zoom)
  const left = middle.x - width / 2
  const top = middle.y - HEIGHT / 2
  const count = 2 ** zoom
  const tiles: { key: string; src: string; x: number; y: number }[] = []
  for (let x = Math.floor(left / TILE); width > 0 && x * TILE < left + width; x++)
    for (let y = Math.max(0, Math.floor(top / TILE)); y < count && y * TILE < top + HEIGHT; y++) {
      const column = ((x % count) + count) % count
      tiles.push({ key: `${zoom}/${x}/${y}`, src: `https://tile.openstreetmap.org/${zoom}/${column}/${y}.png`, x: x * TILE - left, y: y * TILE - top })
    }
  const dots = points.map((p) => {
    const at = toPixels(p, zoom)
    return { x: at.x - left, y: at.y - top }
  })
  const shape = { fill: 'var(--color-primary)', fillOpacity: 0.15, stroke: 'var(--color-primary)', strokeWidth: 2 }
  const zoomBy = (step: number) => setView((v) => ({ ...v, zoom: Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, v.zoom + step)) }))

  return (
    <div ref={box} className="relative isolate w-full select-none overflow-hidden rounded-lg border bg-muted" style={{ height: HEIGHT }}>
      <div
        role="application"
        aria-label={label}
        className="absolute inset-0 cursor-crosshair touch-none"
        onPointerDown={(e) => {
          if (e.button !== 0) return
          e.currentTarget.setPointerCapture(e.pointerId)
          drag.current = { x: e.clientX, y: e.clientY, from: middle, moved: false }
        }}
        onPointerMove={(e) => {
          const d = drag.current
          if (!d) return
          const [dx, dy] = [e.clientX - d.x, e.clientY - d.y]
          if (!d.moved && Math.hypot(dx, dy) < SLIP) return
          d.moved = true
          setView((v) => ({ ...v, center: toPoint({ x: d.from.x - dx, y: d.from.y - dy }, v.zoom) }))
        }}
        onPointerCancel={() => {
          drag.current = null
        }}
        onPointerUp={(e) => {
          const pressed = drag.current && !drag.current.moved
          drag.current = null
          if (!pressed) return
          const at = e.currentTarget.getBoundingClientRect()
          // From the middle of the box itself: `width` may not be measured yet.
          onPress?.(toPoint({ x: middle.x + e.clientX - at.left - at.width / 2, y: top + e.clientY - at.top }, zoom))
        }}
      >
        {tiles.map((tile) => (
          // eslint-disable-next-line @next/next/no-img-element -- a map tile, already of its final size
          <img
            key={tile.key}
            src={tile.src}
            alt=""
            draggable={false}
            width={TILE}
            height={TILE}
            className="pointer-events-none absolute left-0 top-0 max-w-none"
            style={{ transform: `translate(${Math.round(tile.x)}px, ${Math.round(tile.y)}px)` }}
          />
        ))}
        <svg className="pointer-events-none absolute inset-0 size-full" aria-hidden="true">
          {km && dots[0] && <circle cx={dots[0].x} cy={dots[0].y} r={kmToPixels(km, points[0].lat, zoom)} {...shape} />}
          {!km && dots.length > 1 && <polygon points={dots.map((d) => `${d.x},${d.y}`).join(' ')} {...shape} />}
          {dots.map((d, i) => (
            <circle key={i} cx={d.x} cy={d.y} r={6} fill="var(--color-primary)" stroke="#fff" strokeWidth={2} />
          ))}
        </svg>
      </div>
      <div className="absolute left-2 top-2 flex flex-col gap-1">
        <Button type="button" size="icon" variant="outline" aria-label={t.mapCloser} disabled={zoom >= MAX_ZOOM} onClick={() => zoomBy(1)}>
          <Plus className="size-4" />
        </Button>
        <Button type="button" size="icon" variant="outline" aria-label={t.mapFarther} disabled={zoom <= MIN_ZOOM} onClick={() => zoomBy(-1)}>
          <Minus className="size-4" />
        </Button>
      </div>
      <p className="absolute bottom-0 right-0 bg-white/85 px-1.5 py-0.5 text-[11px] text-neutral-700">
        © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer" className="underline">OpenStreetMap</a>
      </p>
    </div>
  )
}
