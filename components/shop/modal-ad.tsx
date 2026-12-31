'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { trackModalAdEvent, type PublicModalAd } from '@/app/actions/modal-ads'
import { useI18n } from '@/lib/i18n/client'
import { isProxiedMedia } from '@/lib/shop/own-image-url'
import { localizedPath, type Locale } from '@/lib/i18n/config'
import { cn } from '@/lib/utils'
import { normalizeModalAdTheme, type ModalAdTheme } from '@/lib/shop/modal-ad-themes'
import { Gift, Sparkles, Ticket, BadgePercent } from 'lucide-react'
import {
  classifyStorefrontPath,
  emptyCapState,
  markDismissed,
  markShown,
  pickEligibleAd,
  type ModalCapState,
} from '@/lib/shop/modal-ad-rules'
import { loadCapState, persistCapState } from '@/lib/shop/modal-ad-storage'

function localizeHref(href: string, locale: Locale): string {
  if (!href || href.startsWith('//') || /^[a-z][a-z0-9+.-]*:/i.test(href)) return href
  if (!href.startsWith('/')) return href
  return localizedPath(href, locale)
}

const SIZE_CLASS: Record<string, string> = {
  small: 'sm:max-w-sm',
  medium: 'sm:max-w-md',
  large: 'sm:max-w-xl',
}

function contrastText(hex: string): string {
  const m = /^#([0-9a-fA-F]{6})$/.exec(hex)
  if (!m) return '#ffffff'
  const n = Number.parseInt(m[1], 16)
  const r = (n >> 16) & 255
  const g = (n >> 8) & 255
  const b = n & 255
  return 0.299 * r + 0.587 * g + 0.114 * b > 150 ? '#111111' : '#ffffff'
}

// ---------------------------------------------------------------------------
// Pure presentational popup. Reused by the storefront host below and by the
// admin live preview (which passes static props, no callbacks).
// ---------------------------------------------------------------------------

export type ModalAdVisualData = {
  title: string
  body: string | null
  imageUrl: string | null
  buttonText: string | null
  buttonColor: string | null
  theme: ModalAdTheme | string | null
}

type VisualAction =
  | { kind: 'link'; href: string; onClick?: () => void }
  | { kind: 'button'; onClick?: () => void }
  | null

function CtaButton({
  action,
  label,
  className,
  style,
}: {
  action: VisualAction
  label: string
  className?: string
  style?: React.CSSProperties
}) {
  if (!action) return null
  if (action.kind === 'link') {
    return (
      <Button asChild className={cn('tpl-pop-cta', className)} size="lg" style={style}>
        <Link href={action.href} onClick={action.onClick}>
          {label}
        </Link>
      </Button>
    )
  }
  if (!action.onClick) {
    // Static preview (admin): non-interactive, keeps the look.
    return (
      <span
        className={`inline-flex items-center justify-center ${className ?? ''}`}
        style={style}
        aria-hidden
      >
        {label}
      </span>
    )
  }
  return (
    <Button className={cn('tpl-pop-cta', className)} size="lg" style={style} onClick={action.onClick}>
      {label}
    </Button>
  )
}

function DismissLink({
  label,
  onDismiss,
  className,
}: {
  label: string
  onDismiss?: (() => void) | null
  className?: string
}) {
  if (!onDismiss) {
    return <span className={className}>{label}</span>
  }
  return (
    <button
      type="button"
      onClick={onDismiss}
      className={`min-h-10 px-3 transition-colors ${className ?? ''}`}
    >
      {label}
    </button>
  )
}

function AdImage({ src, alt, className }: { src: string; alt: string; className?: string }) {
  return (
    <Image
      src={src || '/placeholder.svg'}
      alt={alt}
      fill
      className={className ?? 'object-cover'}
      sizes="(max-width: 640px) 92vw, 560px"
      quality={70}
      unoptimized={isProxiedMedia(src)}
    />
  )
}

type Skin = Record<
  | 'surface' | 'title' | 'text' | 'dim' | 'line' | 'photo' | 'badge' | 'btn' | 'hero' | 'heroTitle' | 'heroText'
  | 'heroDim' | 'heroBadge' | 'heroBtn' | 'panel' | 'ticket' | 'night' | 'nightShade' | 'nightGlow' | 'nightTitle'
  | 'nightText' | 'nightDim' | 'nightBadge',
  string
> & { nightBtn?: React.CSSProperties; minimalBtn?: React.CSSProperties; ticketBtn?: React.CSSProperties; blobs: boolean }

/** The popup's own colours, for the classic storefront. */
const OWN_SKIN: Skin = {
  surface: 'bg-white',
  title: 'text-zinc-900',
  text: 'text-zinc-500',
  dim: 'text-zinc-400 hover:text-zinc-700',
  line: 'border-zinc-200',
  photo: 'bg-zinc-100',
  badge: 'bg-gradient-to-br from-violet-500 to-fuchsia-500 text-white',
  btn: '',
  hero: 'bg-gradient-to-br from-violet-600 via-fuchsia-500 to-orange-400',
  heroTitle: 'text-white',
  heroText: 'text-white/85',
  heroDim: 'text-white/75 hover:text-white',
  heroBadge: 'bg-white/20 text-white',
  heroBtn: 'rounded-full bg-white text-fuchsia-700 hover:bg-white/95',
  panel: 'bg-gradient-to-br from-violet-500 to-fuchsia-600 text-white/70',
  ticket: 'bg-gradient-to-r from-rose-600 to-orange-500',
  night: 'bg-zinc-950',
  nightShade: 'from-zinc-950 via-zinc-950/30',
  nightGlow: 'bg-amber-500/15',
  nightTitle: 'text-white',
  nightText: 'text-zinc-400',
  nightDim: 'text-zinc-500 hover:text-zinc-300',
  nightBadge: 'border-amber-400/30 bg-amber-400/10 text-amber-300',
  nightBtn: { backgroundColor: '#fbbf24', color: '#18181b' },
  minimalBtn: { backgroundColor: '#18181b', color: '#ffffff' },
  ticketBtn: { backgroundColor: '#e11d48', color: '#ffffff' },
  blobs: true,
}

const TITLE_FONT =
  'font-[family-name:var(--font-display,inherit)] [font-weight:var(--display-weight,700)] tracking-[var(--display-tracking,-0.02em)]'

/** The same layouts in the palette, fonts and corners of the storefront template. */
const TEMPLATE_SKIN: Skin = {
  surface: 'bg-card',
  title: `text-card-foreground ${TITLE_FONT}`,
  text: 'text-muted-foreground',
  dim: 'text-muted-foreground hover:text-card-foreground',
  line: 'border-border',
  photo: 'bg-secondary',
  badge: 'bg-primary text-primary-foreground',
  btn: 'rounded-(--btn-radius,var(--radius))',
  hero: 'bg-primary',
  heroTitle: `text-primary-foreground ${TITLE_FONT}`,
  heroText: 'text-primary-foreground',
  heroDim: 'text-primary-foreground hover:underline',
  heroBadge: 'bg-(--pop) text-(--pop-foreground)',
  heroBtn: 'rounded-(--btn-radius,var(--radius)) bg-card text-card-foreground hover:bg-card/90',
  panel: 'bg-(--pop) text-(--pop-foreground)',
  ticket: 'bg-primary',
  night: 'bg-(--deep)',
  nightShade: 'from-(--deep) via-transparent',
  nightGlow: 'bg-primary/40',
  nightTitle: `text-(--deep-foreground) ${TITLE_FONT}`,
  nightText: 'text-(--deep-foreground)',
  nightDim: 'text-(--deep-foreground) hover:underline',
  nightBadge: 'border-transparent bg-(--pop) text-(--pop-foreground)',
  nightBtn: { backgroundColor: 'var(--pop)', color: 'var(--pop-foreground)' },
  blobs: false,
}

export function ModalAdVisual({
  ad,
  action,
  dismissLabel,
  onDismiss,
  themed = false,
}: {
  ad: ModalAdVisualData
  action: VisualAction
  dismissLabel: string
  onDismiss?: (() => void) | null
  /** Colours, fonts and corners of the storefront template instead of the popup's own. */
  themed?: boolean
}) {
  const skin = themed ? TEMPLATE_SKIN : OWN_SKIN
  const theme = normalizeModalAdTheme(ad.theme)
  const buttonStyle = ad.buttonColor
    ? { backgroundColor: ad.buttonColor, color: contrastText(ad.buttonColor) }
    : undefined

  switch (theme) {
    case 'gradient':
      return (
        <div className={cn('relative overflow-hidden', skin.hero)}>
          {skin.blobs && <div aria-hidden className="pointer-events-none absolute -left-16 -top-16 size-56 rounded-full bg-white/20 blur-2xl" />}
          {skin.blobs && <div aria-hidden className="pointer-events-none absolute -bottom-20 -right-12 size-64 rounded-full bg-black/10 blur-2xl" />}
          <div className="relative flex flex-col items-center gap-2 px-6 pb-6 pt-8 text-center sm:px-8 sm:pt-10">
            <span className={cn('tpl-pop-badge flex size-14 items-center justify-center rounded-2xl shadow-lg backdrop-blur-sm', skin.heroBadge)}>
              <Gift className="size-7" />
            </span>
            {ad.imageUrl && (
              <div className="relative mt-2 aspect-[16/9] w-full overflow-hidden rounded-2xl shadow-xl">
                <AdImage src={ad.imageUrl} alt="" />
              </div>
            )}
            <DialogTitle className={cn('mt-2 text-balance text-2xl font-extrabold leading-tight drop-shadow-sm', skin.heroTitle)}>
              {ad.title}
            </DialogTitle>
            {ad.body && (
              <p className={cn('text-pretty text-sm leading-relaxed', skin.heroText)}>{ad.body}</p>
            )}
            {ad.buttonText && (
              <div className="mt-3 w-full">
                <CtaButton
                  action={action}
                  label={ad.buttonText}
                  className={cn('h-12 w-full font-bold shadow-xl', skin.heroBtn)}
                />
              </div>
            )}
            <DismissLink
              label={dismissLabel}
              onDismiss={onDismiss}
              className={cn('mt-1 text-sm', skin.heroDim)}
            />
          </div>
        </div>
      )

    case 'split':
      return (
        <div className="grid sm:grid-cols-2">
          <div className={cn('relative min-h-44 overflow-hidden sm:min-h-full', skin.panel)}>
            {ad.imageUrl ? (
              <AdImage src={ad.imageUrl} alt="" />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center">
                <BadgePercent className="size-16" />
              </div>
            )}
          </div>
          <div className={cn('flex flex-col justify-center gap-2 px-6 py-6 text-left sm:px-7 sm:py-8', skin.surface)}>
            <DialogTitle className={cn('text-balance text-xl font-extrabold leading-snug sm:text-2xl', skin.title)}>
              {ad.title}
            </DialogTitle>
            {ad.body && (
              <p className={cn('text-pretty text-sm leading-relaxed', skin.text)}>{ad.body}</p>
            )}
            {ad.buttonText && (
              <div className="mt-3">
                <CtaButton
                  action={action}
                  label={ad.buttonText}
                  className={cn('h-11 w-full rounded-xl font-semibold', skin.btn)}
                  style={buttonStyle}
                />
              </div>
            )}
            <DismissLink
              label={dismissLabel}
              onDismiss={onDismiss}
              className={cn('mt-1 self-start text-sm', skin.dim)}
            />
          </div>
        </div>
      )

    case 'minimal':
      return (
        <div className={cn('flex flex-col items-center gap-2 px-6 pb-6 pt-10 text-center sm:px-10 sm:pt-12', skin.surface)}>
          <DialogTitle className={cn('text-balance text-2xl font-semibold leading-snug tracking-tight sm:text-[1.7rem]', skin.title)}>
            {ad.title}
          </DialogTitle>
          <span aria-hidden className={cn('my-1 w-12 border-t', skin.line)} />
          {ad.body && (
            <p className={cn('max-w-sm text-pretty text-sm leading-relaxed', skin.text)}>{ad.body}</p>
          )}
          {ad.imageUrl && (
            <div className="relative mt-2 aspect-[16/9] w-full overflow-hidden rounded-xl">
              <AdImage src={ad.imageUrl} alt="" />
            </div>
          )}
          {ad.buttonText && (
            <div className="mt-4 w-full">
              <CtaButton
                action={action}
                label={ad.buttonText}
                className={cn('h-12 w-full rounded-full font-semibold', skin.btn)}
                style={
                  buttonStyle ?? skin.minimalBtn
                }
              />
            </div>
          )}
          <DismissLink
            label={dismissLabel}
            onDismiss={onDismiss}
            className={cn('mt-1 text-sm underline-offset-4 hover:underline', skin.dim)}
          />
        </div>
      )

    case 'dark':
      return (
        <div className={cn('relative overflow-hidden', skin.night)}>
          <div aria-hidden className={cn('pointer-events-none absolute -top-24 left-1/2 size-72 -translate-x-1/2 rounded-full blur-3xl', skin.nightGlow)} />
          {ad.imageUrl && (
            <div className="relative aspect-[16/8] w-full">
              <AdImage src={ad.imageUrl} alt="" />
              <div aria-hidden className={cn('absolute inset-0 bg-gradient-to-t to-transparent', skin.nightShade)} />
            </div>
          )}
          <div className={`relative flex flex-col items-center gap-2 px-6 pb-6 text-center sm:px-8 ${ad.imageUrl ? '-mt-6 pt-0' : 'pt-10'}`}>
            <span className={cn('tpl-pop-badge flex size-12 items-center justify-center rounded-full border', skin.nightBadge)}>
              <Sparkles className="size-6" />
            </span>
            <DialogTitle className={cn('mt-1 text-balance text-2xl font-bold leading-tight', skin.nightTitle)}>
              {ad.title}
            </DialogTitle>
            {ad.body && (
              <p className={cn('text-pretty text-sm leading-relaxed', skin.nightText)}>{ad.body}</p>
            )}
            {ad.buttonText && (
              <div className="mt-3 w-full">
                <CtaButton
                  action={action}
                  label={ad.buttonText}
                  className={cn('h-12 w-full rounded-xl font-bold', skin.btn)}
                  style={buttonStyle ?? skin.nightBtn}
                />
              </div>
            )}
            <DismissLink
              label={dismissLabel}
              onDismiss={onDismiss}
              className={cn('mt-1 text-sm', skin.nightDim)}
            />
          </div>
        </div>
      )

    case 'ticket':
      return (
        <div className={skin.surface}>
          <div className={cn('relative overflow-hidden px-6 pb-7 pt-8 text-center sm:px-8', skin.ticket)}>
            {skin.blobs && <div aria-hidden className="pointer-events-none absolute -right-10 -top-10 size-40 rounded-full bg-white/15" />}
            {skin.blobs && <div aria-hidden className="pointer-events-none absolute -bottom-14 -left-8 size-44 rounded-full bg-black/10" />}
            <span className={cn('tpl-pop-badge relative mx-auto flex size-14 items-center justify-center rounded-2xl shadow-lg', skin.heroBadge)}>
              <Ticket className="size-7" />
            </span>
            <DialogTitle className={cn('relative mt-3 text-balance text-2xl font-extrabold uppercase leading-tight tracking-wide', skin.heroTitle)}>
              {ad.title}
            </DialogTitle>
          </div>
          <div className={cn('border-t-2 border-dashed px-6 py-5 text-center sm:px-8', skin.line)}>
            {ad.imageUrl && (
              <div className="relative mb-3 aspect-[16/9] w-full overflow-hidden rounded-xl">
                <AdImage src={ad.imageUrl} alt="" />
              </div>
            )}
            {ad.body && (
              <p className={cn('text-pretty text-sm leading-relaxed', skin.text, !themed && 'text-zinc-600')}>{ad.body}</p>
            )}
            {ad.buttonText && (
              <div className="mt-4">
                <CtaButton
                  action={action}
                  label={ad.buttonText}
                  className={cn('h-12 w-full rounded-xl font-bold uppercase tracking-wide', skin.btn)}
                  style={buttonStyle ?? skin.ticketBtn}
                />
              </div>
            )}
            <DismissLink
              label={dismissLabel}
              onDismiss={onDismiss}
              className={cn('mt-1 text-sm', skin.dim)}
            />
          </div>
        </div>
      )

    case 'classic':
    default:
      return (
        <div className={skin.surface}>
          {ad.imageUrl && (
            <div className={cn('relative aspect-[2/1] w-full sm:aspect-[16/9]', skin.photo)}>
              <AdImage src={ad.imageUrl} alt="" />
            </div>
          )}
          <div className={`flex flex-col items-center gap-2 px-5 pb-5 text-center sm:px-6 sm:pb-6 ${ad.imageUrl ? 'pt-5' : 'pt-9'}`}>
            <span className={cn('tpl-pop-badge mb-1 flex size-12 items-center justify-center rounded-2xl shadow-md', skin.badge)}>
              <Sparkles className="size-6" />
            </span>
            <DialogTitle className={cn('text-balance text-xl font-bold leading-snug sm:text-2xl', skin.title)}>
              {ad.title}
            </DialogTitle>
            {ad.body && (
              <p className={cn('text-pretty text-sm leading-relaxed', skin.text)}>{ad.body}</p>
            )}
            {ad.buttonText && (
              <div className="mt-3 w-full">
                <CtaButton
                  action={action}
                  label={ad.buttonText}
                  className={cn('h-12 w-full rounded-xl font-semibold shadow-sm', skin.btn)}
                  style={buttonStyle}
                />
              </div>
            )}
            <DismissLink
              label={dismissLabel}
              onDismiss={onDismiss}
              className={cn('mt-1 text-sm', skin.dim)}
            />
          </div>
        </div>
      )
  }
}

// ---------------------------------------------------------------------------
// Storefront host: trigger logic + dialog shell.
// ---------------------------------------------------------------------------

/** Colour of the closing cross over the coloured top of a popup in template colours. */
const CROSS: Partial<Record<ModalAdTheme, string>> = {
  gradient: '[&>button]:text-primary-foreground',
  ticket: '[&>button]:text-primary-foreground',
  dark: '[&>button]:text-(--deep-foreground)',
  split: 'max-sm:[&>button]:text-(--pop-foreground)',
}

export function ModalAdHost({ ads, themed }: { ads: PublicModalAd[]; themed: boolean }) {
  const pathname = usePathname()
  const { locale, dict } = useI18n()
  const [current, setCurrent] = useState<PublicModalAd | null>(null)
  // Separate from `current`: the window needs its content while it leaves the screen.
  const [open, setOpen] = useState(false)
  const firedRef = useRef(false)
  const capRef = useRef<ModalCapState>(emptyCapState())

  const [prevPathname, setPrevPathname] = useState(pathname)
  if (pathname !== prevPathname) {
    setPrevPathname(pathname)
    setOpen(false)
  }

  useEffect(() => {
    firedRef.current = false
    capRef.current = loadCapState()

    const page = classifyStorefrontPath(pathname)
    const ad = pickEligibleAd(ads, page, capRef.current, Date.now())
    if (!ad) return
    const full = ads.find((a) => a.id === ad.id)
    if (!full) return

    let timer: ReturnType<typeof setTimeout> | undefined
    const fire = () => {
      if (firedRef.current) return
      // Another popup may have been shown since the page was opened.
      const state = loadCapState()
      if (state.anyThisSession) return
      // Another window is on screen: wait for it to close.
      if (document.querySelector('[role="dialog"]')) {
        clearTimeout(timer)
        timer = setTimeout(fire, 3000)
        return
      }
      firedRef.current = true
      capRef.current = state
      capRef.current = markShown(capRef.current, full.id, Date.now())
      persistCapState(capRef.current)
      setCurrent(full)
      setOpen(true)
      void trackModalAdEvent(full.id, 'view')
    }

    const onScroll = () => {
      const doc = document.documentElement
      const max = doc.scrollHeight - window.innerHeight
      if (max <= 0) return
      if ((window.scrollY / max) * 100 >= full.triggerValue) fire()
    }
    const onExit = (e: MouseEvent) => {
      if (e.clientY <= 0) fire()
    }

    if (full.triggerType === 'delay') {
      // Never pop in the first seconds of a visit — even if the campaign is set to 0.
      timer = setTimeout(fire, Math.max(8, full.triggerValue) * 1000)
    } else if (full.triggerType === 'scroll') {
      window.addEventListener('scroll', onScroll, { passive: true })
    } else if (window.matchMedia('(pointer: coarse)').matches) {
      timer = setTimeout(fire, Math.max(8, full.triggerValue || 12) * 1000)
    } else {
      document.addEventListener('mouseout', onExit)
    }

    return () => {
      if (timer) clearTimeout(timer)
      window.removeEventListener('scroll', onScroll)
      document.removeEventListener('mouseout', onExit)
    }
  }, [pathname, ads])

  if (!current) return null

  const close = () => {
    capRef.current = markDismissed(capRef.current, current.id, Date.now())
    persistCapState(capRef.current)
    void trackModalAdEvent(current.id, 'close')
    setOpen(false)
  }

  // Closed by hand: a link to the same page or to another tab does not change the path.
  const clickAction = () => {
    void trackModalAdEvent(current.id, 'click')
    setOpen(false)
  }

  const action: VisualAction = current.buttonText
    ? current.buttonUrl
      ? { kind: 'link', href: localizeHref(current.buttonUrl, locale), onClick: clickAction }
      : { kind: 'button', onClick: clickAction }
    : null

  return (
    <Dialog open={open} onOpenChange={(next) => !next && close()}>
      <DialogContent
        // The window itself, or "Not now" gets a focus frame nobody asked for.
        onOpenAutoFocus={(e) => {
          e.preventDefault()
          if (e.currentTarget instanceof HTMLElement) e.currentTarget.focus()
        }}
        className={cn(
          'tpl-pop tpl-pop-ad focus:outline-none max-h-[min(88dvh,600px)] w-[calc(100%-2rem)] gap-0 overflow-y-auto rounded-3xl border-0 p-0 shadow-2xl',
          SIZE_CLASS[current.size] ?? SIZE_CLASS.medium,
          themed && CROSS[normalizeModalAdTheme(current.theme)],
        )}
      >
        <ModalAdVisual
          ad={current}
          themed={themed}
          action={action}
          dismissLabel={dict.common.notNowThanks}
          onDismiss={close}
        />
      </DialogContent>
    </Dialog>
  )
}
