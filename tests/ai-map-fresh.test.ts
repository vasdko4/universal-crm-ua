import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = resolve(import.meta.dirname, '..')
const code = /^(app|components|lib|migrations)\/.+\.(tsx?|sql)$/

describe.skipIf(!existsSync(resolve(root, '.git')))('project map', () => {
  it('lists exactly the source files of the project (run pnpm map)', () => {
    const real = execFileSync('git', ['ls-files'], { cwd: root, encoding: 'utf8' })
      .split('\n')
      .filter((f) => code.test(f) && existsSync(resolve(root, f)))
    const mapped = readFileSync(resolve(root, 'docs/ai-map/files.jsonl'), 'utf8')
      .split('\n')
      .filter(Boolean)
      .map((line) => (JSON.parse(line) as { path: string }).path)
      .filter((f) => code.test(f))
    expect(mapped.toSorted()).toEqual(real.toSorted())
  })
})
