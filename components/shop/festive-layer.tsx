'use client'

import { useSyncExternalStore } from 'react'
import { usePathname } from 'next/navigation'
import { FestiveArt } from '@/components/shop/festive-art'
import { classifyStorefrontPath } from '@/lib/shop/modal-ad-rules'
import { useI18n } from '@/lib/i18n/client'
import type { PublicEffect } from '@/lib/shop/festive-effects'

const KEY = 'festive-effects-off'
const CHANGED = 'festive-effects-changed'

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGED, onChange)
  window.addEventListener('storage', onChange)
  return () => {
    window.removeEventListener(CHANGED, onChange)
    window.removeEventListener('storage', onChange)
  }
}

// Storage may be blocked: the choice then lasts until the page is reloaded.
let offHere = false
function isOff() {
  try {
    return window.localStorage.getItem(KEY) === '1'
  } catch {
    return offHere
  }
}

function setOff(off: boolean) {
  offHere = off
  try {
    if (off) window.localStorage.setItem(KEY, '1')
    else window.localStorage.removeItem(KEY)
  } catch {
    // See above.
  }
  window.dispatchEvent(new Event(CHANGED))
}

/** Undefined on the server: nothing is drawn until the visitor's choice is known. */
const useEffectsOff = () => useSyncExternalStore<boolean | undefined>(subscribe, isOff, () => undefined)

/** Same "random" number for the same piece on every render. */
const spread = (i: number, salt: number) => {
  const x = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453
  return x - Math.floor(x)
}

export function FestivePieces({ effect }: { effect: Pick<PublicEffect, 'pieces' | 'motion' | 'count'> }) {
  return Array.from({ length: effect.count }, (_, i) => {
    const time = 13 + spread(i, 1) * 12
    return (
      <span
        key={i}
        className="tpl-fx-piece"
        style={{
          left: `${((i + spread(i, 2)) / effect.count) * 100}%`,
          width: `${16 + spread(i, 3) * 14}px`,
          animationDuration: `${time}s`,
          animationDelay: `${-spread(i, 4) * time}s`,
          ['--fx-drift' as string]: `${(spread(i, 5) - 0.5) * 9}rem`,
          ['--fx-turn' as string]: `${(spread(i, 6) - 0.5) * 540}deg`,
        }}
      >
        <FestiveArt name={effect.pieces[i % effect.pieces.length]} />
      </span>
    )
  })
}

const STRIP = 24

export function FestiveStrip({ kind }: { kind: NonNullable<PublicEffect['top']> }) {
  return (
    <div className="tpl-fx-strip" data-kind={kind}>
      {Array.from({ length: STRIP }, (_, i) => (
        <span key={i}>{kind === 'hearts' && <FestiveArt name="heart" />}</span>
      ))}
    </div>
  )
}

/** Falling pieces and the strip under the header. Never on checkout and account pages. */
export function FestiveLayer({ effect }: { effect: PublicEffect }) {
  const page = classifyStorefrontPath(usePathname())
  const off = useEffectsOff()
  if (off !== false || page === 'quiet') return null
  return (
    <div className="tpl-fx" data-phone={effect.onPhone} data-testid="festive-effect" data-occasion={effect.occasion} aria-hidden="true">
      {effect.top && <FestiveStrip kind={effect.top} />}
      <div className="tpl-fx-sky" data-motion={effect.motion}>
        <FestivePieces effect={effect} />
      </div>
    </div>
  )
}

/** Lets the visitor stop the animation; sits in the footer. */
export function FestiveSwitch() {
  const { locale } = useI18n()
  const off = useEffectsOff()
  if (off === undefined) return null
  const label = off
    ? { uk: 'Увімкнути святкові ефекти', ru: 'Включить праздничные эффекты' }
    : { uk: 'Вимкнути святкові ефекти', ru: 'Выключить праздничные эффекты' }
  return (
    <button type="button" onClick={() => setOff(!off)} className="mx-auto mt-2 block min-h-10 px-3 text-sm underline underline-offset-4 hover:text-foreground">
      {label[locale]}
    </button>
  )
}
