'use client'

import { useEffect, useState } from 'react'
import { FestiveArt } from '@/components/shop/festive-art'
import { byLevel, Hud, roll, shuffled, useCountdown, useFinish, type GameProps } from '@/components/shop/games/parts'
import type { ArtName } from '@/lib/shop/festive-art'

const swapped = (order: number[]): number[] => {
  const a = roll(order.length)
  const b = (a + 1 + roll(order.length - 1)) % order.length
  return order.map((spot) => (spot === a ? b : spot === b ? a : spot))
}

/** Follow the boot with the gift while the boots change places. */
export function StockingGame({ level, locale, onEnd }: GameProps) {
  const count = byLevel(level, 3, 4, 5)
  const moves = byLevel(level, 5, 7, 9)
  const pace = byLevel(level, 620, 480, 360)
  // spots[boot] = place on the shelf; the gift is always in boot 0.
  const [spots, setSpots] = useState(() => shuffled(Array.from({ length: count }, (_, i) => i)))
  const [moved, setMoved] = useState(-1)
  const [picked, setPicked] = useState<number | null>(null)
  const ready = moved >= moves

  useEffect(() => {
    if (ready) return
    const timer = setTimeout(() => {
      if (moved >= 0) setSpots(swapped)
      setMoved(moved + 1)
    }, moved < 0 ? 1600 : pace)
    return () => clearTimeout(timer)
  }, [moved, ready, pace])
  useFinish(picked === null ? null : picked === 0, onEnd, 1100)

  const words = locale === 'ru' ? ['Запомните сапожок', 'Следите…', 'Где подарок?'] : ['Запам’ятайте чобіток', 'Стежте…', 'Де подарунок?']
  const name = locale === 'ru' ? 'Сапожок' : 'Чобіток'
  return (
    <>
      <div className="tpl-game-hud">
        <span aria-live="polite">{words[moved < 0 ? 0 : ready ? 2 : 1]}</span>
      </div>
      <div className="tpl-game-board" data-scene="room">
        <span className="tpl-game-shelf" />
        {spots.map((spot, boot) => {
          const open = moved < 0 || picked !== null
          return (
            <button
              key={boot}
              type="button"
              className="tpl-game-boot"
              disabled={!ready || picked !== null}
              aria-label={`${name} ${spot + 1}`}
              onClick={() => setPicked(boot)}
              data-open={open && (boot === 0 || boot === picked)}
              style={{ width: `${92 / count}%`, left: `${4 + (92 / count) * spot}%`, transitionDuration: `${pace * 0.85}ms` }}
            >
              {open && boot === 0 && <FestiveArt name="gift" className="tpl-game-boot-gift" />}
              <FestiveArt name="boot" />
            </button>
          )
        })}
      </div>
    </>
  )
}

/** Snowmen look out of nine drifts. */
export function SnowballsGame({ level, locale, onEnd }: GameProps) {
  const goal = byLevel(level, 8, 10, 12)
  const stay = byLevel(level, 1200, 900, 700)
  const [hits, setHits] = useState(0)
  const [target, setTarget] = useState({ hole: 4, turn: 0, hit: false })
  const won = hits >= goal
  const [seconds] = useCountdown(byLevel(level, 22, 20, 18), () => !won && onEnd(false))

  useEffect(() => {
    if (won) return
    const timer = setTimeout(
      () => setTarget((t) => ({ hole: (t.hole + 1 + roll(8)) % 9, turn: t.turn + 1, hit: false })),
      target.hit ? 260 : stay,
    )
    return () => clearTimeout(timer)
  }, [target, stay, won])
  useFinish(won ? true : null, onEnd)

  const name = locale === 'ru' ? 'Сугроб' : 'Замет'
  return (
    <>
      <Hud locale={locale} done={hits} goal={goal} seconds={seconds} />
      <div className="tpl-game-board tpl-game-holes" data-scene="snow">
        {Array.from({ length: 9 }, (_, hole) => {
          const here = target.hole === hole
          return (
            <button
              key={hole}
              type="button"
              aria-label={here && !target.hit ? (locale === 'ru' ? 'Снеговик!' : 'Сніговик!') : `${name} ${hole + 1}`}
              // Pointer down, not click: a snowman is gone before a slow click ends.
              onPointerDown={() => hit(hole)}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && hit(hole)}
            >
              <span className="tpl-game-peek" data-up={here && !target.hit}>
                <FestiveArt name="snowman" />
              </span>
              {here && target.hit && <FestiveArt name="flake" className="tpl-game-splash" />}
              <span className="tpl-game-drift" />
            </button>
          )
        })}
      </div>
    </>
  )

  function hit(hole: number) {
    if (won || target.hit || hole !== target.hole) return
    setHits((n) => n + 1)
    setTarget((t) => ({ ...t, hit: true }))
  }
}

const PAIRS: ArtName[] = ['heart', 'ring', 'letter', 'rose', 'bell', 'star']

/** Memory: six pairs, a limited number of tries. */
export function HeartsGame({ level, locale, onEnd }: GameProps) {
  const [cards] = useState(() => shuffled([...PAIRS, ...PAIRS]))
  const [open, setOpen] = useState<number[]>([])
  const [found, setFound] = useState<ArtName[]>([])
  const [tries, setTries] = useState(byLevel(level, 20, 16, 13))
  const won = found.length === PAIRS.length

  useEffect(() => {
    if (open.length < 2) return
    const timer = setTimeout(() => setOpen([]), 750)
    return () => clearTimeout(timer)
  }, [open])
  useFinish(won ? true : tries <= 0 ? false : null, onEnd, 900)

  const flip = (i: number) => {
    if (open.length > 1 || open.includes(i) || tries <= 0) return
    if (!open.length) return setOpen([i])
    setTries((n) => n - 1)
    if (cards[open[0]] !== cards[i]) return setOpen([...open, i])
    setFound([...found, cards[i]])
    setOpen([])
  }
  const card = locale === 'ru' ? 'Карточка' : 'Картка'
  const names: Partial<Record<ArtName, string>> =
    locale === 'ru'
      ? { heart: 'сердце', ring: 'кольцо', letter: 'письмо', rose: 'роза', bell: 'колокольчик', star: 'звезда' }
      : { heart: 'серце', ring: 'каблучка', letter: 'лист', rose: 'троянда', bell: 'дзвіночок', star: 'зірка' }
  return (
    <>
      <Hud locale={locale} done={found.length} goal={PAIRS.length} tries={tries} />
      <div className="tpl-game-board tpl-game-cards" data-scene="rose">
        {cards.map((art, i) => {
          const done = found.includes(art)
          const up = done || open.includes(i)
          return (
            <button
              key={i}
              type="button"
              data-up={up}
              data-done={done}
              aria-label={up ? `${card} ${i + 1}: ${names[art]}` : `${card} ${i + 1}`}
              onClick={() => !done && flip(i)}
            >
              <FestiveArt name={up ? art : 'heartline'} />
            </button>
          )
        })}
      </div>
    </>
  )
}

const FLOWERS: ArtName[] = ['tulip', 'daisy', 'rose', 'iris']

/** Repeat the order in which the flowers light up. */
export function BouquetGame({ level, locale, onEnd }: GameProps) {
  const length = byLevel(level, 4, 5, 6)
  const [order] = useState(() => Array.from({ length }, () => roll(FLOWERS.length)))
  // Even steps light a flower, odd ones are the pause between two.
  const [step, setStep] = useState(-1)
  const [got, setGot] = useState(0)
  const [lives, setLives] = useState(2)
  const showing = step < length * 2
  const won = got === length
  const lit = showing && step >= 0 && step % 2 === 0 ? order[step / 2] : null

  useEffect(() => {
    if (!showing || lives <= 0) return
    const timer = setTimeout(() => setStep(step + 1), step < 0 ? 900 : step % 2 ? 220 : byLevel(level, 700, 560, 430))
    return () => clearTimeout(timer)
  }, [step, showing, level, lives])
  useFinish(won ? true : lives <= 0 ? false : null, onEnd, 900)

  const pick = (flower: number) => {
    if (showing || won || lives <= 0) return
    if (order[got] === flower) return setGot(got + 1)
    setLives(lives - 1)
    setGot(0)
    setStep(-1)
  }
  const names = locale === 'ru' ? ['Тюльпан', 'Ромашка', 'Роза', 'Ирис'] : ['Тюльпан', 'Ромашка', 'Троянда', 'Ірис']
  const say = locale === 'ru' ? ['Запоминайте', 'Теперь вы'] : ['Запам’ятовуйте', 'Тепер ви']
  return (
    <>
      <Hud locale={locale} done={got} goal={length} tries={lives} />
      <div className="tpl-game-board tpl-game-flowers" data-scene="meadow">
        <p className="tpl-game-say" aria-live="polite">
          {showing ? say[0] : say[1]}
          <span className="sr-only">{lit === null ? '' : `: ${names[lit]}`}</span>
        </p>
        {FLOWERS.map((art, i) => (
          <button key={art} type="button" aria-label={names[i]} data-lit={lit === i} disabled={showing} onClick={() => pick(i)}>
            <FestiveArt name={art} />
          </button>
        ))}
        <div className="tpl-game-vase" aria-hidden="true">
          {order.slice(0, got).map((flower, i) => (
            <FestiveArt key={i} name={FLOWERS[flower]} />
          ))}
        </div>
      </div>
    </>
  )
}

type Example = { text: string; answer: number; options: number[] }

function example(level: GameProps['level']): Example {
  const kind = roll(byLevel(level, 2, 3, 4))
  const top = byLevel(level, 20, 50, 90)
  let a = 5 + roll(top)
  let b = 2 + roll(top)
  let answer = a + b
  let sign = '+'
  if (kind === 1) {
    if (b > a) [a, b] = [b, a]
    answer = a - b
    sign = '−'
  } else if (kind > 1) {
    a = 2 + roll(8)
    b = 2 + roll(8)
    answer = a * b
    sign = '×'
  }
  const near = new Set([answer])
  while (near.size < 4) near.add(Math.max(0, answer + roll(13) - 6))
  return { text: `${a} ${sign} ${b}`, answer, options: shuffled([...near]) }
}

/** Five sums on the blackboard, one mistake allowed. */
export function SchoolGame({ level, locale, onEnd }: GameProps) {
  const goal = 5
  const [sums] = useState(() => Array.from({ length: goal + 1 }, () => example(level)))
  const [at, setAt] = useState(0)
  const [wrong, setWrong] = useState(0)
  const right = at - wrong
  const won = right >= goal
  const [seconds] = useCountdown(byLevel(level, 60, 45, 35), () => !won && onEnd(false))
  useFinish(won ? true : wrong > 1 ? false : null, onEnd)

  const sum = sums[Math.min(at, goal)]
  const answer = (value: number) => {
    if (won || wrong > 1) return
    if (value !== sum.answer) setWrong(wrong + 1)
    setAt(at + 1)
  }
  return (
    <>
      <Hud locale={locale} done={right} goal={goal} seconds={seconds} />
      <div className="tpl-game-board tpl-game-school" data-scene="board">
        <p aria-live="polite">{won ? '5+' : `${sum.text} = ?`}</p>
        <div>
          {sum.options.map((value) => (
            <button key={value} type="button" onClick={() => answer(value)}>
              {value}
            </button>
          ))}
        </div>
        <span className="tpl-game-marks" aria-hidden="true">
          {'✓'.repeat(Math.max(0, right))}
          {'✗'.repeat(wrong)}
        </span>
      </div>
    </>
  )
}
