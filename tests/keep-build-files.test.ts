import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { keepBuildFiles } from '@/scripts/keep-build-files.mjs'

const DAY = 86_400_000

describe('files of earlier versions', () => {
  let dir: string
  const store = () => join(dir, 'store')
  /** A fresh image: only the files of its own build. */
  const image = (name: string, files: Record<string, string>) => {
    const root = join(dir, name)
    for (const [path, text] of Object.entries(files)) {
      mkdirSync(join(root, path, '..'), { recursive: true })
      writeFileSync(join(root, path), text)
    }
    return root
  }
  beforeEach(() => void (dir = mkdtempSync(join(tmpdir(), 'build-files-'))))
  afterEach(() => rmSync(dir, { recursive: true, force: true }))

  it('serves the styles of the version before the update', () => {
    expect(keepBuildFiles(image('v1', { 'css/old.css': 'old', 'chunks/same.js': '1' }), store())).toBe(0)
    const v2 = image('v2', { 'css/new.css': 'new', 'chunks/same.js': '1' })
    expect(keepBuildFiles(v2, store())).toBe(1)
    expect(readdirSync(join(v2, 'css')).sort((a, b) => a.localeCompare(b))).toEqual(['new.css', 'old.css'])
    expect(readFileSync(join(v2, 'css/old.css'), 'utf8')).toBe('old')
  })

  it('forgets them in two weeks, even when the container only restarts', () => {
    const start = Date.now()
    keepBuildFiles(image('v1', { 'css/old.css': 'old' }), store(), { now: start })
    const v2 = image('v2', { 'css/new.css': 'new' })
    keepBuildFiles(v2, store(), { now: start + DAY })
    keepBuildFiles(v2, store(), { now: start + 10 * DAY })
    keepBuildFiles(v2, store(), { now: start + 15 * DAY })
    expect(readdirSync(join(store(), 'css'))).toEqual(['new.css'])
  })
})
