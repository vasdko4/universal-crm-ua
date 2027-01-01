'use client'

import { useCallback, useEffect, useRef, useState, type CSSProperties, type Ref } from 'react'
import { ExternalLink, Monitor, Smartphone, Tablet } from 'lucide-react'
import { previewUrl, type FromPreview, type ToPreview } from '@/lib/design/preview'
import { PageOptions, type PageChoice } from '@/components/design/page-options'
import { useAdminI18n } from '@/lib/i18n/admin/context'
import { cn } from '@/lib/utils'

const DEVICES = { desktop: 1366, tablet: 820, phone: 390 } as const
type Device = keyof typeof DEVICES
const ICONS = { desktop: Monitor, tablet: Tablet, phone: Smartphone }

/**
 * The real shop page with the draft, in a frame as wide as the chosen device
 * and scaled down to fit. `saved` grows when the draft was stored.
 */
export function PreviewPane({ saved, picked, textLocale, pages, page, onPage, onPick, onEmpty }: {
  saved: number
  picked: string | null
  textLocale: 'uk' | 'ru'
  pages: PageChoice[]
  page: string
  onPage: (key: string) => void
  onPick: (id: string) => void
  /** Blocks of the open page that have nothing to show. */
  onEmpty: (ids: string[]) => void
}) {
  const t = useAdminI18n().dict.design
  const [device, setDevice] = useState<Device>('desktop')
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
    const observer = new ResizeObserver(([{ contentRect: { width, height } }]) => {
      // Hidden on a phone while the settings are open: the page in the frame stays.
      if (width > 0) setBox({ width, height })
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const onMessage = (e: MessageEvent<FromPreview>) => {
      if (e.origin !== window.location.origin || e.source !== frameRef.current?.contentWindow) return
      if (e.data?.type === 'design:ready') {
        onEmpty([])
        send({ type: 'design:select', id: pickedRef.current })
      }
      if (e.data?.type === 'design:empty') onEmpty(e.data.ids)
      if (e.data?.type === 'design:pick') {
        fromPage.current = e.data.id
        onPick(e.data.id)
      }
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [onEmpty, onPick, send])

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
  const href = pages.find((p) => p.key === page)?.href ?? '/'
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
        <select aria-label={t.page} value={page} onChange={(e) => onPage(e.target.value)} className="h-8 max-w-52 rounded-md border border-input bg-background px-2 text-sm">
          <PageOptions pages={pages} />
        </select>
        <a href={path} onClick={(e) => void (e.currentTarget.href = previewUrl(path))} onAuxClick={(e) => void (e.currentTarget.href = previewUrl(path))} target="_blank" rel="noopener" className="ml-auto inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          <ExternalLink className="size-4" /> <span className="hidden sm:inline">{t.openTab}</span>
        </a>
      </div>
      <div ref={boxRef} className="min-h-0 flex-1 overflow-hidden bg-muted/50">
        {/* Drawn in the browser only: the address is new each time. */}
        {box.width > 0 && (
          <Frame
            key={path} ref={frameRef} path={path} title={t.preview}
            style={{
              width, height: box.height / scale, transform: `scale(${scale})`,
              marginLeft: Math.max(0, (box.width - width * scale) / 2),
            }}
          />
        )}
      </div>
    </div>
  )
}

function Frame({ path, title, style, ref }: { path: string; title: string; style: CSSProperties; ref: Ref<HTMLIFrameElement> }) {
  const [src] = useState(() => previewUrl(path))
  return <iframe ref={ref} src={src} title={title} className="mx-auto block origin-top-left border-0 bg-background shadow-lg" style={style} />
}
