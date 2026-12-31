'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { Check, Copy } from 'lucide-react'
import { spinWheel } from '@/app/actions/wheel'
import { DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { WheelGraphic } from '@/components/shop/wheel-graphic'
import { localizedPath, type Locale } from '@/lib/i18n/config'
import { formatPrice } from '@/lib/shop/format'
import type { TemplateStyle } from '@/lib/shop/templates'
import { drawnSegments, landingAngle, type PublicWheel, type WheelPrize } from '@/lib/shop/wheel'
import type { WheelLook } from '@/lib/shop/wheel-looks'

const SPIN_MS = 5200

/** Where inside the segment the pointer stops, −1…1: a real wheel never stops dead centre. */
const offCentre = () => Math.random() * 2 - 1

const STRINGS: Record<Locale, Record<
  | 'text' | 'spin' | 'spinning' | 'later' | 'won' | 'lost' | 'lostText' | 'repeated' | 'code' | 'copy' | 'copied'
  | 'howTo' | 'from' | 'until' | 'shop' | 'ended' | 'limit' | 'closed' | 'error', string
>> = {
  uk: {
    text: 'Одна спроба, без реєстрації. Промокод підставиться під час оформлення замовлення.',
    spin: 'Крутити',
    spinning: 'Крутиться…',
    later: 'Не зараз',
    won: 'Ваш приз',
    lost: 'Цього разу без призу',
    lostText: 'Дякуємо, що спробували! Загляньте до каталогу — там теж є вигідні пропозиції.',
    repeated: 'Ви вже крутили колесо. Ось ваш результат.',
    code: 'Промокод',
    copy: 'Скопіювати',
    copied: 'Скопійовано',
    howTo: 'Код уже чекає у полі «Промокод» під час оформлення замовлення.',
    from: 'Для замовлень від',
    until: 'Діє до',
    shop: 'До каталогу',
    ended: 'Цей промокод уже не діє.',
    limit: 'Забагато спроб. Спробуйте завтра.',
    closed: 'Розіграш уже завершено.',
    error: 'Не вдалося крутнути колесо. Спробуйте ще раз.',
  },
  ru: {
    text: 'Одна попытка, без регистрации. Промокод подставится при оформлении заказа.',
    spin: 'Крутить',
    spinning: 'Крутится…',
    later: 'Не сейчас',
    won: 'Ваш приз',
    lost: 'В этот раз без приза',
    lostText: 'Спасибо, что попробовали! Загляните в каталог — там тоже есть выгодные предложения.',
    repeated: 'Вы уже крутили колесо. Вот ваш результат.',
    code: 'Промокод',
    copy: 'Скопировать',
    copied: 'Скопировано',
    howTo: 'Код уже ждёт в поле «Промокод» при оформлении заказа.',
    from: 'Для заказов от',
    until: 'Действует до',
    shop: 'В каталог',
    ended: 'Этот промокод уже не действует.',
    limit: 'Слишком много попыток. Попробуйте завтра.',
    closed: 'Розыгрыш уже завершён.',
    error: 'Не удалось крутануть колесо. Попробуйте ещё раз.',
  },
}

function Prize({ prize, locale, repeated, onLeave }: { prize: WheelPrize; locale: Locale; repeated: boolean; onLeave: () => void }) {
  const t = STRINGS[locale]
  const [copied, setCopied] = useState(false)
  const isPrize = prize.promo
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(prize.code ?? '')
      setCopied(true)
    } catch {
      // The code is on screen and can be selected by hand.
    }
  }
  return (
    <div className="tpl-wheel-copy" aria-live="polite">
      <DialogTitle className="tpl-wheel-title">{isPrize ? t.won : t.lost}</DialogTitle>
      {isPrize && <p className="tpl-wheel-prize">{prize.label}</p>}
      <DialogDescription className="tpl-wheel-text">
        {repeated ? t.repeated : isPrize ? t.howTo : t.lostText}
      </DialogDescription>
      {prize.code && (
        <div className="tpl-wheel-code">
          <span className="min-w-0">
            <span className="block text-xs text-muted-foreground">{t.code}</span>
            <span className="block break-all text-lg font-semibold tracking-wider">{prize.code}</span>
          </span>
          <button type="button" onClick={copy} className="tpl-wheel-copybtn">
            {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
            {copied ? t.copied : t.copy}
          </button>
        </div>
      )}
      {isPrize && !prize.code && <p className="tpl-wheel-note">{t.ended}</p>}
      {(prize.minOrderAmount || prize.endsAt) && (
        <p className="tpl-wheel-note">
          {[
            prize.minOrderAmount && `${t.from} ${formatPrice(prize.minOrderAmount, 'UAH', locale)}`,
            prize.endsAt &&
              `${t.until} ${new Intl.DateTimeFormat(locale === 'ru' ? 'ru-RU' : 'uk-UA', { day: 'numeric', month: 'long', timeZone: 'Europe/Kyiv' }).format(new Date(prize.endsAt))}`,
          ]
            .filter(Boolean)
            .join(' · ')}
        </p>
      )}
      <Link href={localizedPath('/catalog', locale)} onClick={onLeave} className="tpl-wheel-spin">
        {t.shop}
      </Link>
    </div>
  )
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
      setError(res ? t[res.reason] : t.error)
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
        <Prize prize={result.prize} repeated={result.repeated} locale={locale} onLeave={onClose} />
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
