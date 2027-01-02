import { expect, it } from 'vitest'
import { buildFilePath } from '@/lib/build-file-path'

it('spells the address of a build file as Next does', () => {
  const right = '/_next/static/chunks/app/(shop)/product/%5Bslug%5D/page-1.js'
  for (const other of [right, right.replace('(shop)', '%28shop%29'), right.toLowerCase(), right.replace('%5Bslug%5D', '[slug]')]) expect(buildFilePath(other)).toBe(right)
  expect(buildFilePath('/product/%28a%29')).toBe('/product/%28a%29')
})
