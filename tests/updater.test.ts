import { execFileSync } from 'node:child_process'
import { chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'

const root = resolve(import.meta.dirname, '..')
const dirs: string[] = []
afterEach(() => dirs.splice(0).forEach((d) => rmSync(d, { recursive: true, force: true })))

/** Runs run_update() with a fake `docker` and returns the commands it received. */
function update(fail: { pull?: boolean; firstUp?: boolean }): string[] {
  const dir = mkdtempSync(join(tmpdir(), 'updater-'))
  dirs.push(dir)
  const log = join(dir, 'log')
  writeFileSync(
    join(dir, 'docker'),
    `#!/bin/sh
echo "$*" >> "${log}"
case "$*" in
  *"config --images"*) echo ghcr.io/shop:latest ;;
  *"images -q"*) echo sha-old ;;
  *" pull "*) exit ${fail.pull ? 1 : 0} ;;
  *" up "*) if [ ${fail.firstUp ? 1 : 0} = 1 ] && [ ! -f "${dir}/up" ]; then touch "${dir}/up"; exit 1; fi ;;
esac
`,
  )
  chmodSync(join(dir, 'docker'), 0o755)
  execFileSync('python3', ['-B', '-c', 'import updater; updater.run_update()'], {
    env: { ...process.env, PATH: `${dir}:${process.env.PATH}`, PYTHONPATH: join(root, 'scripts') },
  })
  return readFileSync(log, 'utf8').trim().split('\n')
}
const count = (calls: string[], part: string) => calls.filter((c) => c.includes(part)).length

describe('self-update sidecar', () => {
  it('waits for the new version and keeps it when it is healthy', () => {
    const calls = update({})
    expect(count(calls, 'up -d --wait')).toBe(1)
    expect(count(calls, 'tag ')).toBe(0)
  })

  it('goes back to the previous image when the new one does not start', () => {
    const calls = update({ firstUp: true })
    expect(calls).toContain('tag sha-old ghcr.io/shop:latest')
    expect(count(calls, 'up -d --wait')).toBe(2)
  })

  it('leaves the running version alone when the download fails', () => {
    expect(count(update({ pull: true }), ' up ')).toBe(0)
  })

  it('is the same file in install.sh', () => {
    const install = readFileSync(join(root, 'install.sh'), 'utf8')
    expect(install).toContain(readFileSync(join(root, 'scripts/updater.py'), 'utf8'))
  })
})
