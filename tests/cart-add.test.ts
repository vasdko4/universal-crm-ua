import { beforeEach, expect, it, vi } from 'vitest'

vi.mock('@/app/actions/cart', () => ({ getFreshCartLines: vi.fn() }))
vi.mock('@/components/shop/google-ads', () => ({ trackAddToCart: vi.fn() }))

const { addCartLine } = await import('@/lib/shop/cart-context')

const store = new Map<string, string>()
vi.stubGlobal('localStorage', {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
})
const cart = () => JSON.parse(store.get('universalcrm-cart-v1') ?? '[]') as { id: number; quantity: number; price: number }[]
const item = (id: number, maxQuantity = 5, price = 100) => ({ id, name: `P${id}`, price, image: null, maxQuantity })

beforeEach(() => store.clear())

it('keeps every product of a bundle added in one click', () => {
  for (const id of [1, 2, 3]) addCartLine(item(id), 1)
  expect(cart().map((i) => i.id)).toEqual([1, 2, 3])
})

it('caps a repeated add by the current stock, not by the one saved earlier', () => {
  addCartLine(item(1, 5), 4)
  expect(addCartLine(item(1, 2, 90), 1)).toBe(-2)
  expect(cart()).toMatchObject([{ id: 1, quantity: 2, price: 90 }])
  expect(addCartLine(item(1, 10), 3)).toBe(3)
})
