import { GAME_IDS } from '@/lib/shop/festive-games'
import type { WheelPrize } from '@/lib/shop/wheel'

/** The visitor's last prize on the wheel or in a game, kept in the browser so the prize is not lost. */
export type SavedSpin = { at: number; prize: WheelPrize }

/** 'wheel' or the id of a holiday game. */
const keyOf = (game: string) => (game === 'wheel' ? 'discount-wheel' : `festive-game:${game}`)
const DAY_MS = 24 * 60 * 60 * 1000

export function readSpin(game = 'wheel'): SavedSpin | null {
  try {
    const saved = JSON.parse(window.localStorage.getItem(keyOf(game)) ?? 'null') as SavedSpin | null
    return saved && typeof saved.at === 'number' && typeof saved.prize?.label === 'string' ? saved : null
  } catch {
    return null
  }
}

export function saveSpin(prize: WheelPrize, game = 'wheel') {
  try {
    window.localStorage.setItem(keyOf(game), JSON.stringify({ at: Date.now(), prize } satisfies SavedSpin))
  } catch {
    // Storage is off: the prize stays on screen until the window is closed.
  }
}

/** The saved spin while it still counts, i.e. until the visitor may spin again. */
export function currentSpin(saved: SavedSpin | null, repeatDays: number, now: number): SavedSpin | null {
  return saved && (repeatDays === 0 || now - saved.at < repeatDays * DAY_MS) ? saved : null
}

/** The code won, while it still works. */
export function wonCode(saved: SavedSpin | null, now: number): string | null {
  const prize = saved?.prize
  if (!prize?.code || (prize.endsAt && Date.parse(prize.endsAt) < now)) return null
  return prize.code
}

/** The newest working code from the wheel and the games, for the promo field of the checkout. */
export function latestCode(now: number): string | null {
  const wins = ['wheel', ...GAME_IDS]
    .map((game) => readSpin(game))
    .filter((spin) => wonCode(spin, now) !== null)
    .sort((a, b) => (b?.at ?? 0) - (a?.at ?? 0))
  return wonCode(wins[0] ?? null, now)
}
