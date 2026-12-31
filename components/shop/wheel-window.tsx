'use client'

import { useEffect, useRef, useState } from 'react'
import { spinWheel } from '@/app/actions/wheel'
import { DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { PrizeResult } from '@/components/shop/prize-result'
import { WheelGraphic } from '@/components/shop/wheel-graphic'
import type { Locale } from '@/lib/i18n/config'
import type { TemplateStyle } from '@/lib/shop/templates'
import { drawnSegments, landingAngle, type PublicWheel, type WheelPrize } from '@/lib/shop/wheel'
import type { WheelLook } from '@/lib/shop/wheel-looks'

const SPIN_MS = 5200

/** Where inside the segment the pointer stops, −1…1: a real wheel never stops dead centre. */
const offCentre = () => Math.random() * 2 - 1

const STRINGS: Record<Locale, Record<'text' | 'spin' | 'spinning' | 'later' | 'limit' | 'closed' | 'error', string>> = {
  uk: {
    text: 'Одна спроба, без реєстрації. Промокод підставиться під час оформлення замовлення.',
    spin: 'Крутити',
    spinning: 'Крутиться…',
    later: 'Не зараз',
    limit: 'Забагато спроб. Спробуйте завтра.',
    closed: 'Розіграш уже завершено.',
    error: 'Не вдалося крутнути колесо. Спробуйте ще раз.',
  },
  ru: {
    text: 'Одна попытка, без регистрации. Промокод подставится при оформлении заказа.',
    spin: 'Крутить',
    spinning: 'Крутится…',
    later: 'Не сейчас',
    limit: 'Слишком много попыток. Попробуйте завтра.',
    closed: 'Розыгрыш уже завершён.',
    error: 'Не удалось крутануть колесо. Попробуйте ещё раз.',
  },
}

/** Wheel and texts of the discount window; the dialog around it is in wheel-host.tsx. */
export function WheelWindow({
  wheel,
  look,
  style,
  locale,
  saved,
  onPrize,
  onClose,
}: {
  wheel: PublicWheel
  look: WheelLook
  style: TemplateStyle
  locale: Locale
  saved: WheelPrize | null
  onPrize: (prize: WheelPrize) => void
  onClose: () => void
}) {
  const t = STRINGS[locale]
  const segments = drawnSegments(wheel.segments)
  const [angle, setAngle] = useState(0)
  const [spinMs, setSpinMs] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<{ prize: WheelPrize; repeated: boolean } | null>(
    saved && { prize: saved, repeated: true },
  )
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])

  const spin = async () => {
    if (busy) return
    setBusy(true)
    setError(null)
    const res = await spinWheel(locale).catch(() => null)
    if (!res?.ok) {
      setBusy(false)
      setError(res ? t[res.reason === 'limit' ? 'limit' : 'closed'] : t.error)
      return
    }
    // Saved before the animation: closing the window mid-spin keeps the prize.
    onPrize(res.prize)
    const index = segments.findIndex((s) => s.id === res.prize.segmentId)
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const show = () => {
      setBusy(false)
      setResult({ prize: res.prize, repeated: res.repeated })
    }
    if (index < 0 || res.repeated) return show()
    const ms = calm ? 0 : SPIN_MS
    setSpinMs(ms)
    setAngle(landingAngle(index, segments.length, calm ? 0 : 7, offCentre()))
    timer.current = setTimeout(show, ms + (calm ? 0 : 250))
  }

  return (
    <div className="tpl-wheel" data-wheel-style={style}>
      <div className="tpl-wheel-stage">
        <div className="tpl-wheel-disc">
          <WheelGraphic labels={segments.map((s) => s.label)} look={look} style={style} angle={angle} spinMs={spinMs} />
        </div>
      </div>
      {result ? (
        <PrizeResult prize={result.prize} repeated={result.repeated} locale={locale} onLeave={onClose} />
      ) : (
        <div className="tpl-wheel-copy">
          <DialogTitle className="tpl-wheel-title">{wheel.title || look.title[locale]}</DialogTitle>
          <DialogDescription className="tpl-wheel-text">{wheel.text || t.text}</DialogDescription>
          <button type="button" onClick={spin} disabled={busy} className="tpl-wheel-spin">
            {busy ? t.spinning : t.spin}
          </button>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <button type="button" onClick={onClose} className="tpl-wheel-later">
            {t.later}
          </button>
        </div>
      )}
    </div>
  )
}
