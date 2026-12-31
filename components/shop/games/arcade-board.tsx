'use client'

import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { FestiveArt } from '@/components/shop/festive-art'
import { Hud, type GameProps } from '@/components/shop/games/parts'
import { H, isOver, starsOf, W, type Arcade, type Fx, type Input, type World } from '@/lib/shop/arcade/core'
import type { ArtName } from '@/lib/shop/festive-art'

type Spark = { x: number; y: number; vx: number; vy: number; life: number; color: string }
type Note = { x: number; y: number; life: number; words: string }

const chance = () => Math.random()

/** Runs one arcade game on a canvas: input, sparks, sprites, score. */
export function ArcadeBoard({ game, level, locale, onEnd, label }: GameProps & { game: Arcade; label: string }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const sprites = useRef<HTMLDivElement>(null)
  const goals = game.goals[level]
  const [hud, setHud] = useState<Pick<World, 'score' | 'lives' | 'left'>>({ score: 0, lives: null, left: null })
  const show = useEffectEvent((world: World) => {
    const next = { score: world.score, lives: world.lives, left: world.left === null ? null : Math.max(0, Math.ceil(world.left)) }
    setHud((was) => (was.score === next.score && was.lives === next.lives && was.left === next.left ? was : next))
  })
  const end = useEffectEvent((score: number) => onEnd(starsOf(score, goals)))

  useEffect(() => {
    const board = canvas.current
    const ctx = board?.getContext('2d')
    if (!board || !ctx) return
    const world = game.create(level, chance)
    const input: Input = { x: 50, y: 60, down: false, tap: false }
    const keys = new Set<string>()
    const sparks: Spark[] = []
    const notes: Note[] = []
    let shake = 0
    let finished = 0
    let sent = false

    const images = new Map<string, HTMLImageElement>()
    for (const svg of sprites.current?.querySelectorAll('svg') ?? []) {
      const image = new Image()
      const copy = svg.cloneNode(true) as SVGElement
      copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
      // Firefox draws an SVG image only when it has a size.
      copy.setAttribute('width', '160')
      copy.setAttribute('height', '160')
      image.src = `data:image/svg+xml,${encodeURIComponent(copy.outerHTML)}`
      images.set(svg.parentElement?.dataset.art ?? '', image)
    }
    const art = (name: ArtName, x: number, y: number, size: number, turn = 0) => {
      const image = images.get(name)
      if (!image?.complete || !image.naturalWidth || size <= 0) return
      ctx.save()
      ctx.translate(x, y)
      if (turn) ctx.rotate(turn)
      ctx.drawImage(image, -size / 2, -size / 2, size, size)
      ctx.restore()
    }
    const fx: Fx = {
      burst(x, y, color, count = 12) {
        for (let i = 0; i < count; i++) {
          const way = chance() * 7
          const speed = 12 + chance() * 46
          sparks.push({ x, y, vx: Math.cos(way) * speed, vy: Math.sin(way) * speed, life: 0.4 + chance() * 0.5, color })
        }
      },
      text: (x, y, words) => void notes.push({ x: Math.min(88, Math.max(12, x)), y: Math.max(10, y), life: 0.9, words }),
      shake(power = 1) {
        shake = power
      },
    }

    const point = (e: PointerEvent) => {
      const box = board.getBoundingClientRect()
      input.x = Math.min(W, Math.max(0, ((e.clientX - box.left) / box.width) * W))
      input.y = Math.min(H, Math.max(0, ((e.clientY - box.top) / box.height) * H))
    }
    const press = (e: PointerEvent) => {
      e.preventDefault()
      board.focus({ preventScroll: true })
      board.setPointerCapture(e.pointerId)
      point(e)
      input.down = input.tap = true
    }
    const lift = () => {
      input.down = false
    }
    const key = (e: KeyboardEvent) => {
      if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(e.key)) return
      e.preventDefault()
      if (e.type === 'keyup') {
        keys.delete(e.key)
        if (e.key === ' ') input.down = false
      } else {
        if (e.key === ' ' && !e.repeat) input.down = input.tap = true
        keys.add(e.key)
      }
    }
    // A key or finger lifted outside the page is never reported.
    const leave = () => {
      keys.clear()
      input.down = false
    }
    board.addEventListener('pointermove', point)
    board.addEventListener('pointerdown', press)
    board.addEventListener('pointerup', lift)
    board.addEventListener('pointercancel', lift)
    board.addEventListener('keydown', key)
    board.addEventListener('keyup', key)
    board.addEventListener('blur', leave)
    board.focus({ preventScroll: true })

    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const family = getComputedStyle(board).fontFamily
    let last = performance.now()
    let id = requestAnimationFrame(function frame(now) {
      // The first frame can carry a time from before the start.
      const dt = Math.min(0.04, Math.max(0, now - last) / 1000)
      last = now
      if (!finished) {
        const pace = 95 * dt
        input.x = Math.min(W, Math.max(0, input.x + (Number(keys.has('ArrowRight')) - Number(keys.has('ArrowLeft'))) * pace))
        input.y = Math.min(H, Math.max(0, input.y + (Number(keys.has('ArrowDown')) - Number(keys.has('ArrowUp'))) * pace))
        world.time += dt
        if (world.left !== null) world.left -= dt
        game.step(world, dt, input, fx, chance)
        input.tap = false
        show(world)
        if (isOver(world, goals)) finished = now
      } else if (!sent && now - finished > 1100) {
        sent = true
        end(world.score)
      }

      const size = Math.round(board.clientWidth * Math.min(2, window.devicePixelRatio || 1))
      if (board.width !== size) {
        board.width = size
        board.height = Math.round((size * H) / W)
      }
      ctx.setTransform(size / W, 0, 0, size / W, 0, 0)
      shake = Math.max(0, shake - dt * 3)
      if (!calm) ctx.translate((chance() - 0.5) * shake * 5, (chance() - 0.5) * shake * 5)
      game.draw({ ctx, art }, world)
      for (const spark of sparks) {
        spark.life -= dt
        spark.vy += 40 * dt
        spark.x += spark.vx * dt
        spark.y += spark.vy * dt
        ctx.globalAlpha = Math.max(0, Math.min(1, spark.life * 2.5))
        ctx.fillStyle = spark.color
        ctx.fillRect(spark.x - 0.7, spark.y - 0.7, 1.4, 1.4)
      }
      for (let i = sparks.length - 1; i >= 0; i--) if (sparks[i].life <= 0) sparks.splice(i, 1)
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.lineJoin = 'round'
      ctx.font = `800 7px ${family}`
      for (const note of notes) {
        note.life -= dt
        note.y -= 12 * dt
        ctx.globalAlpha = Math.max(0, Math.min(1, note.life * 2))
        ctx.strokeStyle = '#1b1430'
        ctx.lineWidth = 1.6
        ctx.strokeText(note.words, note.x, note.y)
        ctx.fillStyle = '#fff'
        ctx.fillText(note.words, note.x, note.y)
      }
      for (let i = notes.length - 1; i >= 0; i--) if (notes[i].life <= 0) notes.splice(i, 1)
      ctx.globalAlpha = 1
      id = requestAnimationFrame(frame)
    })
    return () => {
      cancelAnimationFrame(id)
      board.removeEventListener('pointermove', point)
      board.removeEventListener('pointerdown', press)
      board.removeEventListener('pointerup', lift)
      board.removeEventListener('pointercancel', lift)
      board.removeEventListener('keydown', key)
      board.removeEventListener('keyup', key)
      board.removeEventListener('blur', leave)
    }
  }, [game, level, goals])

  return (
    <>
      <Hud locale={locale} score={hud.score} goals={goals} seconds={hud.left ?? undefined} lives={hud.lives ?? undefined} />
      <canvas ref={canvas} tabIndex={0} role="application" aria-label={label} className="tpl-game-board tpl-game-arcade" />
      <div ref={sprites} hidden>
        {game.art.map((name) => (
          <span key={name} data-art={name}>
            <FestiveArt name={name} />
          </span>
        ))}
      </div>
    </>
  )
}
