import { describe, expect, it, vi } from 'vitest'
import { runImportLoop } from '@/lib/import-loop'
import { textStart } from '@/lib/shop/sanitize'

const answer = (processed: number, done = false) => ({ success: true as const, done, processed, total: 3 })
const run = (step: () => Promise<Parameters<typeof runImportLoop>[0] extends () => Promise<infer R> ? R : never>, stopped = () => false) => {
  const onProgress = vi.fn()
  const pause = vi.fn(async () => {})
  return runImportLoop(step, { onProgress, stopped, pause }).then((end) => ({ end, onProgress, pause }))
}

describe('runImportLoop', () => {
  it('goes on after a lost connection', async () => {
    const step = vi.fn().mockResolvedValueOnce(answer(1)).mockRejectedValueOnce(new Error('network')).mockResolvedValueOnce(answer(3, true))
    const { end, onProgress, pause } = await run(step)
    expect(end).toEqual({ result: 'done' })
    expect(pause).toHaveBeenCalledTimes(1)
    expect(onProgress).toHaveBeenLastCalledWith({ processed: 3, total: 3 })
  })

  it('gives up on a server that stays silent', async () => {
    const step = vi.fn().mockRejectedValue(new Error('network'))
    expect((await run(step)).end).toEqual({ result: 'failed' })
    expect(step).toHaveBeenCalledTimes(5)
  })

  it('does not ask again after a refusal, and stops when the page is left', async () => {
    const refused = vi.fn().mockResolvedValue({ success: false, error: 'x' })
    expect((await run(refused)).end).toEqual({ result: 'failed', error: 'x' })
    expect(refused).toHaveBeenCalledTimes(1)
    expect((await run(refused, () => true)).end).toEqual({ result: 'stopped' })
  })
})

describe('textStart', () => {
  it('takes the beginning of a page without tags, cut at a word', () => {
    expect(textStart('<h2>Умови</h2><p>Загальні&nbsp;правила</p>')).toBe('Умови Загальні правила')
    const long = textStart(`<p>${'слово '.repeat(60)}</p>`)!
    expect(long.length).toBeLessThanOrEqual(160)
    expect(long).toMatch(/слово…$/)
    expect(textStart('<p> </p>')).toBeUndefined()
    expect(textStart(null)).toBeUndefined()
  })
})
