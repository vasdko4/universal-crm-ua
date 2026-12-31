import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import * as secrets from '@/lib/secrets'

const root = resolve(import.meta.dirname, '..')
const source = (path: string) => readFileSync(resolve(root, path), 'utf8')

describe('scripts agree with the app', () => {
  it('encrypt-secrets.mjs covers every secret key the app encrypts', () => {
    const script = source('scripts/encrypt-secrets.mjs')
    const code = script.slice(script.indexOf('async function main'))
    const lists = Object.entries(secrets).filter(([name]) => name.endsWith('_SECRET_KEYS'))
    expect(lists.length).toBeGreaterThan(5)
    for (const [, keys] of lists) for (const key of keys as readonly string[]) expect(code).toContain(`'${key}'`)
  })

  it('vps-install.sh only runs scripts that exist', () => {
    const lines = source('scripts/vps-install.sh').split('\n').filter((l) => !l.trim().startsWith('#'))
    for (const [path] of lines.join('\n').matchAll(/scripts\/[\w-]+\.(?:sh|mjs|py)/g)) {
      expect(existsSync(resolve(root, path)), path).toBe(true)
    }
  })
})
