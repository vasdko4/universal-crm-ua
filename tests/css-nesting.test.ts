import { readdirSync, readFileSync } from 'node:fs'
import postcss from 'postcss'
import nesting from 'postcss-nesting'
import { describe, expect, it } from 'vitest'
import config from '../postcss.config.mjs'

describe('styles for old phones', () => {
  it('no nested rule is left for a browser to unfold', async () => {
    expect(Object.keys(config.plugins)).toContain('postcss-nesting')
    const dir = 'app/(shop)/'
    for (const file of readdirSync(dir).filter((f) => f.endsWith('.css'))) {
      const { root } = await postcss([nesting()]).process(readFileSync(dir + file, 'utf8'), { from: dir + file })
      root.walkRules((rule) => {
        expect(rule.parent?.type, `${file}: ${rule.selector}`).not.toBe('rule')
        expect(rule.selector, file).not.toContain('&')
      })
    }
  })
})
