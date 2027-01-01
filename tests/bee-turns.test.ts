import { expect, it } from 'vitest'
import { bee } from '@/lib/shop/arcade/bright-games'

it('the bee keeps following the finger after several circles one way', () => {
  const fx = { burst() {}, text() {}, shake() {} }
  for (const way of [1, -1]) {
    const world = bee.create('easy', () => 0.5)
    world.wasps = []
    for (let i = 0; i < 60 * 14; i++) {
      // The finger leads the bee round, a little ahead of it all the time.
      const ahead = world.turn + way * 0.05
      const before = world.turn
      bee.step(world, 1 / 60, { x: world.x + Math.cos(ahead) * 20, y: world.y + Math.sin(ahead) * 20, down: false, tap: false }, fx, () => 0.5)
      expect((world.turn - before) * way, `frame ${i}`).toBeGreaterThan(0)
    }
    expect(Math.abs(world.turn)).toBeGreaterThan(Math.PI * 4)
  }
})
