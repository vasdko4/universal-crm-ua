'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { ExternalLink, Monitor, Smartphone, Tablet } from 'lucide-react'
import { PREVIEW_PARAM, type FromPreview, type ToPreview } from '@/lib/design/preview'
import { useAdminI18n } from '@/lib/i18n/admin/context'
import { cn } from '@/lib/utils'

const DEVICES = { desktop: 1366, tablet: 820, phone: 390 } as const
type Device = keyof typeof DEVICES
const ICONS = { desktop: Monitor, tablet: Tablet, phone: Smartphone }

/**
 * The real shop page with the draft, in a frame as wide as the chosen device
 * and scaled down to fit. `saved` grows when the draft was stored.
 */
export function PreviewPane({ saved, picked, textLocale, samples, onPick }: {
  saved: number
  picked: string | null
  textLocale: 'uk' | 'ru'
  samples: { product: string | null; category: string | null }
  onPick: (id: string) => void
}) {
  const t = useAdminI18n().dict.design
  const [device, setDevice] = useState<Device>('desktop')
  const [page, setPage] = useState(0)
  const [box, setBox] = useState({ width: 0, height: 0 })
  const boxRef = useRef<HTMLDivElement>(null)
  const frameRef = useRef<HTMLIFrameElement>(null)
  const pickedRef = useRef(picked)
  const fromPage = useRef<string | null>(null)

  const send = useCallback((message: ToPreview) => {
    frameRef.current?.contentWindow?.postMessage(message, window.location.origin)
  }, [])

  useEffect(() => {
    const el = boxRef.current
    if (!el) return
    const observer = new ResizeObserver(([entry]) => setBox({ width: entry.contentRect.width, height: entry.contentRect.height }))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const onMessage = (e: MessageEvent<FromPreview>) => {
      if (e.origin !== window.location.origin || e.source !== frameRef.current?.contentWindow) return
      if (e.data?.type === 'design:ready') send({ type: 'design:select', id: pickedRef.current })
      if (e.data?.type === 'design:pick') {
        fromPage.current = e.data.id
        onPick(e.data.id)
      }
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [onPick, send])

  useEffect(() => {
    if (saved > 0) send({ type: 'design:refresh' })
  }, [saved, send])

  useEffect(() => {
    pickedRef.current = picked
    // A block clicked in the page is already in sight: do not scroll it.
    if (fromPage.current !== picked) send({ type: 'design:select', id: picked })
    fromPage.current = null
  }, [picked, send])

  const width = DEVICES[device]
  const scale = box.width ? Math.min(1, box.width / width) : 1
  const pages: [string, string | null][] = [
    [t.pageHome, '/'], [t.pageCatalog, '/catalog'], [t.pageCategory, samples.category], [t.pageProduct, samples.product], [t.pageCart, '/cart'],
  ]
  const href = pages[page]?.[1] ?? '/'
  const ruPath = href === '/' ? '/ru' : `/ru${href}`
  const path = textLocale === 'ru' ? ruPath : href

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex flex-wrap items-center gap-2 border-b border-border bg-card px-3 py-2">
        <div className="flex rounded-md border border-border p-0.5" role="group" aria-label={t.device}>
          {(Object.keys(DEVICES) as Device[]).map((d) => {
            const Icon = ICONS[d]
            return (
              <button key={d} type="button" aria-pressed={device === d} aria-label={t[d]} title={t[d]} onClick={() => setDevice(d)} className={cn('rounded px-2.5 py-1', device === d ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground')}>
                <Icon className="size-4" />
              </button>
            )
          })}
        </div>
        <select aria-label={t.page} value={page} onChange={(e) => setPage(Number(e.target.value))} className="h-8 rounded-md border border-input bg-background px-2 text-sm">
          {pages.map(([label, to], i) => to && <option key={to} value={i}>{label}</option>)}
        </select>
        <a href={`${path}?${PREVIEW_PARAM}=1`} target="_blank" rel="noopener" className="ml-auto inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          <ExternalLink className="size-4" /> <span className="hidden sm:inline">{t.openTab}</span>
        </a>
      </div>
      <div ref={boxRef} className="min-h-0 flex-1 overflow-hidden bg-muted/50">
        <iframe
          key={path} ref={frameRef} src={`${path}?${PREVIEW_PARAM}=1`} title={t.preview}
          className="mx-auto block origin-top-left border-0 bg-background shadow-lg"
          style={{
            width, height: scale ? box.height / scale : box.height, transform: `scale(${scale})`,
            marginLeft: Math.max(0, (box.width - width * scale) / 2),
          }}
        />
      </div>
    </div>
  )
}
