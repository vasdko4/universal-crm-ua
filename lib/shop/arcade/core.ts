import type { ArtName } from '@/lib/shop/festive-art'

/**
 * Arcade games as plain data and functions, without React or the DOM: the board
 * component runs them, tests can play them. Units: 100 wide, 125 high, seconds.
 */

export const W = 100
export const H = 125

export type Level = 'easy' | 'normal' | 'hard'

export type Input = {
  /** Pointer, or the cursor moved by the arrow keys. */
  x: number
  y: number
  down: boolean
  /** True in the one frame in which the press began. */
  tap: boolean
}

export type Fx = {
  burst: (x: number, y: number, color: string, count?: number) => void
  text: (x: number, y: number, words: string) => void
  shake: (power?: number) => void
}

export type World = {
  score: number
  /** Null = the game has no lives. */
  lives: number | null
  /** Seconds left; null = no clock. */
  left: number | null
  /** Seconds since the start. */
  time: number
}

export type Pen = {
  ctx: CanvasRenderingContext2D
  art: (name: ArtName, x: number, y: number, size: number, turn?: number) => void
}

export type Arcade<T extends World = World> = {
  art: ArtName[]
  /** Points for one, two and three stars. */
  goals: Record<Level, [number, number, number]>
  create: (level: Level, rnd: () => number) => T
  step: (world: T, dt: number, input: Input, fx: Fx, rnd: () => number) => void
  draw: (pen: Pen, world: T) => void
}

export const byLevel = <T,>(level: Level, easy: T, normal: T, hard: T): T => ({ easy, normal, hard })[level]

export const between = (rnd: () => number, from: number, to: number) => from + rnd() * (to - from)
export const clamp = (value: number, from: number, to: number) => Math.min(to, Math.max(from, value))
export const near = (a: { x: number; y: number }, b: { x: number; y: number }, distance: number) =>
  Math.hypot(a.x - b.x, a.y - b.y) < distance

export function starsOf(score: number, goals: readonly number[]): number {
  return goals.filter((goal) => score >= goal).length
}

export function isOver(world: World, goals: readonly number[]): boolean {
  return (world.lives !== null && world.lives <= 0) || (world.left !== null && world.left <= 0) || starsOf(world.score, goals) === 3
}

/** Keeps what `keep` returns true for, in place. */
export function sweep<T>(items: T[], keep: (item: T) => boolean) {
  let to = 0
  for (const item of items) if (keep(item)) items[to++] = item
  items.length = to
}

/** A hit costs a life once, then the player blinks and cannot be hit for a while. */
export function hurt(world: World & { safe: number }, x: number, y: number, fx: Fx) {
  if (world.safe > 0 || world.lives === null) return
  world.lives -= 1
  world.safe = 1.4
  fx.shake()
  fx.burst(x, y, '#ffffff', 14)
}

export const blink = (world: { safe: number; time: number }) => world.safe > 0 && Math.floor(world.time * 12) % 2 === 0
