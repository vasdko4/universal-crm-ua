import { between, blink, byLevel, clamp, H, hurt, near, sweep, W, type Arcade, type Level, type World } from '@/lib/shop/arcade/core'

/* ---------- Cupid's archery ---------- */

type Heart = { x: number; y: number; from: number; sway: number; speed: number; gold: boolean; cloud: boolean }
type Arrow = { x: number; y: number; vx: number; vy: number; hits: number }
type CupidWorld = World & { level: Level; safe: number; wait: number; reload: number; aim: number; hearts: Heart[]; arrows: Arrow[] }

const BOW = { x: 50, y: 114 }

export const cupid: Arcade<CupidWorld> = {
  art: ['heart'],
  goals: { easy: [14, 30, 50], normal: [20, 42, 70], hard: [26, 55, 90] },
  create: (level) => ({ score: 0, lives: 3, left: 45, time: 0, level, safe: 0, wait: 0, reload: 0, aim: 0, hearts: [], arrows: [] }),
  step(w, dt, input, fx, rnd) {
    w.safe = Math.max(0, w.safe - dt)
    w.reload = Math.max(0, w.reload - dt)
    w.aim = clamp(Math.atan2(input.x - BOW.x, BOW.y - Math.min(input.y, BOW.y - 6)), -1.25, 1.25)
    if (input.down && w.reload <= 0) {
      w.reload = 0.34
      w.arrows.push({ x: BOW.x, y: BOW.y, vx: Math.sin(w.aim) * 135, vy: -Math.cos(w.aim) * 135, hits: 0 })
    }
    w.wait -= dt
    if (w.wait <= 0) {
      w.wait = byLevel(w.level, 0.7, 0.58, 0.48)
      const from = between(rnd, 12, 88)
      const kind = rnd()
      w.hearts.push({
        x: from, from, y: 100, sway: between(rnd, 4, 13), speed: between(rnd, 15, 24) + w.time * 0.3,
        gold: kind < 0.09, cloud: kind > byLevel(w.level, 0.9, 0.85, 0.8),
      })
    }
    for (const heart of w.hearts) {
      heart.y -= heart.speed * (heart.gold ? 1.7 : 1) * dt
      heart.x = clamp(heart.from + Math.sin(heart.y * 0.08) * heart.sway, 6, 94)
    }
    for (const arrow of w.arrows) {
      arrow.x += arrow.vx * dt
      arrow.y += arrow.vy * dt
    }
    sweep(w.arrows, (arrow) => arrow.y > -8 && arrow.x > -8 && arrow.x < 108)
    sweep(w.hearts, (heart) => {
      if (heart.y < -8) return false
      const arrow = w.arrows.find((a) => near(a, heart, 7.5))
      if (!arrow) return true
      if (heart.cloud) {
        arrow.y = -50
        hurt(w, heart.x, heart.y, fx)
        return false
      }
      // One arrow through several hearts is worth more with each.
      arrow.hits += 1
      const points = (heart.gold ? 5 : 1) * arrow.hits
      w.score += points
      fx.burst(heart.x, heart.y, heart.gold ? '#f2c14e' : '#e2395a', 16)
      fx.text(heart.x, heart.y - 5, arrow.hits > 1 ? `+${points} ×${arrow.hits}` : `+${points}`)
      return false
    })
  },
  draw({ ctx, art }, w) {
    const sky = ctx.createLinearGradient(0, 0, 0, H)
    sky.addColorStop(0, '#f7b7c8')
    sky.addColorStop(1, '#fdeee3')
    ctx.fillStyle = sky
    ctx.fillRect(0, 0, W, H)
    ctx.fillStyle = '#ffffff90'
    for (const [x, y, r] of [[18, 24, 8], [28, 26, 6], [76, 44, 9], [87, 46, 6], [66, 46, 5]]) {
      ctx.beginPath()
      ctx.arc(x, y, r, 0, 7)
      ctx.fill()
    }
    for (const heart of w.hearts) {
      if (heart.cloud) {
        ctx.fillStyle = '#5c6274'
        for (const [dx, dy, r] of [[-3.5, 1, 4], [3.5, 1, 4], [0, -2, 5]]) {
          ctx.beginPath()
          ctx.arc(heart.x + dx, heart.y + dy, r, 0, 7)
          ctx.fill()
        }
        ctx.strokeStyle = '#ffd84d'
        ctx.lineWidth = 1.2
        ctx.beginPath()
        ctx.moveTo(heart.x + 1, heart.y)
        ctx.lineTo(heart.x - 1.5, heart.y + 3.5)
        ctx.lineTo(heart.x + 1.5, heart.y + 3.5)
        ctx.lineTo(heart.x - 1, heart.y + 8)
        ctx.stroke()
        continue
      }
      ctx.strokeStyle = '#b86a7c'
      ctx.lineWidth = 0.4
      ctx.beginPath()
      ctx.moveTo(heart.x, heart.y + 5)
      ctx.quadraticCurveTo(heart.x + 2, heart.y + 9, heart.x, heart.y + 13)
      ctx.stroke()
      if (heart.gold) {
        ctx.fillStyle = '#f2c14e'
        ctx.beginPath()
        ctx.arc(heart.x, heart.y, 8, 0, 7)
        ctx.fill()
      }
      art('heart', heart.x, heart.y, 12)
    }
    for (const arrow of w.arrows) shaft(ctx, arrow.x, arrow.y, Math.atan2(arrow.vx, -arrow.vy))
    ctx.setLineDash([1.5, 3])
    ctx.strokeStyle = '#8b3a4e80'
    ctx.lineWidth = 0.7
    ctx.beginPath()
    ctx.moveTo(BOW.x + Math.sin(w.aim) * 14, BOW.y - Math.cos(w.aim) * 14)
    ctx.lineTo(BOW.x + Math.sin(w.aim) * 55, BOW.y - Math.cos(w.aim) * 55)
    ctx.stroke()
    ctx.setLineDash([])
    if (w.reload <= 0.1) shaft(ctx, BOW.x + Math.sin(w.aim) * 3, BOW.y - Math.cos(w.aim) * 3, w.aim)
    if (blink(w)) return
    ctx.save()
    ctx.translate(BOW.x, BOW.y)
    ctx.rotate(w.aim)
    ctx.strokeStyle = '#8b5a2b'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(-14, 4)
    ctx.quadraticCurveTo(-9, -9, 0, -7)
    ctx.quadraticCurveTo(9, -9, 14, 4)
    ctx.stroke()
    ctx.strokeStyle = '#fff'
    ctx.lineWidth = 0.6
    ctx.beginPath()
    ctx.moveTo(-14, 4)
    ctx.lineTo(0, 4 + w.reload * -10)
    ctx.lineTo(14, 4)
    ctx.stroke()
    ctx.restore()
  },
}

function shaft(ctx: CanvasRenderingContext2D, x: number, y: number, turn: number) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(turn)
  ctx.fillStyle = '#7a4a22'
  ctx.fillRect(-0.5, -7, 1, 14)
  ctx.fillStyle = '#c9203a'
  ctx.beginPath()
  ctx.moveTo(0, -11)
  ctx.lineTo(2.4, -6)
  ctx.lineTo(-2.4, -6)
  ctx.fill()
  ctx.fillStyle = '#fff'
  ctx.fillRect(-1.6, 4.5, 3.2, 3)
  ctx.restore()
}

/* ---------- bee with a tail of flowers ---------- */

type Spot = { x: number; y: number }
type BeeWorld = World & { level: Level; safe: number; x: number; y: number; turn: number; path: Spot[]; tail: string[]; flower: Spot & { kind: 'tulip' | 'daisy' | 'rose' | 'iris'; age: number }; wasps: (Spot & { vx: number; vy: number })[] }

const STEP = 5.4
const placeFlower = (rnd: () => number): BeeWorld['flower'] => ({
  x: between(rnd, 12, 88), y: between(rnd, 14, 112), kind: (['tulip', 'daisy', 'rose', 'iris'] as const)[Math.floor(rnd() * 4)], age: 0,
})

/** Where the i-th flower of the tail is: a fixed way behind the bee along its path. */
export function tailSpots(path: readonly Spot[], count: number): Spot[] {
  const out: Spot[] = []
  let need = STEP * 1.3
  for (let i = path.length - 1; i > 0 && out.length < count; i--) {
    const a = path[i]
    const b = path[i - 1]
    const long = Math.hypot(a.x - b.x, a.y - b.y)
    // A jump through the edge of the board takes no length.
    if (long > 40) continue
    let used = 0
    while (long - used >= need && out.length < count) {
      used += need
      out.push({ x: a.x + ((b.x - a.x) * used) / long, y: a.y + ((b.y - a.y) * used) / long })
      need = STEP
    }
    need -= long - used
  }
  return out
}

export const bee: Arcade<BeeWorld> = {
  art: ['tulip', 'daisy', 'rose', 'iris'],
  goals: { easy: [7, 14, 23], normal: [10, 19, 30], hard: [13, 24, 38] },
  create: (level, rnd) => ({
    score: 0, lives: 3, left: null, time: 0, level, safe: 1.5, x: 50, y: 62, turn: 0, path: [{ x: 50, y: 62 }], tail: [], flower: placeFlower(rnd),
    wasps: Array.from({ length: byLevel(level, 1, 2, 3) }, (_, i) => ({ x: 15 + i * 35, y: 12, vx: 13 + i * 3, vy: 11 })),
  }),
  step(w, dt, input, fx, rnd) {
    w.safe = Math.max(0, w.safe - dt)
    w.flower.age += dt
    const want = Math.atan2(input.y - w.y, input.x - w.x)
    if (!near(input, w, 3)) {
      // The shorter way round, however many circles the bee has made.
      const off = Math.atan2(Math.sin(want - w.turn), Math.cos(want - w.turn))
      w.turn += clamp(off, -5.2 * dt, 5.2 * dt)
    }
    const pace = byLevel(w.level, 27, 32, 37) + w.score * 0.45
    w.x = (w.x + Math.cos(w.turn) * pace * dt + W) % W
    w.y = (w.y + Math.sin(w.turn) * pace * dt + H) % H
    w.path.push({ x: w.x, y: w.y })
    if (w.path.length > 900) w.path.splice(0, 200)

    if (near(w.flower, w, 8)) {
      // A flower picked quickly is worth two.
      const points = w.flower.age < 2 ? 2 : 1
      w.score += points
      w.tail.push(w.flower.kind)
      fx.burst(w.flower.x, w.flower.y, '#f7cf57')
      fx.text(w.flower.x, w.flower.y - 6, `+${points}`)
      w.flower = placeFlower(rnd)
    }
    for (const wasp of w.wasps) {
      wasp.x += wasp.vx * dt
      wasp.y += wasp.vy * dt
      if (wasp.x < 5 || wasp.x > 95) wasp.vx = Math.abs(wasp.vx) * (wasp.x < 5 ? 1 : -1)
      if (wasp.y < 5 || wasp.y > 120) wasp.vy = Math.abs(wasp.vy) * (wasp.y < 5 ? 1 : -1)
      if (near(wasp, w, 7)) hurt(w, w.x, w.y, fx)
    }
    if (w.safe <= 0) {
      const bite = tailSpots(w.path, w.tail.length).findIndex((spot, i) => i > 3 && near(spot, w, 3.6))
      if (bite > 0) {
        hurt(w, w.x, w.y, fx)
        w.tail.length = bite
      }
    }
  },
  draw({ ctx, art }, w) {
    ctx.fillStyle = '#a9d68b'
    ctx.fillRect(0, 0, W, H)
    ctx.fillStyle = '#9ccb7d'
    for (let y = 0; y < 7; y++) for (let x = 0; x < 6; x++) if ((x + y) % 2) ctx.fillRect(x * 17, y * 18, 17, 18)
    const pop = Math.min(1, w.flower.age * 5)
    ctx.fillStyle = w.flower.age < 2 ? '#ffffffd0' : '#ffffff60'
    ctx.beginPath()
    ctx.arc(w.flower.x, w.flower.y, 8 * pop, 0, 7)
    ctx.fill()
    art(w.flower.kind, w.flower.x, w.flower.y, 13 * pop)
    tailSpots(w.path, w.tail.length).forEach((spot, i) => art(w.tail[w.tail.length - 1 - i] as 'tulip', spot.x, spot.y, 7.5))
    for (const wasp of w.wasps) insect(ctx, wasp.x, wasp.y, Math.atan2(wasp.vy, wasp.vx), w.time, '#e5484d', 0.9)
    if (!blink(w)) insect(ctx, w.x, w.y, w.turn, w.time, '#f7c325', 1.15)
  },
}

function insect(ctx: CanvasRenderingContext2D, x: number, y: number, turn: number, time: number, color: string, size: number) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(turn)
  ctx.scale(size, size)
  ctx.fillStyle = '#ffffffc8'
  const flap = 2.6 + Math.abs(Math.sin(time * 34)) * 1.8
  ctx.beginPath()
  ctx.ellipse(-0.5, -4, 2.4, flap, -0.3, 0, 7)
  ctx.ellipse(-0.5, 4, 2.4, flap, 0.3, 0, 7)
  ctx.fill()
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.ellipse(0, 0, 5.4, 3.6, 0, 0, 7)
  ctx.fill()
  ctx.fillStyle = '#2c2320'
  ctx.fillRect(-2.6, -3.1, 1.4, 6.2)
  ctx.fillRect(0, -3.5, 1.4, 7)
  ctx.beginPath()
  ctx.arc(4.6, 0, 2.4, 0, 7)
  ctx.fill()
  ctx.fillStyle = '#fff'
  ctx.beginPath()
  ctx.arc(5.4, -1.1, 0.7, 0, 7)
  ctx.arc(5.4, 1.1, 0.7, 0, 7)
  ctx.fill()
  ctx.restore()
}

/* ---------- school break: brick breaker on the blackboard ---------- */

type Brick = { x: number; y: number; sign: string; color: string; bonus: 'wide' | 'balls' | null }
type Ball = { x: number; y: number; vx: number; vy: number }
type BreakWorld = World & { level: Level; safe: number; x: number; wide: number; bricks: Brick[]; balls: Ball[]; drops: { x: number; y: number; kind: 'wide' | 'balls' }[]; combo: number }

const PADDLE_Y = 114
const CHALK = ['#ff9aa8', '#ffd98a', '#9ee6b0', '#93cdf6', '#d8b4f5']
const SIGNS = 'АБВ123+−=ЯЩ√πЇ5789×'

const wall = (rnd: () => number): Brick[] =>
  Array.from({ length: 30 }, (_, i) => ({
    x: 4 + (i % 6) * 15.4, y: 12 + Math.floor(i / 6) * 8, sign: SIGNS[Math.floor(rnd() * SIGNS.length)], color: CHALK[Math.floor(i / 6)],
    bonus: rnd() < 0.2 ? (rnd() < 0.5 ? 'wide' : 'balls') : null,
  }))
const serve = (level: Level, x: number): Ball => ({ x, y: PADDLE_Y - 5, vx: 18, vy: -byLevel(level, 62, 72, 84) })

export const breakout: Arcade<BreakWorld> = {
  art: ['pencil', 'book'],
  goals: { easy: [18, 45, 80], normal: [28, 65, 110], hard: [38, 85, 145] },
  create: (level, rnd) => ({ score: 0, lives: 3, left: null, time: 0, level, safe: 0, x: 50, wide: 0, bricks: wall(rnd), balls: [serve(level, 50)], drops: [], combo: 0 }),
  step(w, dt, input, fx, rnd) {
    w.safe = Math.max(0, w.safe - dt)
    w.wide = Math.max(0, w.wide - dt)
    const half = w.wide > 0 ? 17 : 11
    w.x += (clamp(input.x, half, W - half) - w.x) * Math.min(1, dt * 20)
    // Small steps: a quick ball must not jump over a brick.
    for (let part = 0; part < 3; part++) for (const ball of w.balls) fly(w, ball, dt / 3, half, fx)
    sweep(w.balls, (ball) => ball.y < H + 4)
    if (!w.balls.length) {
      w.lives = (w.lives ?? 1) - 1
      w.combo = 0
      fx.shake()
      if (w.lives > 0) w.balls.push(serve(w.level, w.x))
    }
    sweep(w.drops, (drop) => {
      drop.y += 34 * dt
      if (Math.abs(drop.y - PADDLE_Y) < 5 && Math.abs(drop.x - w.x) < half + 4) {
        if (drop.kind === 'wide') w.wide = 9
        else for (const side of [-1, 1]) w.balls.push({ ...serve(w.level, w.x), vx: side * 38 })
        fx.burst(drop.x, PADDLE_Y, '#ffd98a', 18)
        return false
      }
      return drop.y < H + 6
    })
    if (!w.bricks.length) {
      w.bricks = wall(rnd)
      fx.text(50, 50, '+10')
      w.score += 10
    }
  },
  draw({ ctx, art }, w) {
    ctx.fillStyle = '#23493b'
    ctx.fillRect(0, 0, W, H)
    ctx.strokeStyle = '#ffffff12'
    ctx.lineWidth = 6
    for (let i = 0; i < 5; i++) {
      ctx.beginPath()
      ctx.moveTo(-5, 70 + i * 13)
      ctx.quadraticCurveTo(50, 60 + i * 13, 105, 74 + i * 13)
      ctx.stroke()
    }
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = '700 5px sans-serif'
    for (const brick of w.bricks) {
      ctx.fillStyle = brick.color
      ctx.beginPath()
      ctx.roundRect(brick.x, brick.y, 14.4, 7, 1.4)
      ctx.fill()
      ctx.fillStyle = '#23493b'
      if (brick.bonus) art(brick.bonus === 'wide' ? 'pencil' : 'book', brick.x + 7.2, brick.y + 3.5, 6.5)
      else ctx.fillText(brick.sign, brick.x + 7.2, brick.y + 3.9)
    }
    for (const drop of w.drops) art(drop.kind === 'wide' ? 'pencil' : 'book', drop.x, drop.y, 9)
    const half = w.wide > 0 ? 17 : 11
    ctx.fillStyle = '#e9b64c'
    ctx.beginPath()
    ctx.roundRect(w.x - half, PADDLE_Y - 2, half * 2, 4.4, 1)
    ctx.fill()
    ctx.fillStyle = '#7a4f12'
    for (let x = -half + 2; x < half - 1; x += 3) ctx.fillRect(w.x + x, PADDLE_Y - 2, 0.5, x % 2 ? 1.6 : 2.4)
    ctx.fillStyle = '#fff'
    for (const ball of w.balls) {
      ctx.beginPath()
      ctx.arc(ball.x, ball.y, 2.2, 0, 7)
      ctx.fill()
    }
  },
}

function fly(w: BreakWorld, ball: Ball, dt: number, half: number, fx: Parameters<Arcade['step']>[3]) {
  ball.x += ball.vx * dt
  ball.y += ball.vy * dt
  if (ball.x < 2.2 || ball.x > W - 2.2) {
    ball.vx = Math.abs(ball.vx) * (ball.x < 50 ? 1 : -1)
    ball.x = clamp(ball.x, 2.2, W - 2.2)
  }
  if (ball.y < 2.2) ball.vy = Math.abs(ball.vy)
  if (ball.vy > 0 && ball.y > PADDLE_Y - 4.2 && ball.y < PADDLE_Y + 2 && Math.abs(ball.x - w.x) < half + 2) {
    // The edge of the ruler sends the ball sideways.
    const speed = Math.min(byLevel(w.level, 95, 110, 125), Math.hypot(ball.vx, ball.vy) * 1.02)
    const turn = clamp((ball.x - w.x) / half, -1, 1) * 1.05
    ball.vx = Math.sin(turn) * speed
    ball.vy = -Math.cos(turn) * speed
    w.combo = 0
  }
  const hit = w.bricks.findIndex((b) => ball.x > b.x - 2 && ball.x < b.x + 16.4 && ball.y > b.y - 2 && ball.y < b.y + 9)
  if (hit < 0) return
  const [brick] = w.bricks.splice(hit, 1)
  const side = Math.min(Math.abs(ball.x - (brick.x - 2)), Math.abs(ball.x - (brick.x + 16.4)))
  const flat = Math.min(Math.abs(ball.y - (brick.y - 2)), Math.abs(ball.y - (brick.y + 9)))
  if (side < flat) ball.vx = Math.abs(ball.vx) * (ball.x < brick.x + 7.2 ? -1 : 1)
  else ball.vy = Math.abs(ball.vy) * (ball.y < brick.y + 3.5 ? -1 : 1)
  // Bricks in a row without touching the ruler count more and more.
  w.combo += 1
  const points = Math.min(5, w.combo)
  w.score += points
  fx.burst(brick.x + 7.2, brick.y + 3.5, brick.color, 8)
  fx.text(brick.x + 7.2, brick.y, `+${points}`)
  if (brick.bonus) w.drops.push({ x: brick.x + 7.2, y: brick.y, kind: brick.bonus })
}
