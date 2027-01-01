'use client'

import { useEffect, useState, type ReactNode } from 'react'
import type { Locale } from '@/lib/i18n/config'
import { pluralize } from '@/lib/i18n/plural'

const UNITS: Record<Locale, [string, string, string][]> = {
  uk: [['день', 'дні', 'днів'], ['година', 'години', 'годин'], ['хвилина', 'хвилини', 'хвилин'], ['секунда', 'секунди', 'секунд']],
  ru: [['день', 'дня', 'дней'], ['час', 'часа', 'часов'], ['минута', 'минуты', 'минут'], ['секунда', 'секунды', 'секунд']],
}

/** The whole block goes away when the time is over, even on a page left open. */
export function Countdown({ until, locale, children }: { until: string; locale: Locale; children: ReactNode }) {
  const [left, setLeft] = useState<number | null>(null)

  useEffect(() => {
    const end = new Date(until).getTime()
    const tick = () => setLeft(Math.floor((end - Date.now()) / 1000))
    const first = setTimeout(tick, 0)
    const id = setInterval(tick, 1000)
    return () => {
      clearTimeout(first)
      clearInterval(id)
    }
  }, [until])

  if (left !== null && left <= 0) return null
  const parts = left === null ? null : [Math.floor(left / 86400), Math.floor((left % 86400) / 3600), Math.floor((left % 3600) / 60), left % 60]
  return (
    <section className="tpl-section blk-in mx-auto max-w-7xl px-3 py-4 sm:px-4 lg:px-8 lg:py-8">
      <div className="blk-cta">
        {children}
        <div className="blk-clock" role="timer">
          {UNITS[locale].map((words, i) => (
            <div key={i}>
              <b className="tabular-nums">{parts ? String(parts[i]).padStart(2, '0') : '--'}</b>
              <span>{pluralize(parts?.[i] ?? 0, ...words)}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
