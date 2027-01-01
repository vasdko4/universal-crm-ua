import { expect, it } from 'vitest'
import { parseCharFilters, serializeCharFilters } from '@/lib/shop/catalog-search'

it('keeps every ticked value when the filter is longer than a search query', () => {
  const filters = Array.from({ length: 10 }, (_, i) => ({
    name: 'Матеріал',
    value: `Високоякісний нержавіючий сплав із покриттям №${i}`,
  }))
  const raw = serializeCharFilters(filters)
  expect(raw.length).toBeGreaterThan(400)
  expect(parseCharFilters(raw)).toEqual(filters)
})
