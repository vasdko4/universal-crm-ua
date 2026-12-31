import { describe, expect, it, vi } from 'vitest'

const { after } = vi.hoisted(() => ({ after: vi.fn() }))
vi.mock('next/server', () => ({ after }))
import { keepAlive } from '@/lib/keep-alive'

describe('keepAlive', () => {
  it('hands the running work to after() so the host waits for it', async () => {
    let finish = () => {}
    const work = keepAlive(new Promise<void>((r) => (finish = r)))
    const held = after.mock.calls[0][0]() as Promise<void>
    let done = false
    void held.then(() => (done = true))
    await Promise.resolve()
    expect(done).toBe(false)
    finish()
    await held
    await work
  })

  it('works outside a request and still rejects for the caller', async () => {
    after.mockImplementationOnce(() => {
      throw new Error('outside a request scope')
    })
    await expect(keepAlive(Promise.reject(new Error('boom')))).rejects.toThrow('boom')
  })
})
