import { readFileSync } from 'node:fs'
import { expect, it, vi } from 'vitest'

const { fetchMock } = vi.hoisted(() => ({ fetchMock: vi.fn() }))
vi.mock('@/lib/http', async (original) => ({ ...(await original<object>()), fetchWithTimeout: fetchMock }))

import { trackDocuments } from '@/lib/delivery/nova-poshta'
import { cleanTtn, digitsPhone, kyivDate } from '@/lib/delivery/ttn'

it('a changed address is not a return', async () => {
  const row = (Number: string, StatusCode: string) => ({ Number, StatusCode, Status: 's' })
  fetchMock.mockResolvedValue(
    new Response(JSON.stringify({ success: true, data: [row('1', '104'), row('2', '103')], errors: [] })),
  )
  const res = await trackDocuments('key', ['1', '2'])
  expect(res.map((r) => r.returned)).toEqual([false, true])
})

it('waybill helpers', () => {
  expect(cleanTtn(' 20 4500 1234 5678 ')).toBe('20450012345678')
  expect(cleanTtn('Таксі 12 34')).toBe('Таксі 12 34')
  expect(digitsPhone('80671234567')).toBe('380671234567')
  // 23:30 UTC is already the next day in Kyiv.
  expect(kyivDate(new Date('2026-01-31T23:30:00Z'))).toBe('01.02.2026')
})

it('a cash order gets a cash receipt', () => {
  expect(readFileSync('lib/checkbox.ts', 'utf8')).toContain("order.payment_method === 'cash' ? 'CASH'")
})
