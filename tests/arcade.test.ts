import { describe, expect, it } from 'vitest'
import { bee, breakout, cupid, tailSpots } from '@/lib/shop/arcade/bright-games'
import { isOver, starsOf, type Arcade, type Fx, type Input, type Level } from '@/lib/shop/arcade/core'
import { baubles, COLS, fireworks, freshKinds, hasMove, matches, ROWS, sled, sleigh } from '@/lib/shop/arcade/winter-games'

type Player<G> = (world: G extends Arcade<infer T> ? T : never, input: Input) => void

function seeded(seed: number) {
  let n = seed
  return () => {
    n = (n * 1664525 + 1013904223) % 4294967296
    return n / 4294967296
  }
}
const quiet: Fx = { burst: () => {}, text: () => {}, shake: () => {} }

/** One whole round at 60 frames a second, with a limit of five minutes. */
function round<G>(game: G, level: Level, seed: number, play: Player<G>) {
  const arcade = game as Arcade
  const rnd = seeded(seed)
  const world = arcade.create(level, rnd)
  const input: Input = { x: 50, y: 60, down: false, tap: false }
  while (!isOver(world, arcade.goals[level]) && world.time < 300) {
    world.time += 1 / 60
    if (world.left !== null) world.left -= 1 / 60
    const held = input.down
    input.down = false
    play(world as never, input)
    input.tap = input.down && !held
    arcade.step(world, 1 / 60, input, quiet, rnd)
  }
  return { stars: starsOf(world.score, arcade.goals[level]), score: world.score, time: world.time }
}

const nothing = () => {}

const flight: Player<typeof sleigh> = (w, input) => {
  const gate = w.gates.find((g) => g.x > 14)
  const aim = gate ? (gate.top + gate.bottom) / 2 + 7 : 60
  input.down = w.y > aim && w.vy > -10
}
const threes: Player<typeof baubles> = (w, input) => {
  if (Math.floor(w.time * 60) % 20) return
  const move = hasMove(w.grid.map((g) => g.kind))
  if (!move) return
  const cell = w.picked === move[0] ? move[1] : move[0]
  input.x = 2 + ((cell % COLS) + 0.5) * 16
  input.y = 9 + (Math.floor(cell / COLS) + 0.5) * 16
  input.down = true
}
const salute: Player<typeof fireworks> = (w, input) => {
  const target = w.rockets.find((r) => !r.bomb && r.y < 90 && !w.rockets.some((b) => b.bomb && Math.hypot(b.x - r.x, b.y - r.y) < 14))
  if (!target) return
  Object.assign(input, { x: target.x, y: target.y, down: true })
  w.blade.length = 0
}
const slope: Player<typeof sled> = (w, input) => {
  const next = w.things.filter((t) => t.y > 26 && t.y < 62)
  const cost = (x: number) =>
    next.reduce((sum, t) => sum + (Math.abs(t.x - x) < 12 ? (t.kind === 'gift' || t.kind === 'star' ? -4 : 20) : 0), Math.abs(x - w.x) / 30)
  input.x = [10, 20, 30, 40, 50, 60, 70, 80, 90].sort((a, b) => cost(a) - cost(b))[0]
}
const archer: Player<typeof cupid> = (w, input) => {
  const target = w.hearts.filter((h) => !h.cloud && h.y < 92).sort((a, b) => b.y - a.y)[0]
  if (!target) return
  Object.assign(input, { x: target.x, y: target.y - 6, down: true })
}
const pollen: Player<typeof bee> = (w, input) => {
  const wasp = w.wasps.find((s) => Math.hypot(s.x - w.x, s.y - w.y) < 16)
  Object.assign(input, wasp ? { x: w.x * 2 - wasp.x, y: w.y * 2 - wasp.y } : { x: w.flower.x, y: w.flower.y })
}
const ruler: Player<typeof breakout> = (w, input) => {
  const ball = [...w.balls].sort((a, b) => b.y - a.y)[0]
  if (ball) input.x = ball.x + Math.sin(w.time * 3) * 7
}

const GAMES = [
  ['sleigh', sleigh, flight], ['baubles', baubles, threes], ['fireworks', fireworks, salute], ['sled', sled, slope],
  ['cupid', cupid, archer], ['bee', bee, pollen], ['breakout', breakout, ruler],
] as [string, Arcade, Player<Arcade>][]

describe('arcade games', () => {
  it.each(GAMES)('%s: a good player gets stars, an idle one does not get three', (_name, game, play) => {
    for (const level of ['easy', 'normal', 'hard'] as const) {
      const good = [1, 2, 3, 4, 5].map((seed) => round(game, level, seed, play))
      const idle = [1, 2, 3].map((seed) => round(game, level, seed, nothing))
      expect(good.filter((g) => g.stars > 0).length, level).toBeGreaterThanOrEqual(level === 'hard' ? 3 : 4)
      expect(Math.max(...idle.map((g) => g.stars)), level).toBeLessThan(3)
    }
  })
})

describe('three in a row', () => {
  it('starts without ready rows and with a move', () => {
    for (let seed = 1; seed < 40; seed++) {
      const kinds = freshKinds(seeded(seed))
      expect(matches(kinds).size).toBe(0)
      expect(hasMove(kinds)).not.toBeNull()
    }
  })

  it('finds rows and columns, but not across the edge of the board', () => {
    const kinds = Array.from({ length: ROWS * COLS }, (_, i) => 10 + i)
    kinds[4] = kinds[5] = kinds[6] = 1
    expect(matches(kinds).size).toBe(0)
    kinds[3] = 1
    expect([...matches(kinds)]).toEqual([3, 4, 5])
    kinds[9] = kinds[15] = 1
    expect(matches(kinds).size).toBe(5)
  })
})

it('keeps the flowers one behind another along the way of the bee', () => {
  const path = Array.from({ length: 40 }, (_, i) => ({ x: 90 + i > 100 ? i - 10 : 90 + i, y: 50 }))
  const spots = tailSpots(path, 4)
  expect(spots).toHaveLength(4)
  for (let i = 1; i < spots.length; i++) expect(Math.abs(spots[i - 1].x - spots[i].x)).toBeCloseTo(5.4)
})
