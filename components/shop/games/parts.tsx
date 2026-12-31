'use client'

import { useEffect, useEffectEvent, useState } from 'react'
import type { Locale } from '@/lib/i18n/config'
import type { GameLevel } from '@/lib/shop/festive-games'

export type GameProps = {
  level: GameLevel
  locale: Locale
  /** Called once, when the round is won or lost. */
  onEnd: (won: boolean) => void
}

/** One value per difficulty. */
export const byLevel = <T,>(level: GameLevel, easy: T, normal: T, hard: T): T =>
  ({ easy, normal, hard })[level]

export const roll = (max: number) => Math.floor(Math.random() * max)

export function shuffled<T>(items: readonly T[]): T[] {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const j = roll(i + 1)
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

const WORDS = {
  uk: { time: 'Час', sec: 'с', left: 'Спроб', of: 'з' },
  ru: { time: 'Время', sec: 'с', left: 'Попыток', of: 'из' },
}

/** Line above the board: progress on the left, time or tries on the right. */
export function Hud({ locale, done, goal, seconds, tries }: {
  locale: Locale; done: number; goal: number; seconds?: number; tries?: number
}) {
  const w = WORDS[locale]
  return (
    <div className="tpl-game-hud">
      <span>
        {Math.min(done, goal)} {w.of} {goal}
      </span>
      {seconds !== undefined && (
        <span data-low={seconds <= 5}>
          {w.time}: {seconds} {w.sec}
        </span>
      )}
      {tries !== undefined && (
        <span data-low={tries <= 1}>
          {w.left}: {tries}
        </span>
      )}
    </div>
  )
}

/** Seconds left in the round; `take` is a penalty. */
export function useCountdown(total: number, onZero: () => void): [number, (seconds: number) => void] {
  const [left, setLeft] = useState(total)
  const over = left <= 0
  const zero = useEffectEvent(onZero)
  useEffect(() => {
    if (over) {
      zero()
      return
    }
    const timer = setInterval(() => setLeft((s) => s - 1), 1000)
    return () => clearInterval(timer)
  }, [over])
  return [Math.max(0, left), (seconds) => setLeft((s) => s - seconds)]
}

/** Runs `step` every frame with the milliseconds since the last one. */
export function useFrames(step: (ms: number) => void) {
  const run = useEffectEvent(step)
  useEffect(() => {
    let last = performance.now()
    let id = requestAnimationFrame(function frame(now) {
      // A hidden tab must not make everything jump when it comes back.
      run(Math.min(50, now - last))
      last = now
      id = requestAnimationFrame(frame)
    })
    return () => cancelAnimationFrame(id)
  }, [])
}

/** Ends the round a moment after `won` is known, so the last move is seen. */
export function useFinish(won: boolean | null, onEnd: (won: boolean) => void, delay = 700) {
  const end = useEffectEvent(onEnd)
  useEffect(() => {
    if (won === null) return
    const timer = setTimeout(() => end(won), delay)
    return () => clearTimeout(timer)
  }, [won, delay])
}

/** Pointer position on the board in percent of its size. */
export function boardPoint(e: React.PointerEvent<HTMLElement>): { x: number; y: number } {
  const box = e.currentTarget.getBoundingClientRect()
  const part = (at: number, from: number, size: number) => Math.min(100, Math.max(0, ((at - from) / size) * 100))
  return { x: part(e.clientX, box.left, box.width), y: part(e.clientY, box.top, box.height) }
}
