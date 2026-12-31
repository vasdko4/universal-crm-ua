'use client'

import { useEffect, useRef, useState } from 'react'
import { FestiveArt } from '@/components/shop/festive-art'
import { boardPoint, byLevel, Hud, roll, shuffled, useCountdown, useFinish, useFrames, type GameProps } from '@/components/shop/games/parts'

type Falling = { id: number; x: number; y: number; bad: boolean }

/** Catch falling gifts in the sack; an icicle takes one away. */
export function GiftsGame({ level, locale, onEnd }: GameProps) {
  const goal = byLevel(level, 8, 10, 12)
  const speed = byLevel(level, 0.032, 0.041, 0.052)
  const [sack, setSack] = useState(50)
  const [world, setWorld] = useState<{ items: Falling[]; score: number; next: number; id: number }>({ items: [], score: 0, next: 0, id: 0 })
  const held = useRef(0)
  const won = world.score >= goal
  const [seconds] = useCountdown(30, () => !won && onEnd(false))
  useFinish(won ? true : null, onEnd)

  useFrames((ms) => {
    if (won || seconds <= 0) return
    const x = Math.min(92, Math.max(8, sack + held.current * ms * 0.09))
    if (x !== sack) setSack(x)
    setWorld((w) => {
      let { score, next, id } = w
      const items: Falling[] = []
      for (const item of w.items) {
        const y = item.y + speed * ms
        if (y > 74 && y < 86 && Math.abs(item.x - x) < 13) score = Math.max(0, score + (item.bad ? -1 : 1))
        else if (y < 104) items.push({ ...item, y })
      }
      next -= ms
      if (next <= 0) {
        id += 1
        items.push({ id, x: 8 + roll(85), y: -10, bad: id % 4 === 0 })
        next = byLevel(level, 900, 780, 660)
      }
      return { items, score, next, id }
    })
  })

  const steer = (e: React.KeyboardEvent, on: boolean) => {
    const way = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0
    if (!way) return
    e.preventDefault()
    if (on) held.current = way
    else if (held.current === way) held.current = 0
  }
  return (
    <>
      <Hud locale={locale} done={world.score} goal={goal} seconds={seconds} />
      <div
        className="tpl-game-board"
        data-scene="night"
        tabIndex={0}
        role="application"
        aria-label={locale === 'ru' ? 'Мешок: стрелки влево и вправо' : 'Мішок: стрілки вліво і вправо'}
        ref={focusOnce}
        onPointerMove={(e) => setSack(boardPoint(e).x)}
        onPointerDown={(e) => setSack(boardPoint(e).x)}
        onKeyDown={(e) => steer(e, true)}
        onKeyUp={(e) => steer(e, false)}
      >
        {world.items.map((item) => (
          <span key={item.id} className="tpl-game-item" style={{ left: `${item.x}%`, top: `${item.y}%` }}>
            <FestiveArt name={item.bad ? 'icicle' : 'gift'} />
          </span>
        ))}
        <svg viewBox="0 0 40 32" className="tpl-game-sack" style={{ left: `${sack}%` }} aria-hidden="true">
          <path d="M7 7q13 5 26 0 7 24-1 24H8Q0 31 7 7z" fill="#b3202e" />
          <path d="M5 5q15 7 30 0" stroke="#fff" strokeWidth="5" strokeLinecap="round" fill="none" />
          <path d="M14 20l6-6 6 6-6 6z" fill="#f2c14e" />
        </svg>
      </div>
    </>
  )
}

/** Keyboard players start steering at once. */
function focusOnce(node: HTMLElement | null) {
  node?.focus({ preventScroll: true })
}

const EGG = 'M50 6C68 14 82 40 82 62 82 82 68 95 50 95S18 82 18 62C18 40 32 14 50 6Z'
const EGG_PX = 400

/** Scratch the paint off a pysanka. Always won: the prize itself is the surprise. */
export function EggGame({ level, locale, onEnd }: GameProps) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const last = useRef<{ x: number; y: number } | null>(null)
  const [cleared, setCleared] = useState(0)
  const goal = byLevel(level, 45, 60, 75)
  const won = cleared >= goal
  useFinish(won ? true : null, onEnd, 900)

  useEffect(() => {
    const ctx = canvas.current?.getContext('2d', { willReadFrequently: true })
    if (!ctx) return
    const egg = new Path2D(EGG)
    ctx.setTransform(EGG_PX / 100, 0, 0, EGG_PX / 100, 0, 0)
    ctx.globalCompositeOperation = 'source-over'
    ctx.fillStyle = '#c9a24a'
    ctx.fill(egg)
    ctx.save()
    ctx.clip(egg)
    ctx.strokeStyle = '#e3c477'
    ctx.lineWidth = 2
    for (let y = 0; y < 120; y += 9) {
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(100, y - 22)
      ctx.stroke()
    }
    ctx.restore()
  }, [])

  const measure = () => {
    const data = canvas.current?.getContext('2d')?.getImageData(0, 0, EGG_PX, EGG_PX).data
    if (!data) return
    let left = 0
    for (let i = 3; i < data.length; i += 4 * 7) if (data[i] > 40) left++
    // The egg covers about 46% of the canvas.
    const whole = (EGG_PX * EGG_PX * 0.457) / 7
    setCleared(Math.max(0, Math.round((1 - left / whole) * 100)))
  }
  const rub = (e: React.PointerEvent<HTMLElement>) => {
    if (won || (e.pointerType === 'mouse' && e.buttons === 0)) return
    const ctx = canvas.current?.getContext('2d')
    if (!ctx) return
    const at = boardPoint(e)
    const from = last.current ?? at
    ctx.globalCompositeOperation = 'destination-out'
    ctx.lineCap = 'round'
    ctx.lineWidth = 15
    ctx.beginPath()
    ctx.moveTo(from.x, from.y)
    ctx.lineTo(at.x + 0.01, at.y)
    ctx.stroke()
    last.current = at
    measure()
  }
  const lift = () => {
    last.current = null
  }
  return (
    <>
      <Hud locale={locale} done={Math.min(100, Math.round((cleared / goal) * 100))} goal={100} />
      <div className="tpl-game-board" data-scene="spring" onPointerMove={rub} onPointerDown={rub} onPointerUp={lift} onPointerLeave={lift}>
        <svg viewBox="0 0 100 100" className="tpl-game-egg" aria-hidden="true">
          <defs>
            <clipPath id="festive-egg">
              <path d={EGG} />
            </clipPath>
          </defs>
          <g clipPath="url(#festive-egg)">
            <rect width="100" height="100" fill="#b31b28" />
            <path d="M0 30l8 8 8-8 8 8 8-8 8 8 8-8 8 8 8-8 8 8 8-8 8 8 8-8 8 8V44H0z" fill="#f7cf57" />
            <path d="M0 74l8-8 8 8 8-8 8 8 8-8 8 8 8-8 8 8 8-8 8 8 8-8 8 8 8-8V60H0z" fill="#f7cf57" />
            <rect y="44" width="100" height="16" fill="#1d1a1a" />
            <path d="M22 52l6-6 6 6-6 6zM44 52l6-6 6 6-6 6zM66 52l6-6 6 6-6 6z" fill="#fff" />
            <path d="M50 12l3 6 6 1-4 5 1 6-6-3-6 3 1-6-4-5 6-1z" fill="#fff" />
            <path d="M50 80q-10-7-10-1 0 6 10 12 10-6 10-12 0-6-10 1z" fill="#fff" />
          </g>
        </svg>
        <canvas ref={canvas} width={EGG_PX} height={EGG_PX} className="tpl-game-egg" data-gone={won} />
      </div>
      <button type="button" className="tpl-wheel-later" onClick={() => setCleared(100)}>
        {locale === 'ru' ? 'Стереть сразу' : 'Стерти одразу'}
      </button>
    </>
  )
}

const SCOOPS = ['#f79bb4', '#8ad1b2', '#fbe3a6', '#b98a68', '#b9a3e3', '#f6b26b']
const SCOOP_STEP = 10.5

/** Drop each scoop right over the cone. */
export function IcecreamGame({ level, locale, onEnd }: GameProps) {
  const goal = byLevel(level, 4, 5, 6)
  const tolerance = byLevel(level, 11, 8.5, 6.5)
  const pace = byLevel(level, 1.5, 2, 2.5)
  const clock = useRef(0)
  const [swing, setSwing] = useState(50)
  const [tower, setTower] = useState<number[]>([])
  const [drop, setDrop] = useState<{ x: number; ok: boolean; y: number } | null>(null)
  const [tries, setTries] = useState(3)
  const won = tower.length >= goal
  const lost = tries <= 0
  useFinish(won ? true : lost ? false : null, onEnd)

  const target = 66 - tower.length * SCOOP_STEP
  useFrames((ms) => {
    if (won || lost) return
    if (!drop) {
      clock.current += ms / 1000
      setSwing(50 + Math.sin(clock.current * pace) * 38)
      return
    }
    const y = drop.y + ms * 0.13
    if (y < (drop.ok ? target : 112)) return setDrop({ ...drop, y })
    if (drop.ok) setTower([...tower, drop.x])
    else setTries(tries - 1)
    setDrop(null)
  })

  const release = () => {
    if (drop || won || lost) return
    const under = tower.at(-1) ?? 50
    setDrop({ x: swing, y: 8, ok: Math.abs(swing - under) <= tolerance })
  }
  const scoop = (x: number, y: number, i: number, key: string) => (
    <circle key={key} cx={x} cy={y} r="9" fill={SCOOPS[i % SCOOPS.length]} stroke="#00000022" strokeWidth="0.6" />
  )
  return (
    <>
      <Hud locale={locale} done={tower.length} goal={goal} tries={tries} />
      <button type="button" className="tpl-game-board" data-scene="beach" onPointerDown={release} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && !e.repeat && release()}>
        <span className="sr-only">{locale === 'ru' ? 'Отпустить шарик' : 'Відпустити кульку'}</span>
        <svg viewBox="0 0 100 100" aria-hidden="true" className="size-full">
          <path d="M39 70h22L50 99z" fill="#d99a4e" />
          <path d="M43 70l10 21M50 70l6 14M57 70L47 91M50 70l-6 14" stroke="#b3752c" strokeWidth="1" />
          <rect x="37" y="68" width="26" height="4" rx="2" fill="#c4863a" />
          {tower.map((x, i) => scoop(x, 66 - i * SCOOP_STEP, i, `t${i}`))}
          {!won && !lost && (drop ? scoop(drop.x, drop.y, tower.length, 'drop') : scoop(swing, 8, tower.length, 'swing'))}
        </svg>
      </button>
    </>
  )
}

function SunflowerPicture() {
  return (
    <>
      <rect width="96" height="96" fill="#8fd0f2" />
      <circle cx="13" cy="13" r="9" fill="#fff0a8" />
      <path d="M66 14q3-8 11-5 8-3 10 5 6 1 4 6H62q-2-5 4-6z" fill="#fff" />
      <path d="M0 70q24-10 48-3t48-4v33H0z" fill="#f2c93a" />
      <path d="M0 82q26-8 50-2t46-3v19H0z" fill="#d8a520" />
      <path d="M48 50v46" stroke="#4d8b3a" strokeWidth="5" />
      <path d="M47 84Q24 86 20 68q22-2 27 16zM49 90q22 0 28-18-22-1-28 18z" fill="#5fa549" />
      {Array.from({ length: 16 }, (_, i) => (
        <path key={i} d="M48 12q8 12 0 26-8-14 0-26z" fill={i % 2 ? '#f7c325' : '#ffd84d'} transform={`rotate(${i * 22.5} 48 42)`} />
      ))}
      <circle cx="48" cy="42" r="14" fill="#6d3f18" />
      <circle cx="48" cy="42" r="8" fill="#4a2a10" />
    </>
  )
}

const mixedUp = (count: number): number[] => {
  const start = Array.from({ length: count }, (_, i) => i)
  let next = shuffled(start)
  while (next.filter((tile, i) => tile === i).length > 1) next = shuffled(start)
  return next
}

/** Swap tiles until the picture is whole. */
export function SunflowerGame({ level, locale, onEnd }: GameProps) {
  const side = byLevel(level, 3, 3, 4)
  const [tiles, setTiles] = useState(() => mixedUp(side * side))
  const [first, setFirst] = useState<number | null>(null)
  const placed = tiles.filter((tile, i) => tile === i).length
  const won = placed === tiles.length
  const [seconds] = useCountdown(byLevel(level, 90, 50, 80), () => !won && onEnd(false))
  useFinish(won ? true : null, onEnd, 1000)

  const tap = (i: number) => {
    if (won) return
    if (first === null) return setFirst(i)
    setTiles(tiles.map((tile, at) => (at === i ? tiles[first] : at === first ? tiles[i] : tile)))
    setFirst(null)
  }
  const size = 96 / side
  const part = locale === 'ru' ? 'Часть' : 'Частина'
  return (
    <>
      <Hud locale={locale} done={placed} goal={tiles.length} seconds={seconds} />
      <div className="tpl-game-board tpl-game-puzzle" data-won={won} style={{ gridTemplateColumns: `repeat(${side}, 1fr)` }}>
        {tiles.map((tile, i) => (
          <button key={i} type="button" aria-label={`${part} ${tile + 1}`} aria-pressed={first === i} onClick={() => tap(i)}>
            <svg viewBox={`${(tile % side) * size} ${Math.floor(tile / side) * size} ${size} ${size}`} aria-hidden="true">
              <SunflowerPicture />
            </svg>
          </button>
        ))}
      </div>
    </>
  )
}

type Hidden = { x: number; y: number; ghost: boolean }

/** Places on a loose 4×4 grid, so nothing overlaps. */
const hideAll = (pumpkins: number, ghosts: number): Hidden[] =>
  shuffled(Array.from({ length: 16 }, (_, i) => i))
    .slice(0, pumpkins + ghosts)
    .map((cell, i) => ({
      x: 13 + (cell % 4) * 24.5 + roll(7) - 3,
      y: 13 + Math.floor(cell / 4) * 24.5 + roll(7) - 3,
      ghost: i >= pumpkins,
    }))

/** Find the pumpkins with a torch. */
export function PumpkinsGame({ level, locale, onEnd }: GameProps) {
  const goal = byLevel(level, 5, 6, 7)
  const [items] = useState(() => hideAll(goal, byLevel(level, 2, 4, 6)))
  const [found, setFound] = useState<number[]>([])
  const [scared, setScared] = useState<number[]>([])
  const [light, setLight] = useState({ x: 50, y: 50 })
  const won = found.length >= goal
  const [seconds, take] = useCountdown(byLevel(level, 35, 28, 22), () => !won && onEnd(false))
  useFinish(won ? true : null, onEnd)

  const tap = (i: number) => {
    if (won || found.includes(i) || scared.includes(i)) return
    if (!items[i].ghost) return setFound([...found, i])
    setScared([...scared, i])
    take(3)
  }
  const names = locale === 'ru' ? ['Тыква', 'Привидение'] : ['Гарбуз', 'Привид']
  return (
    <>
      <Hud locale={locale} done={found.length} goal={goal} seconds={seconds} />
      <div className="tpl-game-board" data-scene="dark" onPointerMove={(e) => setLight(boardPoint(e))} onPointerDown={(e) => setLight(boardPoint(e))}>
        {items.map((item, i) => (
          <button
            key={i}
            type="button"
            className="tpl-game-hidden"
            aria-label={names[item.ghost ? 1 : 0]}
            data-found={found.includes(i)}
            data-scared={scared.includes(i)}
            style={{ left: `${item.x}%`, top: `${item.y}%` }}
            onFocus={() => setLight(item)}
            onClick={() => tap(i)}
          >
            <FestiveArt name={item.ghost ? 'ghost' : 'pumpkin'} />
          </button>
        ))}
        <span
          className="tpl-game-dark"
          data-off={won}
          style={{ background: `radial-gradient(circle at ${light.x}% ${light.y}%, transparent ${byLevel(level, 17, 14, 11)}%, #0b0716 ${byLevel(level, 28, 24, 20)}%)` }}
        />
        {found.map((i) => (
          <span key={i} className="tpl-game-found" style={{ left: `${items[i].x}%`, top: `${items[i].y}%` }}>
            <FestiveArt name="pumpkin" />
          </span>
        ))}
      </div>
    </>
  )
}
