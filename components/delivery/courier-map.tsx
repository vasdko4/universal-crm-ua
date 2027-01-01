'use client'

import { useEffect, useRef } from 'react'
import type { LayerGroup, Map as LeafletMap } from 'leaflet'
import 'leaflet/dist/leaflet.css'
import type { Point } from '@/lib/delivery/zone'

const COLOUR = '#0f766e'
const UKRAINE: [number, number] = [48.7, 31.2]

/** The map of the courier's zone. A press adds a point; what it means is decided by the card. */
export function CourierMap({ points, km, onPress, label }: {
  points: Point[]
  /** Set: the only point is the centre of a circle. */
  km?: number
  onPress?: (p: Point) => void
  label: string
}) {
  const box = useRef<HTMLDivElement>(null)
  const map = useRef<{ map: LeafletMap; layer: LayerGroup; L: typeof import('leaflet') } | null>(null)
  const now = useRef({ points, km, onPress })

  function draw(fit: boolean) {
    if (!map.current) return
    const { L, layer, map: m } = map.current
    const at = now.current.points.map((p) => [p.lat, p.lng] as [number, number])
    layer.clearLayers()
    const style = { color: COLOUR, weight: 2, fillOpacity: 0.12 }
    if (now.current.km && at[0]) L.circle(at[0], { ...style, radius: now.current.km * 1000 }).addTo(layer)
    else if (at.length > 1) L.polygon(at, style).addTo(layer)
    for (const p of at) L.circleMarker(p, { radius: 6, color: '#fff', weight: 2, fillColor: COLOUR, fillOpacity: 1 }).addTo(layer)
    if (!fit || !at[0]) return
    m.fitBounds(now.current.km ? L.latLng(at[0]).toBounds(now.current.km * 2000) : L.latLngBounds(at), { padding: [20, 20], maxZoom: 14 })
  }

  useEffect(() => {
    let stopped = false
    void import('leaflet').then((mod) => {
      if (stopped || !box.current) return
      const L = mod.default ?? mod
      const m = L.map(box.current, { scrollWheelZoom: false }).setView(UKRAINE, 5)
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>',
      }).addTo(m)
      m.on('click', (e) => now.current.onPress?.({ lat: e.latlng.lat, lng: e.latlng.wrap().lng }))
      map.current = { map: m, layer: L.layerGroup().addTo(m), L }
      draw(true)
    })
    return () => {
      stopped = true
      map.current?.map.remove()
      map.current = null
    }
  }, [])

  useEffect(() => {
    now.current = { points, km, onPress }
    draw(false)
  })

  return <div ref={box} role="application" aria-label={label} className="isolate h-80 w-full overflow-hidden rounded-lg border" />
}
