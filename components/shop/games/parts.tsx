'use client'

import { useEffect, useEffectEvent, useState } from 'react'
import { Heart, Star } from 'lucide-react'
import type { Locale } from '@/lib/i18n/config'
import { starsOf } from '@/lib/shop/arcade/core'
import type { GameLevel } from '@/lib/shop/festive-games'
import { cn } from '@/lib/utils'

export type GameProps = {
  level: GameLevel
  locale: Locale
  /** Called once, when the round is over: 0 = lost, up to 3 stars. */
  onEnd: (stars: number) => void
}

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
  uk: { time: 'Час', sec: 'с', lives: 'Життя', tries: 'Спроби', of: 'з', stars: 'Зірок' },
  ru: { time: 'Время', sec: 'с', lives: 'Жизни', tries: 'Попытки', of: 'из', stars: 'Звёзд' },
}

export function Stars({ count, locale, className }: { count: number; locale: Locale; className?: string }) {
  return (
    <span className={cn('tpl-game-stars', className)} role="img" aria-label={`${WORDS[locale].stars}: ${count}`}>
      {[1, 2, 3].map((n) => (
        <Star key={n} data-on={count >= n} aria-hidden="true" />
      ))}
    </span>
  )
}

/** Line above the board: points and stars on the left, lives and time on the right. */
export function Hud({ locale, score, goals, seconds, lives, tries }: {
  locale: Locale
  score: number
  /** One goal = "3 of 6"; three = points with a star for each. */
  goals: readonly number[]
  seconds?: number
  lives?: number
  tries?: number
}) {
  const w = WORDS[locale]
  const left = lives ?? tries
  return (
    <div className="tpl-game-hud">
      <span className="tpl-game-score">
        {goals.length === 1 ? (
          `${Math.min(score, goals[0])} ${w.of} ${goals[0]}`
        ) : (
          <>
            <b>{score}</b>
            <Stars count={starsOf(score, goals)} locale={locale} />
          </>
        )}
      </span>
      <span className="tpl-game-left">
        {left !== undefined && (
          <span role="img" aria-label={`${lives === undefined ? w.tries : w.lives}: ${left}`}>
            {[1, 2, 3].map((n) => (
              <Heart key={n} data-on={left >= n} aria-hidden="true" />
            ))}
          </span>
        )}
        {seconds !== undefined && (
          <span data-low={seconds <= 5}>
            <span className="sr-only">{w.time}: </span>
            {seconds} {w.sec}
          </span>
        )}
      </span>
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
      run(Math.min(50, Math.max(0, now - last)))
      last = now
      id = requestAnimationFrame(frame)
    })
    return () => cancelAnimationFrame(id)
  }, [])
}

/** Ends the round a moment after the result is known, so the last move is seen. */
export function useFinish(stars: number | null, onEnd: (stars: number) => void, delay = 700) {
  const over = stars !== null
  const end = useEffectEvent(onEnd)
  const result = useEffectEvent(() => stars ?? 0)
  useEffect(() => {
    if (!over) return
    // Taken now: the clock may go on ticking and must not take a star away.
    const got = result()
    const timer = setTimeout(() => end(got), delay)
    return () => clearTimeout(timer)
  }, [over, delay])
}

/** Pointer position on the board in percent of its size. */
export function boardPoint(e: React.PointerEvent<HTMLElement>): { x: number; y: number } {
  const box = e.currentTarget.getBoundingClientRect()
  const part = (at: number, from: number, size: number) => Math.min(100, Math.max(0, ((at - from) / size) * 100))
  return { x: part(e.clientX, box.left, box.width), y: part(e.clientY, box.top, box.height) }
}
