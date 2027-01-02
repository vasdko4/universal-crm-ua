'use client'

import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import { ShopPhoto } from '@/components/shop/photo-fill'
import { LoadingImage } from '@/components/shop/loading-image'
import { ChevronLeft, ChevronRight, X, ZoomIn } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useI18n } from '@/lib/i18n/client'
import { isProxiedMedia } from '@/lib/shop/own-image-url'
import { PHOTO_FRAMES, type PhotoFrame } from '@/lib/shop/photo-frame'

type Props = {
  images: string[]
  alt: string
  discount?: number
  noPhotoLabel: string
  selectedImage?: string | null
  /** Chosen in the constructor: '' thumbnails beside, 'bottom' under the photo, 'none', 'grid' every photo at once on a computer. */
  view?: string
  /** Shape of the big photo in the card layout with rooms, taken from the first photo. */
  frame?: PhotoFrame
}

export function ProductGallery({ images, alt, discount = 0, noPhotoLabel, selectedImage, view = '', frame = '4x3' }: Props) {
  const { dict } = useI18n()
  const gallery = images.filter(Boolean)
  const [active, setActive] = useState(0)
  const [lightboxOpen, setLightboxOpen] = useState(false)
  const thumbRefs = useRef<(HTMLButtonElement | null)[]>([])
  const thumbStripRef = useRef<HTMLDivElement>(null)
  const touchStartX = useRef<number | null>(null)
  const touchStartY = useRef<number | null>(null)

  const [prevSelectedImage, setPrevSelectedImage] = useState(selectedImage)
  if (selectedImage !== prevSelectedImage) {
    setPrevSelectedImage(selectedImage)
    if (selectedImage) {
      const idx = gallery.indexOf(selectedImage)
      if (idx >= 0) setActive(idx)
    }
  }

  const hasImages = gallery.length > 0
  const count = gallery.length
  const safeActive = Math.min(active, Math.max(count - 1, 0))
  const current = hasImages ? gallery[safeActive] : null
  const hasThumbs = count > 1 && view !== 'none'
  const beside = view !== 'bottom'
  const tiles = view === 'grid' && count > 1

  // The src that has actually finished loading. The frame keeps showing
  // the previous photo until the next one arrives (no `key` remount below),
  // so switching never flashes a spinner — and the other photos are only
  // warmed up once the current photo is in, so they never steal bandwidth
  // from it (preloading ALL photos up front is what used to hurt the LCP
  // photo). Warming happens through hidden <Image>s below, with the same
  // props as the main frame — NOT through `new Image()` on the raw file
  // URL: for local uploads the frame requests the optimizer URL
  // `/_next/image?url=…&w=…&q=85`, a different cache entry, so preloading
  // the raw file warmed nothing and every switch was a ~2s cold
  // round-trip to the origin.
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null)

  function goTo(i: number) {
    setActive(((i % count) + count) % count)
  }
  function prev() {
    goTo(safeActive - 1)
  }
  function next() {
    goTo(safeActive + 1)
  }

  useEffect(() => {
    const el = thumbRefs.current[safeActive]
    const strip = thumbStripRef.current
    if (!el || !strip) return
    const left = el.offsetLeft - strip.clientWidth / 2 + el.clientWidth / 2
    strip.scrollTo({ left: Math.max(0, left), behavior: 'smooth' })
  }, [safeActive])

  function onTouchStart(e: React.TouchEvent) {
    touchStartX.current = e.touches[0].clientX
    touchStartY.current = e.touches[0].clientY
  }
  function onTouchEnd(e: React.TouchEvent) {
    if (touchStartX.current === null || touchStartY.current === null || count < 2) return
    const dx = e.changedTouches[0].clientX - touchStartX.current
    const dy = e.changedTouches[0].clientY - touchStartY.current
    touchStartX.current = null
    touchStartY.current = null
    if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy)) return
    if (dx > 0) prev()
    else next()
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (count < 2) return
    if (e.key === 'ArrowLeft') {
      e.preventDefault()
      prev()
    } else if (e.key === 'ArrowRight') {
      e.preventDefault()
      next()
    }
  }

  return (
    <>
    {tiles && (
      <div className="hidden w-full grid-cols-2 gap-3 lg:grid">
        {gallery.map((src, i) => (
          <button
            key={src + i} type="button" aria-label={`${alt} — ${i + 1}`}
            onClick={() => {
              setActive(i)
              setLightboxOpen(true)
            }}
            className={cn('tpl-gallery-thumb relative aspect-square cursor-zoom-in overflow-hidden rounded-2xl border bg-white dark:bg-card', src === selectedImage ? 'border-primary ring-2 ring-primary/25' : 'border-border', i === 0 && count % 2 === 1 && 'col-span-2')}
          >
            <ShopPhoto spinner frame="1x1" src={src} alt="" fill quality={85} sizes={i === 0 && count % 2 === 1 ? '50vw' : '25vw'} unoptimized={isProxiedMedia(src)} className="object-contain" />
          </button>
        ))}
      </div>
    )}
    <div className={cn('flex w-full flex-col gap-2', beside && 'lg:flex-row lg:items-start lg:gap-3', tiles && 'lg:hidden')}>
      {/* The other photos are warmed up only after the current one has
          loaded (see the hidden <Image>s in the main frame below) — never
          all of them up front: on slow connections the hidden full-size
          images used to compete with the main (LCP) photo for bandwidth. */}
      {hasThumbs && (
        <div
          ref={thumbStripRef}
          className={cn(
            'order-2 flex gap-1.5 overflow-x-auto overflow-y-hidden px-0.5 pb-0.5 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden',
            beside && 'lg:order-1 lg:max-h-[min(100%,560px)] lg:w-[72px] lg:shrink-0 lg:flex-col lg:gap-2 lg:overflow-y-auto lg:overflow-x-hidden lg:[scrollbar-width:thin] lg:[&::-webkit-scrollbar]:block',
          )}
        >
          {gallery.map((src, i) => (
            <button
              key={src + i}
              ref={(el) => {
                thumbRefs.current[i] = el
              }}
              type="button"
              onClick={() => setActive(i)}
              aria-label={`${alt} — ${i + 1}`}
              aria-current={i === safeActive}
              className={cn(
                'tpl-gallery-thumb relative size-14 shrink-0 overflow-hidden rounded-lg border bg-muted/40 transition sm:size-16 lg:size-[68px]',
                i === safeActive
                  ? 'border-primary ring-2 ring-primary/25'
                  : 'border-transparent opacity-70 hover:border-border hover:opacity-100',
              )}
            >
              <ShopPhoto
                src={src || '/placeholder.svg'}
                frame="1x1"
                alt=""
                fill
                sizes="68px"
                quality={75}
                unoptimized={isProxiedMedia(src)}
                className="object-contain"
              />
            </button>
          ))}
        </div>
      )}

      <div
        role="region"
        aria-label={alt}
        aria-roledescription="carousel"
        style={{ '--frame': PHOTO_FRAMES[frame] } as CSSProperties}
        className={cn('tpl-gallery group relative order-1 min-w-0 flex-1 aspect-square overflow-hidden rounded-2xl border border-border bg-white outline-none focus-visible:ring-2 focus-visible:ring-primary/50 dark:bg-card sm:aspect-[4/3]', beside ? 'lg:order-2' : 'flex-none')}
      >
        {current ? (
          <button
            type="button"
            onClick={() => setLightboxOpen(true)}
            onKeyDown={onKeyDown}
            onTouchStart={onTouchStart}
            onTouchEnd={onTouchEnd}
            className="relative block h-full w-full cursor-zoom-in touch-pan-y"
            aria-label={`${alt} — ${dict.product.enlargePhoto}`}
          >
            <ShopPhoto
              spinner
              frame={frame}
              src={current || '/placeholder.svg'}
              alt={alt}
              fill
              priority
              // NB: `priority` alone does NOT put fetchpriority="high" on the
              // <img> or its preload link in Next 16 — Lighthouse still flags
              // the LCP photo (verified live: gallery img had neither
              // attribute, while the hero's direct fetchPriority="high" does
              // render). Pass it explicitly so the LCP image is really high
              // priority; `priority` stays for the preload link + eager load.
              fetchPriority="high"
              quality={85}
              sizes="(max-width: 1024px) 100vw, 50vw"
              unoptimized={isProxiedMedia(current)}
              // No `key` here on purpose: remounting on every switch
              // destroyed the old photo and showed a spinner while the new
              // one downloaded. Without it the browser keeps showing the
              // previous photo until the new src is ready.
              onLoaded={() => setLoadedSrc(current)}
              className="object-contain"
            />
            <span className="pointer-events-none absolute bottom-3 right-3 hidden rounded-full bg-background/90 p-2 text-muted-foreground shadow-sm opacity-0 transition-opacity group-hover:opacity-100 lg:inline-flex">
              <ZoomIn className="size-4" />
            </span>
          </button>
        ) : (
          <div className="flex h-full items-center justify-center text-muted-foreground">{noPhotoLabel}</div>
        )}

        {/* Preload the other photos once the current one is in, so
            switching is instant. Same <Image> props as the main frame
            (sizes/quality/unoptimized), so the browser fetches exactly
            the srcset URL the frame will request for each photo. */}
        {hasImages && loadedSrc === current && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-0 top-0 h-px w-px overflow-hidden opacity-0"
          >
            {gallery.map((src, i) =>
              i === safeActive ? null : (
                <div key={src + i} className="relative h-px w-px">
                  <ShopPhoto
                    frame={frame}
                    src={src || '/placeholder.svg'}
                    alt=""
                    fill
                    sizes="(max-width: 1024px) 100vw, 50vw"
                    quality={85}
                    loading="eager"
                    unoptimized={isProxiedMedia(src)}
                  />
                </div>
              ),
            )}
          </div>
        )}

        {count > 1 && current && (
          <>
            <button
              type="button"
              onClick={prev}
              aria-label={dict.common.previousPhoto}
              className="absolute left-2 top-1/2 z-10 flex size-9 -translate-y-1/2 items-center justify-center rounded-full border border-border/80 bg-background/90 text-foreground shadow-sm transition hover:bg-background lg:size-auto lg:p-2 lg:opacity-0 lg:group-hover:opacity-100"
            >
              <ChevronLeft className="size-5" />
            </button>
            <button
              type="button"
              onClick={next}
              aria-label={dict.common.nextPhoto}
              className="absolute right-2 top-1/2 z-10 flex size-9 -translate-y-1/2 items-center justify-center rounded-full border border-border/80 bg-background/90 text-foreground shadow-sm transition hover:bg-background lg:size-auto lg:p-2 lg:opacity-0 lg:group-hover:opacity-100"
            >
              <ChevronRight className="size-5" />
            </button>
          </>
        )}

        {count > 1 && current && (
          <span className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-background/90 px-2.5 py-1 text-xs font-medium tabular-nums text-foreground shadow-sm">
            {safeActive + 1} / {count}
          </span>
        )}

        {discount > 0 && (
          <span className="pointer-events-none absolute left-4 top-4 rounded-lg bg-destructive px-2.5 py-1 text-sm font-semibold text-destructive-foreground shadow-sm">
            −{discount}%
          </span>
        )}
      </div>

    </div>

      {lightboxOpen && current ? (
        <Lightbox
          gallery={gallery}
          alt={alt}
          index={safeActive}
          onIndexChange={setActive}
          onClose={() => setLightboxOpen(false)}
          labels={{
            close: dict.common.close,
            previousPhoto: dict.common.previousPhoto,
            nextPhoto: dict.common.nextPhoto,
          }}
        />
      ) : null}
    </>
  )
}

function Lightbox({
  gallery,
  alt,
  index,
  onIndexChange,
  onClose,
  labels,
}: {
  gallery: string[]
  alt: string
  index: number
  onIndexChange: (i: number) => void
  labels: { close: string; previousPhoto: string; nextPhoto: string }
  onClose: () => void
}) {
  const [zoomed, setZoomed] = useState(false)
  const [origin, setOrigin] = useState('50% 50%')
  const frameRef = useRef<HTMLButtonElement>(null)
  const touchStartX = useRef<number | null>(null)

  const count = gallery.length
  const prev = useCallback(() => {
    setZoomed(false)
    onIndexChange((index - 1 + count) % count)
  }, [index, count, onIndexChange])
  const next = useCallback(() => {
    setZoomed(false)
    onIndexChange((index + 1) % count)
  }, [index, count, onIndexChange])

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
      else if (e.key === 'ArrowLeft' && count > 1) prev()
      else if (e.key === 'ArrowRight' && count > 1) next()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose, prev, next, count])

  useEffect(() => {
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prevOverflow
    }
  }, [])

  function toggleZoom(e: React.MouseEvent<HTMLButtonElement>) {
    const rect = frameRef.current?.getBoundingClientRect()
    if (!rect) return
    if (!zoomed) {
      const x = ((e.clientX - rect.left) / rect.width) * 100
      const y = ((e.clientY - rect.top) / rect.height) * 100
      setOrigin(`${x}% ${y}%`)
      setZoomed(true)
    } else {
      setZoomed(false)
    }
  }

  function onMouseMove(e: React.MouseEvent<HTMLButtonElement>) {
    if (!zoomed) return
    const rect = frameRef.current?.getBoundingClientRect()
    if (!rect) return
    const x = ((e.clientX - rect.left) / rect.width) * 100
    const y = ((e.clientY - rect.top) / rect.height) * 100
    setOrigin(`${x}% ${y}%`)
  }

  function onTouchStart(e: React.TouchEvent) {
    touchStartX.current = e.touches[0].clientX
  }
  function onTouchEnd(e: React.TouchEvent) {
    if (zoomed || touchStartX.current === null || count < 2) return
    const dx = e.changedTouches[0].clientX - touchStartX.current
    if (dx > 50) prev()
    else if (dx < -50) next()
    touchStartX.current = null
  }

  return (
    <div role="dialog" aria-modal="true" aria-label={alt} className="fixed inset-0 z-[100] flex flex-col">
      <button
        type="button"
        aria-label={labels.close}
        className="absolute inset-0 bg-black/92"
        onClick={onClose}
      />

      <div className="relative z-10 flex items-center justify-between p-3 text-white">
        <span className="rounded-full bg-white/10 px-3 py-1 text-sm tabular-nums">
          {index + 1} / {count}
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label={labels.close}
          className="rounded-full bg-white/10 p-2 transition-colors hover:bg-white/20"
        >
          <X className="size-6" />
        </button>
      </div>

      <div className="relative z-10 flex min-h-0 flex-1 items-center justify-center px-2 sm:px-12">
        {count > 1 && (
          <button
            type="button"
            onClick={prev}
            aria-label={labels.previousPhoto}
            className="absolute left-2 top-1/2 z-10 -translate-y-1/2 rounded-full bg-white/10 p-2 text-white transition-colors hover:bg-white/20 md:left-4 md:p-3"
          >
            <ChevronLeft className="size-6" />
          </button>
        )}

        <button
          type="button"
          ref={frameRef}
          onClick={toggleZoom}
          onMouseMove={onMouseMove}
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
          aria-label={zoomed ? labels.close : alt}
          className={cn(
            'relative h-full w-full max-w-5xl overflow-hidden border-0 bg-transparent p-0',
            zoomed ? 'cursor-zoom-out' : 'cursor-zoom-in',
          )}
        >
          <LoadingImage
            key={gallery[index]}
            src={gallery[index] || '/placeholder.svg'}
            alt={alt}
            fill
            quality={85}
            sizes="100vw"
            unoptimized={isProxiedMedia(gallery[index])}
            className={cn(
              'select-none object-contain transition-transform duration-200',
              zoomed ? 'scale-[2.2]' : 'scale-100',
            )}
            style={{ transformOrigin: origin }}
            draggable={false}
          />
        </button>

        {count > 1 && (
          <button
            type="button"
            onClick={next}
            aria-label={labels.nextPhoto}
            className="absolute right-2 top-1/2 z-10 -translate-y-1/2 rounded-full bg-white/10 p-2 text-white transition-colors hover:bg-white/20 md:right-4 md:p-3"
          >
            <ChevronRight className="size-6" />
          </button>
        )}
      </div>

      {count > 1 && (
        <div className="relative z-10 flex justify-center gap-2 overflow-x-auto p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          {gallery.map((src, i) => (
            <button
              key={src + i}
              type="button"
              onClick={() => {
                setZoomed(false)
                onIndexChange(i)
              }}
              aria-label={`${alt} — ${i + 1}`}
              aria-current={i === index}
              className={cn(
                'relative size-16 shrink-0 overflow-hidden rounded-lg border-2 bg-white transition',
                i === index ? 'border-primary' : 'border-transparent opacity-55 hover:opacity-100',
              )}
            >
              <LoadingImage src={src || '/placeholder.svg'} alt="" fill sizes="64px" unoptimized={isProxiedMedia(src)} showSpinner={false} className="object-contain" />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
