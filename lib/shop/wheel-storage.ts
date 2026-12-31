import type { WheelPrize } from '@/lib/shop/wheel'

/** The visitor's last spin, kept in the browser so the prize is not lost. */
export type SavedSpin = { at: number; prize: WheelPrize }

const KEY = 'discount-wheel'
const DAY_MS = 24 * 60 * 60 * 1000

export function readSpin(): SavedSpin | null {
  try {
    const saved = JSON.parse(window.localStorage.getItem(KEY) ?? 'null') as SavedSpin | null
    return saved && typeof saved.at === 'number' && typeof saved.prize?.label === 'string' ? saved : null
  } catch {
    return null
  }
}

export function saveSpin(prize: WheelPrize) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify({ at: Date.now(), prize } satisfies SavedSpin))
  } catch {
    // Storage is off: the prize stays on screen until the window is closed.
  }
}

/** The saved spin while it still counts, i.e. until the visitor may spin again. */
export function currentSpin(saved: SavedSpin | null, repeatDays: number, now: number): SavedSpin | null {
  return saved && (repeatDays === 0 || now - saved.at < repeatDays * DAY_MS) ? saved : null
}

/** The code won on the wheel, for the promo field of the checkout. */
export function wonCode(saved: SavedSpin | null, now: number): string | null {
  const prize = saved?.prize
  if (!prize?.code || (prize.endsAt && Date.parse(prize.endsAt) < now)) return null
  return prize.code
}
