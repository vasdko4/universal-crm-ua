import { expect, it } from 'vitest'
import { BROWSER_KEYS, moveOldKeys } from '@/lib/shop/browser-keys'

function storage(start: Record<string, string>) {
  const data = new Map(Object.entries(start))
  return {
    data,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
  }
}

it('keeps a cart saved under the old name', () => {
  const box = storage({ 'techno-cart-v1': '[1]', 'techno-favorites-v1': '[7]', other: 'x' })
  moveOldKeys(box)
  expect(Object.fromEntries(box.data)).toEqual({ [BROWSER_KEYS.cart]: '[1]', [BROWSER_KEYS.favorites]: '[7]', other: 'x' })
})

it('never replaces a newer cart by the old one', () => {
  const box = storage({ 'techno-cart-v1': '[1]', [BROWSER_KEYS.cart]: '[2]' })
  moveOldKeys(box)
  expect(Object.fromEntries(box.data)).toEqual({ [BROWSER_KEYS.cart]: '[2]' })
})
