'use client'

import { useEffect, useState } from 'react'
import dynamic from 'next/dynamic'
import { usePathname } from 'next/navigation'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { WHEEL_ICONS } from '@/components/shop/wheel-graphic'
import { loadCapState, persistCapState } from '@/lib/shop/modal-ad-storage'
import { classifyStorefrontPath, markShown, pickEligibleAd } from '@/lib/shop/modal-ad-rules'
import { useHideOnScroll } from '@/lib/hooks/use-hide-on-scroll'
import { useI18n } from '@/lib/i18n/client'
import type { TemplateStyle } from '@/lib/shop/templates'
import type { PublicWheel, WheelPrize } from '@/lib/shop/wheel'
import type { WheelLook } from '@/lib/shop/wheel-looks'
import { currentSpin, readSpin, saveSpin } from '@/lib/shop/wheel-storage'
import { cn } from '@/lib/utils'

const WheelWindow = dynamic(() => import('@/components/shop/wheel-window').then((m) => m.WheelWindow), { ssr: false })

/** The wheel shares the popup limits with the campaigns (ids of those start at 1). */
const WHEEL_AD_ID = 0

const BUTTON: Record<'uk' | 'ru', { spin: string; prize: string }> = {
  uk: { spin: 'Колесо знижок', prize: 'Ваш приз' },
  ru: { spin: 'Колесо скидок', prize: 'Ваш приз' },
}

/** Floating button and window of the discount wheel, on browsing pages only. */
export function WheelHost({ wheel, look, style }: { wheel: PublicWheel; look: WheelLook; style: TemplateStyle }) {
  const pathname = usePathname()
  const { locale } = useI18n()
  const hidden = useHideOnScroll()
  const [open, setOpen] = useState(false)
  // Undefined until the browser storage has been read: the button waits for it.
  const [prize, setPrize] = useState<WheelPrize | null | undefined>(undefined)
  const [opened, setOpened] = useState<WheelPrize | null>(null)

  const page = classifyStorefrontPath(pathname)
  const { targetPages, autoOpen, delaySeconds, repeatDays } = wheel
  const here = page !== 'quiet' && (targetPages.includes('all') || targetPages.includes(page))

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPrize(currentSpin(readSpin(), repeatDays, Date.now())?.prize ?? null)
  }, [repeatDays])

  const canAutoOpen = here && autoOpen && prize === null
  useEffect(() => {
    if (!canAutoOpen) return
    const ad = { id: WHEEL_AD_ID, targetPages: ['all'], frequency: 'days' as const, frequencyDays: 14 }
    let timer: ReturnType<typeof setTimeout>
    const tryOpen = () => {
      const state = loadCapState()
      if (!pickEligibleAd([ad], 'home', state, Date.now())) return
      // Another window is on screen: wait for it to close.
      if (document.querySelector('[role="dialog"]')) {
        timer = setTimeout(tryOpen, 3000)
        return
      }
      persistCapState(markShown(state, WHEEL_AD_ID, Date.now()))
      setOpened(null)
      setOpen(true)
    }
    timer = setTimeout(tryOpen, delaySeconds * 1000)
    return () => clearTimeout(timer)
  }, [canAutoOpen, delaySeconds])

  if (!here || prize === undefined) return null

  const Icon = WHEEL_ICONS[look.icon]
  const label = prize ? BUTTON[locale].prize : BUTTON[locale].spin
  return (
    <>
      <button
        type="button"
        onClick={() => {
          setOpened(prize)
          setOpen(true)
        }}
        className={cn('tpl-wheel-button', hidden && 'pointer-events-none translate-y-24 opacity-0')}
        tabIndex={hidden ? -1 : undefined}
        data-wheel-style={style}
      >
        <span className="tpl-wheel-button-disc" aria-hidden="true">
          <Icon className="size-5" />
        </span>
        <span className="tpl-wheel-button-label">{label}</span>
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          className="tpl-wheel-dialog focus:outline-none"
          data-testid="discount-wheel"
          data-wheel-style={style}
          // The window itself, not its closing cross: the wheel inside loads a moment later.
          onOpenAutoFocus={(e) => {
            e.preventDefault()
            if (e.currentTarget instanceof HTMLElement) e.currentTarget.focus()
          }}
        >
          <WheelWindow
            wheel={wheel}
            look={look}
            style={style}
            locale={locale}
            saved={opened}
            onPrize={(won) => {
              saveSpin(won)
              setPrize(won)
            }}
            onClose={() => setOpen(false)}
          />
        </DialogContent>
      </Dialog>
    </>
  )
}
