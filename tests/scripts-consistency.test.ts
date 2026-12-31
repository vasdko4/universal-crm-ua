import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { CLOUDFLARE_IP_RANGES } from '@/lib/net/cloudflare-ips'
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

  it('install.sh passes the app the same settings as docker-compose.yml', () => {
    const appSettings = (text: string) => {
      const app = text.slice(text.lastIndexOf('\n  app:\n'), text.lastIndexOf('\n  updater:\n'))
      return [...app.matchAll(/^ {6}([A-Z][A-Z0-9_]+): /gm)].map((m) => m[1]).sort()
    }
    const compose = appSettings(source('docker-compose.yml'))
    expect(compose).toContain('SMTP_PASSWORD')
    expect(compose).toContain('GA4_API_SECRET')
    expect(appSettings(source('install.sh'))).toEqual(compose)
  })

  it('a store without a domain starts', () => {
    // Compose checks required variables of every service, also of a switched-off proxy.
    for (const file of ['install.sh', 'docker-compose.yml']) expect(source(file)).not.toMatch(/\$\{DOMAIN:\?/)
  })

  it('sudo cannot drop the proxy profile, and every SSH port stays open', () => {
    for (const file of ['install.sh', 'start.sh']) {
      expect(source(file)).toContain('set_env COMPOSE_PROFILES')
      expect(source(file)).not.toMatch(/COMPOSE_PROFILES=\S+ docker_bin/)
    }
    for (const file of ['install.sh', 'start.sh', 'scripts/vps-install.sh']) {
      expect(source(file)).toContain('sshd -T')
      expect(source(file)).not.toContain('ufw allow 22/tcp')
    }
  })

  it('start.sh does not hand out an address the app does not listen on', () => {
    expect(source('docker-compose.yml')).toContain('"127.0.0.1:3000:3000"')
    expect(source('start.sh')).not.toContain('PUBLIC_IP}:3000')
  })

  it('Caddy trusts exactly the Cloudflare networks the app knows', () => {
    for (const file of ['docker-compose.yml', 'install.sh']) {
      const list = /CLOUDFLARE_IPS: >-\n((?: {8}\S.*\n)+)/.exec(source(file))?.[1] ?? ''
      expect(list.trim().split(/\s+/)).toEqual(CLOUDFLARE_IP_RANGES)
    }
  })
})
