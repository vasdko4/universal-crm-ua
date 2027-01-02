import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { courierZone } from '@/lib/delivery/courier-zone'
import { placeOfStreet } from '@/lib/delivery/np-streets'
import { zoneText } from '@/lib/delivery/zone'

const REF = 'e71a328b-4b33-11e4-ab6d-005056801329'
const town = { lat: 51.5525, lng: 33.3753 }
/** Nova Poshta as it answers for a small town: the street is there, its place is 0,0. */
let street: { lat: number; lon: number }

beforeEach(() => {
  street = { lat: 0, lon: 0 }
  vi.stubGlobal('fetch', vi.fn(async (_url: string, init: { body: string }) => {
    const { calledMethod } = JSON.parse(init.body)
    const data = calledMethod === 'getSettlements'
      ? [{ Latitude: String(town.lat), Longitude: String(town.lng) }]
      : [{ Addresses: [{ Present: 'вул. Лукаша', Location: street }] }]
    return { json: async () => ({ success: true, data }) }
  }))
})
afterEach(() => vi.unstubAllGlobals())

const courier = (kmNorth: number, km: number) =>
  ({ code: 'courier', config: { zone: zoneText({ type: 'circle', center: { lat: town.lat + kmNorth / 111.2, lng: town.lng }, from: 'x', km }) } }) as unknown as Parameters<typeof courierZone>[0]
const ask = async (kmNorth: number, km: number) =>
  (await courierZone(courier(kmNorth, km), { city: 'м. Кролевець, Кролевецький р-н, Сумська обл.', cityRef: REF, street: 'вул. Лукаша' }, 'ip')).status

describe('a street without a place in the directory', () => {
  it('takes the middle of the town', async () => {
    expect(await placeOfStreet(REF, 'вул. Лукаша')).toEqual({ point: town, exact: false })
  })
  it('takes the street itself when its place is known', async () => {
    street = { lat: 51.55, lon: 33.38 }
    expect(await placeOfStreet(REF, 'вул. Лукаша')).toEqual({ point: { lat: 51.55, lng: 33.38 }, exact: true })
  })
  it('answers for a town well inside or well outside, and leaves the edge to people', async () => {
    expect(await ask(0, 100)).toBe('inside')
    expect(await ask(30, 10)).toBe('outside')
    expect(await ask(12, 10)).toBe('unknown')
    expect(await ask(8, 10)).toBe('unknown')
    expect(await ask(0, 3)).toBe('unknown')
  })
  it('knows nothing when the directory is silent', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('down')))
    expect(await placeOfStreet(REF, 'вул. Лукаша')).toBeNull()
  })
})
