import { between, blink, byLevel, clamp, H, hurt, near, sweep, W, type Arcade, type Level, type Pen, type World } from '@/lib/shop/arcade/core'

/* ---------- downhill sled race ---------- */

type Thing = { kind: 'tree' | 'rock' | 'gift' | 'star'; x: number; y: number }
type SledWorld = World & {
  level: Level; x: number; lean: number; speed: number; gap: number; safe: number; rush: number; things: Thing[]; trail: { x: number; y: number }[]
}

export const sled: Arcade<SledWorld> = {
  art: ['gift', 'star'],
  goals: { easy: [10, 20, 32], normal: [14, 28, 45], hard: [18, 36, 60] },
  create: (level) => ({
    score: 0, lives: 3, left: null, time: 0, level, x: 50, lean: 0, speed: byLevel(level, 46, 54, 64), gap: 0, safe: 0, rush: 0, things: [], trail: [],
  }),
  step(w, dt, input, fx, rnd) {
    w.speed = Math.min(byLevel(w.level, 82, 98, 116), w.speed + dt * 1.5)
    w.safe = Math.max(0, w.safe - dt)
    w.rush = Math.max(0, w.rush - dt)
    const pace = w.speed * (w.rush > 0 ? 1.45 : 1)
    const move = (clamp(input.x, 6, 94) - w.x) * Math.min(1, dt * 9)
    w.x += move
    w.lean += (clamp(move * 0.35, -0.6, 0.6) - w.lean) * Math.min(1, dt * 10)
    w.trail.push({ x: w.x, y: 98 })
    for (const mark of w.trail) mark.y -= pace * dt
    sweep(w.trail, (mark) => mark.y > -5)

    w.gap -= pace * dt
    if (w.gap <= 0) {
      w.gap = between(rnd, 28, 38)
      // One lane of five always stays open and holds the reward.
      const open = Math.floor(rnd() * 5)
      const blocked = byLevel(w.level, 1, 2, 2) + (rnd() < 0.3 ? 1 : 0)
      const lanes = [0, 1, 2, 3, 4].filter((lane) => lane !== open).sort(() => rnd() - 0.5).slice(0, blocked)
      for (const lane of lanes) w.things.push({ kind: rnd() < 0.7 ? 'tree' : 'rock', x: 10 + lane * 20 + between(rnd, -3, 3), y: H + 10 })
      if (rnd() < 0.75) w.things.push({ kind: rnd() < 0.1 ? 'star' : 'gift', x: 10 + open * 20, y: H + 10 })
    }
    for (const thing of w.things) thing.y -= pace * dt
    const me = { x: w.x, y: 30 }
    sweep(w.things, (thing) => {
      if (thing.y < -12) return false
      if (thing.kind === 'gift' || thing.kind === 'star') {
        if (!near(thing, me, 10)) return true
        const points = thing.kind === 'star' ? 3 : w.rush > 0 ? 2 : 1
        w.score += points
        if (thing.kind === 'star') {
          w.rush = 3
          w.safe = Math.max(w.safe, 3)
        }
        fx.burst(thing.x, thing.y, '#f7cf57')
        fx.text(thing.x, thing.y - 6, `+${points}`)
        return false
      }
      if (near({ x: thing.x, y: thing.y + 2 }, me, 7.5) && w.safe <= 0) {
        hurt(w, me.x, me.y, fx)
        return false
      }
      return true
    })
  },
  draw({ ctx, art }, w) {
    ctx.fillStyle = '#eaf5fd'
    ctx.fillRect(0, 0, W, H)
    ctx.strokeStyle = '#d3e6f4'
    ctx.lineWidth = 1.4
    for (let i = 0; i < 9; i++) {
      const y = H - ((w.time * w.speed + i * 17) % 150)
      ctx.beginPath()
      ctx.moveTo(8 + ((i * 37) % 80), y)
      ctx.lineTo(14 + ((i * 37) % 80), y + 1)
      ctx.stroke()
    }
    ctx.strokeStyle = '#b9d3e6'
    ctx.lineWidth = 1.1
    for (const side of [-2.6, 2.6]) {
      ctx.beginPath()
      w.trail.forEach((mark, i) => ctx[i ? 'lineTo' : 'moveTo'](mark.x + side, mark.y - 66))
      ctx.stroke()
    }
    for (const thing of w.things) {
      if (thing.kind === 'gift' || thing.kind === 'star') art(thing.kind, thing.x, thing.y, 11)
      else if (thing.kind === 'tree') tree(ctx, thing.x, thing.y)
      else rock(ctx, thing.x, thing.y)
    }
    if (blink(w) && w.rush <= 0) return
    ctx.save()
    ctx.translate(w.x, 30)
    ctx.rotate(-w.lean)
    if (w.rush > 0) {
      ctx.fillStyle = '#f7cf5799'
      ctx.beginPath()
      ctx.ellipse(0, 0, 10, 13, 0, 0, 7)
      ctx.fill()
    }
    ctx.fillStyle = '#7a4a22'
    ctx.fillRect(-4.6, -7, 1.6, 15)
    ctx.fillRect(3, -7, 1.6, 15)
    ctx.fillStyle = '#c8202f'
    ctx.beginPath()
    ctx.roundRect(-4, -6, 8, 12, 2)
    ctx.fill()
    ctx.fillStyle = '#2f6fb3'
    ctx.beginPath()
    ctx.ellipse(0, -1, 3.8, 4.4, 0, 0, 7)
    ctx.fill()
    ctx.fillStyle = '#f3c9a5'
    ctx.beginPath()
    ctx.arc(0, 2.4, 2.8, 0, 7)
    ctx.fill()
    ctx.fillStyle = '#e8b62e'
    ctx.beginPath()
    ctx.arc(0, 1.6, 2.9, Math.PI, 0)
    ctx.fill()
    ctx.restore()
  },
}

function tree(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.fillStyle = '#6f4a2a'
  ctx.fillRect(x - 1.2, y + 5, 2.4, 4)
  for (const [i, half] of [8, 6.4, 4.6].entries()) {
    const base = y + 6 - i * 5
    ctx.fillStyle = i % 2 ? '#2f8056' : '#256b47'
    ctx.beginPath()
    ctx.moveTo(x - half, base)
    ctx.lineTo(x + half, base)
    ctx.lineTo(x, base - 9)
    ctx.fill()
  }
  ctx.fillStyle = '#fff'
  ctx.beginPath()
  ctx.moveTo(x - 2.2, y - 9)
  ctx.lineTo(x + 2.2, y - 9)
  ctx.lineTo(x, y - 13)
  ctx.fill()
}

function rock(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.fillStyle = '#8796a5'
  ctx.beginPath()
  ctx.moveTo(x - 7, y + 5)
  ctx.lineTo(x - 5, y - 3)
  ctx.lineTo(x, y - 6)
  ctx.lineTo(x + 5, y - 2)
  ctx.lineTo(x + 7, y + 5)
  ctx.fill()
  ctx.fillStyle = '#fff'
  ctx.beginPath()
  ctx.ellipse(x, y - 4, 4.4, 1.9, 0, 0, 7)
  ctx.fill()
}

/* ---------- night flight over the roofs ---------- */

type Gate = { x: number; top: number; bottom: number; passed: boolean }
type SleighWorld = World & { level: Level; y: number; vy: number; safe: number; gap: number; gates: Gate[]; gifts: { x: number; y: number }[] }

const SLEIGH_X = 28

export const sleigh: Arcade<SleighWorld> = {
  art: ['gift'],
  goals: { easy: [6, 13, 22], normal: [9, 19, 32], hard: [12, 25, 42] },
  create: (level) => ({ score: 0, lives: 3, left: null, time: 0, level, y: 50, vy: -20, safe: 1.5, gap: 60, gates: [], gifts: [] }),
  step(w, dt, input, fx, rnd) {
    const pace = byLevel(w.level, 28, 33, 38) + Math.min(14, w.time * 0.3)
    w.safe = Math.max(0, w.safe - dt)
    if (input.tap) w.vy = -46
    w.vy = Math.min(70, w.vy + 118 * dt)
    w.y += w.vy * dt
    if (w.y < 7 || w.y > 116) {
      w.y = clamp(w.y, 7, 116)
      w.vy = w.y < 10 ? 0 : -48
    }
    w.gap -= pace * dt
    if (w.gap <= 0) {
      w.gap = byLevel(w.level, 56, 50, 46)
      const open = byLevel(w.level, 54, 48, 43)
      const top = between(rnd, 8, H - open - 14)
      w.gates.push({ x: W + 10, top, bottom: top + open, passed: false })
      w.gifts.push({ x: W + 10, y: top + open / 2 + between(rnd, -8, 8) })
      if (rnd() < 0.5) w.gifts.push({ x: W + 10 + w.gap / 2, y: between(rnd, 25, 95) })
    }
    const me = { x: SLEIGH_X, y: w.y }
    for (const gate of w.gates) {
      gate.x -= pace * dt
      if (!gate.passed && gate.x < SLEIGH_X - 8) gate.passed = true
      if (Math.abs(gate.x - SLEIGH_X) < 12 && (w.y - 4 < gate.top || w.y + 4 > gate.bottom)) hurt(w, me.x, me.y, fx)
    }
    sweep(w.gates, (gate) => gate.x > -12)
    sweep(w.gifts, (gift) => {
      gift.x -= pace * dt
      if (near(gift, me, 10.5)) {
        w.score += 1
        fx.burst(gift.x, gift.y, '#f7cf57')
        fx.text(gift.x, gift.y - 6, '+1')
        return false
      }
      return gift.x > -8
    })
  },
  draw({ ctx, art }, w) {
    const sky = ctx.createLinearGradient(0, 0, 0, H)
    sky.addColorStop(0, '#0f1f45')
    sky.addColorStop(1, '#46619c')
    ctx.fillStyle = sky
    ctx.fillRect(0, 0, W, H)
    ctx.fillStyle = '#fff3c4'
    ctx.beginPath()
    ctx.arc(80, 20, 8, 0, 7)
    ctx.fill()
    ctx.fillStyle = '#ffffffb0'
    for (let i = 0; i < 26; i++) ctx.fillRect(((i * 47.3 - w.time * (2 + (i % 3) * 3)) % W + W) % W, (i * 31.7) % 100, 0.8, 0.8)
    ctx.fillStyle = '#243a6b'
    for (let i = 0; i < 7; i++) {
      const x = ((i * 22 - w.time * 9) % 154 + 154) % 154 - 26
      ctx.fillRect(x, 104 - (i % 3) * 6, 20, 40)
      ctx.beginPath()
      ctx.moveTo(x - 2, 104 - (i % 3) * 6)
      ctx.lineTo(x + 10, 94 - (i % 3) * 6)
      ctx.lineTo(x + 22, 104 - (i % 3) * 6)
      ctx.fill()
    }
    for (const gate of w.gates) {
      ctx.fillStyle = '#e9f4ff'
      ctx.beginPath()
      ctx.moveTo(gate.x - 8, -2)
      ctx.lineTo(gate.x + 8, -2)
      ctx.lineTo(gate.x, gate.top)
      ctx.fill()
      ctx.fillStyle = '#a5cbea'
      ctx.beginPath()
      ctx.moveTo(gate.x, -2)
      ctx.lineTo(gate.x + 8, -2)
      ctx.lineTo(gate.x, gate.top)
      ctx.fill()
      ctx.fillStyle = '#a34a35'
      ctx.fillRect(gate.x - 7, gate.bottom + 4, 14, H)
      ctx.strokeStyle = '#7f3524'
      ctx.lineWidth = 0.7
      for (let y = gate.bottom + 9; y < H; y += 5) {
        ctx.beginPath()
        ctx.moveTo(gate.x - 7, y)
        ctx.lineTo(gate.x + 7, y)
        ctx.stroke()
      }
      ctx.fillStyle = '#fff'
      ctx.beginPath()
      ctx.roundRect(gate.x - 9, gate.bottom, 18, 5, 2.5)
      ctx.fill()
    }
    for (const gift of w.gifts) art('gift', gift.x, gift.y + Math.sin(w.time * 4 + gift.y) * 1.2, 10)
    if (blink(w)) return
    flyer(ctx, w)
  },
}

function flyer(ctx: CanvasRenderingContext2D, w: SleighWorld) {
  ctx.save()
  ctx.translate(SLEIGH_X, w.y)
  ctx.rotate(clamp(w.vy / 160, -0.35, 0.4))
  const leg = Math.sin(w.time * 16) * 2
  ctx.strokeStyle = '#6b4327'
  ctx.lineWidth = 1.5
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(7, 2)
  ctx.lineTo(5.5 - leg, 6)
  ctx.moveTo(12, 2)
  ctx.lineTo(13.5 + leg, 6)
  ctx.stroke()
  ctx.fillStyle = '#8a5a35'
  ctx.beginPath()
  ctx.ellipse(9.5, 0, 5, 2.8, 0, 0, 7)
  ctx.ellipse(15, -4, 2.6, 2, 0.3, 0, 7)
  ctx.fill()
  ctx.lineWidth = 0.9
  ctx.beginPath()
  ctx.moveTo(14, -6)
  ctx.lineTo(12.5, -10)
  ctx.moveTo(13.4, -8)
  ctx.lineTo(15.5, -10)
  ctx.stroke()
  ctx.fillStyle = '#e5262f'
  ctx.beginPath()
  ctx.arc(17.4, -3.6, 1.1, 0, 7)
  ctx.fill()
  ctx.strokeStyle = '#f2c14e'
  ctx.lineWidth = 1.2
  ctx.beginPath()
  ctx.moveTo(-12, 7)
  ctx.lineTo(3, 7)
  ctx.quadraticCurveTo(6, 7, 5, 3.5)
  ctx.moveTo(5, 0)
  ctx.lineTo(0, 0)
  ctx.stroke()
  ctx.fillStyle = '#c8202f'
  ctx.beginPath()
  ctx.moveTo(-12, -5)
  ctx.quadraticCurveTo(-9, 1, 2, -1)
  ctx.lineTo(2, 5)
  ctx.lineTo(-10, 5)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = '#c8202f'
  ctx.beginPath()
  ctx.arc(-4, -4, 3.6, 0, 7)
  ctx.fill()
  ctx.fillStyle = '#f3c9a5'
  ctx.beginPath()
  ctx.arc(-3.5, -8, 2.3, 0, 7)
  ctx.fill()
  ctx.fillStyle = '#fff'
  ctx.beginPath()
  ctx.ellipse(-3, -6.5, 2.2, 1.7, 0, 0, 7)
  ctx.fill()
  ctx.fillStyle = '#c8202f'
  ctx.beginPath()
  ctx.moveTo(-6, -9)
  ctx.lineTo(-1, -9)
  ctx.lineTo(-7, -13)
  ctx.fill()
  ctx.restore()
}

/* ---------- three in a row with tree baubles ---------- */

export const GEMS = 6
export const ROWS = 7
export const COLS = 6
const CELL = 16
const LEFT = (W - COLS * CELL) / 2
const TOP = H - ROWS * CELL - 4

type Gem = { kind: number; /** Offset from its place, in cells. */ dx: number; dy: number; gone: number }
export type BaubleWorld = World & { grid: Gem[]; picked: number | null; back: [number, number] | null; combo: number; calm: number; down: boolean }

const KINDS = ['ball', 'star', 'gift', 'bell', 'flake', 'heart'] as const
const BASE = ['#f7dada', '#fbeac0', '#f9d6c6', '#f6e3b0', '#d5e9f9', '#f9d3de']

/** Every cell that is part of a row of three or more. */
export function matches(kinds: readonly number[]): Set<number> {
  const out = new Set<number>()
  const line = (cells: number[]) => {
    let run: number[] = []
    for (const cell of [...cells, -1]) {
      if (cell >= 0 && run.length && kinds[cell] === kinds[run[0]]) {
        run.push(cell)
        continue
      }
      if (run.length > 2) run.forEach((c) => out.add(c))
      run = cell >= 0 ? [cell] : []
    }
  }
  for (let r = 0; r < ROWS; r++) line(Array.from({ length: COLS }, (_, c) => r * COLS + c))
  for (let c = 0; c < COLS; c++) line(Array.from({ length: ROWS }, (_, r) => r * COLS + c))
  return out
}

const beside = (a: number, b: number) =>
  Math.abs((a % COLS) - (b % COLS)) + Math.abs(Math.floor(a / COLS) - Math.floor(b / COLS)) === 1

export function hasMove(kinds: readonly number[]): [number, number] | null {
  for (let a = 0; a < kinds.length; a++) {
    for (const b of [a + 1, a + COLS]) {
      if (b >= kinds.length || !beside(a, b)) continue
      const next = [...kinds]
      ;[next[a], next[b]] = [next[b], next[a]]
      if (matches(next).size) return [a, b]
    }
  }
  return null
}

/** A board without ready rows but with a move to make. */
export function freshKinds(rnd: () => number): number[] {
  for (;;) {
    const kinds: number[] = []
    for (let i = 0; i < ROWS * COLS; i++) {
      let kind = Math.floor(rnd() * GEMS)
      const row = i % COLS > 1 && kinds[i - 1] === kinds[i - 2] ? kinds[i - 1] : -1
      const col = i >= COLS * 2 && kinds[i - COLS] === kinds[i - COLS * 2] ? kinds[i - COLS] : -1
      while (kind === row || kind === col) kind = (kind + 1) % GEMS
      kinds.push(kind)
    }
    if (hasMove(kinds)) return kinds
  }
}

function swap(grid: Gem[], a: number, b: number) {
  const dx = (b % COLS) - (a % COLS)
  const dy = Math.floor(b / COLS) - Math.floor(a / COLS)
  ;[grid[a], grid[b]] = [grid[b], grid[a]]
  Object.assign(grid[a], { dx, dy })
  Object.assign(grid[b], { dx: -dx, dy: -dy })
}

const at = (i: number) => ({ x: LEFT + ((i % COLS) + 0.5) * CELL, y: TOP + (Math.floor(i / COLS) + 0.5) * CELL })

export const baubles: Arcade<BaubleWorld> = {
  art: [...KINDS],
  goals: { easy: [200, 450, 800], normal: [300, 650, 1100], hard: [400, 850, 1500] },
  create: (level, rnd) => ({
    score: 0, lives: null, left: byLevel(level, 60, 55, 50), time: 0, picked: null, back: null, combo: 0, calm: 0, down: false,
    grid: freshKinds(rnd).map((kind) => ({ kind, dx: 0, dy: 0, gone: 0 })),
  }),
  step(w, dt, input, fx, rnd) {
    const { grid } = w
    let moving = false
    for (const gem of grid) {
      if (gem.gone > 0) {
        gem.gone += dt * 5
        moving = true
      }
      const slide = dt * 9
      for (const key of ['dx', 'dy'] as const) {
        if (gem[key] === 0) continue
        gem[key] = Math.abs(gem[key]) <= slide ? 0 : gem[key] - Math.sign(gem[key]) * slide
        moving = true
      }
    }
    pick(w, input, moving)
    if (grid.some((gem) => gem.gone >= 1)) {
      drop(grid, rnd)
      return
    }
    if (moving || w.picked === -1) return

    const found = matches(grid.map((gem) => gem.kind))
    if (found.size) {
      w.back = null
      w.combo += 1
      const points = found.size * 10 * w.combo + (found.size > 3 ? (found.size - 3) * 15 : 0)
      w.score += points
      if (w.left !== null && found.size > 3) w.left += 2
      let x = 0
      let y = 0
      for (const i of found) {
        grid[i].gone = 0.01
        const spot = at(i)
        x += spot.x / found.size
        y += spot.y / found.size
        fx.burst(spot.x, spot.y, ['#e2445c', '#f2b632', '#ef4a5a', '#eeb12f', '#7db6e6', '#e2395a'][grid[i].kind], 5)
      }
      fx.text(x, y, w.combo > 1 ? `+${points} ×${w.combo}` : `+${points}`)
      if (w.combo > 2) fx.shake(0.6)
      return
    }
    if (w.back) {
      swap(grid, ...w.back)
      w.back = null
      return
    }
    w.combo = 0
    // Looked for once, when the board has just come to rest.
    if (w.calm === 0 && !hasMove(grid.map((gem) => gem.kind))) freshKinds(rnd).forEach((kind, i) => Object.assign(grid[i], { kind, dy: -3 }))
    w.calm += dt
  },
  draw({ ctx, art }, w) {
    ctx.fillStyle = '#17483a'
    ctx.fillRect(0, 0, W, H)
    ctx.fillStyle = '#1f5a49'
    ctx.beginPath()
    ctx.roundRect(LEFT - 1, TOP - 1, COLS * CELL + 2, ROWS * CELL + 2, 3)
    ctx.fill()
    // After a few quiet seconds a possible move is shown.
    const hint = w.calm > 4 ? hasMove(w.grid.map((gem) => gem.kind)) : null
    w.grid.forEach((gem, i) => {
      const spot = at(i)
      const x = spot.x + gem.dx * CELL
      const y = spot.y + gem.dy * CELL
      if (y < TOP - CELL / 2) return
      const size = Math.max(0, 1 - gem.gone)
      const nod = hint?.includes(i) ? Math.sin(w.time * 9) * 0.6 : 0
      ctx.fillStyle = w.picked === i ? '#fff' : BASE[gem.kind]
      ctx.beginPath()
      ctx.arc(x, y + nod, 7.2 * size, 0, 7)
      ctx.fill()
      if (w.picked === i) {
        ctx.strokeStyle = '#f7cf57'
        ctx.lineWidth = 1.2
        ctx.stroke()
      }
      art(KINDS[gem.kind], x, y + nod, 11 * size)
    })
  },
}

function pick(w: BaubleWorld, input: { x: number; y: number; down: boolean; tap: boolean }, moving: boolean) {
  const col = Math.floor((input.x - LEFT) / CELL)
  const row = Math.floor((input.y - TOP) / CELL)
  const cell = col >= 0 && col < COLS && row >= 0 && row < ROWS ? row * COLS + col : null
  if (moving || cell === null) return
  const go = (from: number) => {
    swap(w.grid, from, cell)
    w.back = [from, cell]
    w.picked = null
    w.calm = 0
  }
  if (input.tap) {
    if (w.picked !== null && beside(w.picked, cell)) go(w.picked)
    else w.picked = w.picked === cell ? null : cell
  } else if (input.down && w.picked !== null && beside(w.picked, cell)) {
    // Dragged onto the neighbour.
    go(w.picked)
  }
}

function drop(grid: Gem[], rnd: () => number) {
  for (let c = 0; c < COLS; c++) {
    let to = ROWS - 1
    for (let r = ROWS - 1; r >= 0; r--) {
      const gem = grid[r * COLS + c]
      if (gem.gone > 0) continue
      if (to !== r) grid[to * COLS + c] = { ...gem, dy: r - to }
      to -= 1
    }
    for (let r = to; r >= 0; r--) grid[r * COLS + c] = { kind: Math.floor(rnd() * GEMS), dx: 0, dy: -(to + 1), gone: 0 }
  }
}

/* ---------- New Year fireworks ---------- */

type Rocket = { x: number; y: number; vx: number; vy: number; color: string; bomb: boolean; gold: boolean }
type FireWorld = World & { level: Level; safe: number; wait: number; rockets: Rocket[]; blade: { x: number; y: number; age: number }[]; streak: number; streakLeft: number }

const SPARKS = ['#ff5d6c', '#59c8ff', '#7be27f', '#ffb84d', '#d68cff']

export const fireworks: Arcade<FireWorld> = {
  art: [],
  goals: { easy: [18, 40, 70], normal: [25, 55, 95], hard: [32, 70, 120] },
  create: (level) => ({ score: 0, lives: 3, left: 45, time: 0, level, safe: 0, wait: 0.4, rockets: [], blade: [], streak: 0, streakLeft: 0 }),
  step(w, dt, input, fx, rnd) {
    w.safe = Math.max(0, w.safe - dt)
    w.streakLeft -= dt
    if (w.streakLeft <= 0) w.streak = 0
    w.wait -= dt
    if (w.wait <= 0) {
      w.wait = Math.max(0.45, byLevel(w.level, 1.25, 1.05, 0.9) - w.time * 0.012)
      const volley = 1 + Math.floor(rnd() * Math.min(4, 1.6 + w.time / 10))
      for (let i = 0; i < volley; i++) {
        const x = between(rnd, 14, 86)
        w.rockets.push({
          x, y: H + 6 + i * 5, vx: (50 - x) * between(rnd, 0.05, 0.35), vy: -between(rnd, 88, 112),
          color: SPARKS[Math.floor(rnd() * SPARKS.length)], bomb: rnd() < byLevel(w.level, 0.08, 0.14, 0.2), gold: rnd() < 0.08,
        })
      }
    }
    for (const spot of w.blade) spot.age += dt
    sweep(w.blade, (spot) => spot.age < 0.16)
    if (input.down) w.blade.push({ x: input.x, y: input.y, age: 0 })

    for (const rocket of w.rockets) {
      rocket.vy += 52 * dt
      rocket.x += rocket.vx * dt
      rocket.y += rocket.vy * dt
    }
    sweep(w.rockets, (rocket) => {
      if (rocket.y > H + 24 || (rocket.vy > 0 && rocket.y > H + 8)) return false
      if (!input.down || rocket.y > H || !cut(w.blade, rocket)) return true
      if (rocket.bomb) {
        w.streak = 0
        hurt(w, rocket.x, rocket.y, fx)
        fx.burst(rocket.x, rocket.y, '#8a8f98', 24)
        return false
      }
      w.streak += 1
      w.streakLeft = 0.7
      const points = (rocket.gold ? 5 : 1) + (w.streak > 2 ? w.streak - 2 : 0)
      w.score += points
      fx.burst(rocket.x, rocket.y, rocket.gold ? '#ffd84d' : rocket.color, rocket.gold ? 44 : 28)
      fx.text(rocket.x, rocket.y, w.streak > 2 ? `+${points} ×${w.streak}` : `+${points}`)
      return false
    })
  },
  draw({ ctx }, w) {
    const sky = ctx.createLinearGradient(0, 0, 0, H)
    sky.addColorStop(0, '#0a0f2b')
    sky.addColorStop(1, '#35306b')
    ctx.fillStyle = sky
    ctx.fillRect(0, 0, W, H)
    ctx.fillStyle = '#ffffff90'
    for (let i = 0; i < 30; i++) ctx.fillRect((i * 37.7) % W, (i * 23.1) % 80, 0.6, 0.6)
    skyline(ctx)
    for (const rocket of w.rockets) {
      ctx.save()
      ctx.translate(rocket.x, rocket.y)
      if (rocket.bomb) {
        ctx.fillStyle = '#20232b'
        ctx.strokeStyle = '#ff5d6c'
        ctx.lineWidth = 0.9
        ctx.beginPath()
        ctx.arc(0, 0, 5, 0, 7)
        ctx.fill()
        ctx.stroke()
        ctx.beginPath()
        ctx.moveTo(-2, -2)
        ctx.lineTo(2, 2)
        ctx.moveTo(2, -2)
        ctx.lineTo(-2, 2)
        ctx.stroke()
      } else {
        ctx.rotate(Math.atan2(rocket.vx, -rocket.vy))
        ctx.fillStyle = '#ffd98a'
        ctx.beginPath()
        ctx.moveTo(-1.6, 6)
        ctx.lineTo(1.6, 6)
        ctx.lineTo(0, 11 + Math.sin(w.time * 40) * 2)
        ctx.fill()
        ctx.fillStyle = rocket.gold ? '#ffd84d' : rocket.color
        ctx.beginPath()
        ctx.roundRect(-2.6, -4, 5.2, 10, 1)
        ctx.fill()
        ctx.beginPath()
        ctx.moveTo(-3.4, -3.6)
        ctx.lineTo(3.4, -3.6)
        ctx.lineTo(0, -9)
        ctx.fill()
        ctx.fillStyle = '#ffffffb0'
        ctx.fillRect(-2.6, 0, 5.2, 1.6)
      }
      ctx.restore()
    }
    ctx.strokeStyle = '#ffffffd0'
    ctx.lineCap = 'round'
    for (let i = 1; i < w.blade.length; i++) {
      ctx.lineWidth = 2.2 * (1 - w.blade[i].age / 0.16)
      ctx.beginPath()
      ctx.moveTo(w.blade[i - 1].x, w.blade[i - 1].y)
      ctx.lineTo(w.blade[i].x, w.blade[i].y)
      ctx.stroke()
    }
  },
}

/** Did the last stroke of the finger go through the rocket? */
function cut(blade: { x: number; y: number }[], spot: { x: number; y: number }): boolean {
  const b = blade.at(-1)
  if (!b) return false
  const a = blade.at(-2) ?? b
  const long = (b.x - a.x) ** 2 + (b.y - a.y) ** 2
  const part = long ? clamp(((spot.x - a.x) * (b.x - a.x) + (spot.y - a.y) * (b.y - a.y)) / long, 0, 1) : 0
  return near(spot, { x: a.x + (b.x - a.x) * part, y: a.y + (b.y - a.y) * part }, 8)
}

function skyline(ctx: Pen['ctx']) {
  for (let i = 0; i < 9; i++) {
    const tall = 12 + ((i * 7) % 15)
    ctx.fillStyle = '#141838'
    ctx.fillRect(i * 11.5 - 1, H - tall, 11, tall)
    ctx.fillStyle = '#ffd98a'
    for (let y = H - tall + 3; y < H - 2; y += 4.5) if ((i + Math.floor(y)) % 3) ctx.fillRect(i * 11.5 + 1.5 + ((Math.floor(y) * 3) % 5), y, 1.4, 1.8)
  }
}
