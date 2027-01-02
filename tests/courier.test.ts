import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const limited = vi.hoisted(() => new Set<string>())
const shop = vi.hoisted(() => ({ methods: [] as { code: string; config: Record<string, string> }[] }))
vi.mock('next/headers', () => ({ headers: async () => new Headers() }))
vi.mock('@/lib/api/rate-limit', () => ({ clientIpFromHeaders: () => '1.1.1.1', isRateLimited: async (scope: string) => limited.has(scope) }))
vi.mock('@/lib/shop/queries', () => ({ getActiveDeliveryMethods: async () => shop.methods }))
vi.mock('@/lib/db', () => ({ db: {}, pool: {} }))
vi.mock('@/lib/session', () => ({ assertWritePermission: async () => ({}) }))
const report = vi.hoisted(() => vi.fn())
vi.mock('@/lib/server-errors', () => ({ reportError: report }))

import { checkCourierZone, findCourierStart, searchCourierAddress } from '@/app/actions/courier'
import { formatDoorAddress, parseDoorAddress } from '@/lib/delivery/door-address'
import { carrierTrackingUrl, isNovaPoshtaOrder } from '@/lib/delivery/ttn'
import { inZone, parseZone, zoneBounds, zoneText, type MapZone } from '@/lib/delivery/zone'
import { courierOptions } from '@/lib/delivery/google-places'

const answer = (...texts: string[]) => Response.json({ suggestions: texts.map((text) => ({ placePrediction: { placeId: `id ${text}`, text: { text } } })) })
const google = vi.fn<(url: string, init: RequestInit) => Promise<Response>>()

/** A key refused in one test rests; it must not rest in the next. */
beforeEach(() => (globalThis as { __googleKeysResting?: Map<string, number> }).__googleKeysResting?.clear())

describe('addresses for the courier', () => {
  beforeEach(() => {
    limited.clear()
    google.mockReset()
    report.mockReset()
    vi.stubGlobal('fetch', google)
    shop.methods = [{ code: 'courier', config: { apiKey: 'test-key' } }]
  })
  afterEach(() => vi.unstubAllGlobals())

  it('asks Google for streets in Ukraine and drops the country', async () => {
    google.mockResolvedValue(answer('вулиця Хрещатик, 1, Київ, Україна', 'вулиця Хрещатик, 1, Київ, Україна, 02000', 'вулиця Хрещатик, 1, Київ, Україна'))
    expect(await searchCourierAddress('  Хрещатик 1 ', 'uk')).toEqual(['вулиця Хрещатик, 1, Київ', 'вулиця Хрещатик, 1, Київ, 02000'])
    const [url, init] = google.mock.calls[0]
    expect(url).not.toContain('test-key')
    expect((init.headers as Record<string, string>)['X-Goog-Api-Key']).toBe('test-key')
    expect(JSON.parse(String(init.body))).toMatchObject({ input: 'Хрещатик 1', languageCode: 'uk', includedRegionCodes: ['ua'] })
  })

  it('spends no paid request when it must not', async () => {
    expect(await searchCourierAddress('Хре', 'uk')).toEqual([])
    for (const scope of ['courier-address', 'courier-address-day', 'courier-google']) {
      limited.clear()
      limited.add(scope)
      expect(await searchCourierAddress('Хрещатик', 'uk')).toEqual([])
    }
    limited.clear()
    for (const config of [{}, { apiKey: 'k', googleDaily: '0' }] as Record<string, string>[]) {
      shop.methods = [{ code: 'courier', config }]
      expect(await searchCourierAddress('Хрещатик', 'uk')).toEqual([])
    }
    // Switched off in the admin: the row is not among the active ones.
    shop.methods = []
    expect(await searchCourierAddress('Хрещатик', 'uk')).toEqual([])
    expect(google).not.toHaveBeenCalled()
  })

  it('leaves the typed text alone when Google refuses, and tells the log why', async () => {
    google.mockResolvedValue(Response.json({ error: { message: 'API key not valid' } }, { status: 400 }))
    expect(await searchCourierAddress('Хрещатик', 'uk')).toEqual([])
    expect(report.mock.calls[0][1].message).toBe('API key not valid')
    google.mockRejectedValue(new Error('timeout'))
    expect(await searchCourierAddress('Хрещатик', 'uk')).toEqual([])
  })

  it('reads the settings of the courier only', () => {
    expect(courierOptions({ code: 'nova_poshta', config: { cash: '1', apiKey: 'np' } })).toMatchObject({ cash: false, hasSearch: false })
    expect(courierOptions(undefined)).toMatchObject({ cash: false, hasSearch: false })
    expect(courierOptions({ code: 'courier', config: { cash: '1', noteUk: 'Київ', googleDaily: 'x' } })).toMatchObject({ cash: true, noteRu: 'Київ', hasSearch: false })
  })
})

const KYIV = { lat: 50.4501, lng: 30.5234 }
const LVIV = { lat: 49.8397, lng: 24.0297 }
const circle = zoneText({ type: 'circle', center: KYIV, km: 20 })

describe('the zone of the courier', () => {
  beforeEach(() => {
    limited.clear()
    google.mockReset()
    vi.stubGlobal('fetch', google)
  })
  afterEach(() => vi.unstubAllGlobals())

  it('knows a point inside a circle and inside a drawn area', () => {
    const c = parseZone(circle) as MapZone
    expect(inZone(c, { lat: 50.55, lng: 30.6 })).toBe(true)
    expect(inZone(c, LVIV)).toBe(false)
    // A corner cut out of the square stays outside.
    const area = parseZone(JSON.stringify({ points: [[50, 30], [51, 30], [51, 31], [50.5, 30.5], [50, 31]] })) as MapZone
    expect(inZone(area, { lat: 50.5, lng: 30.2 })).toBe(true)
    expect(inZone(area, { lat: 50.5, lng: 30.9 })).toBe(false)
    expect(inZone(area, LVIV)).toBe(false)
    const box = zoneBounds(c)
    expect(box.low.lat).toBeLessThan(KYIV.lat - 0.15)
    expect(box.high.lng).toBeGreaterThan(KYIV.lng + 0.2)
  })

  it('takes a list of cities typed by hand or picked from the directory', async () => {
    const kyiv = 'м. Київ, Київська обл.'
    const zone = zoneText({ type: 'cities', cities: [kyiv, 'Бровари'] })
    expect(parseZone(zone)).toEqual({ type: 'cities', cities: [kyiv, 'Бровари'] })
    expect(parseZone('{"cities":[]}')).toBeUndefined()
    shop.methods = [{ code: 'courier', config: { zone } }]
    const status = async (at: Parameters<typeof checkCourierZone>[0]) => (await checkCourierZone(at)).status
    expect(await status({ city: kyiv, street: 'будь-яка' })).toBe('inside')
    expect(await status({ city: 'київ' })).toBe('inside')
    expect(await status({ city: 'м. Бровари, Броварський р-н, Київська обл.' })).toBe('inside')
    expect(await status({ city: 'м. Львів, Львівська обл.' })).toBe('outside')
    // The same name in another region is another place.
    expect(await status({ city: 'с. Київ, Миколаївський р-н, Миколаївська обл.' })).toBe('outside')
    // Typed by hand and not known: people decide, the order is not lost.
    expect(await status({ city: 'Киев' })).toBe('unknown')
    expect(await status({ address: 'вулиця Хрещатик, 1, Київ' })).toBe('inside')
    expect(await status({ address: 'Городоцька 7' })).toBe('unknown')
    expect(google).not.toHaveBeenCalled()
  })

  it('asks Google for the city when the line does not name one of ours', async () => {
    shop.methods = [{ code: 'courier', config: { apiKey: 'test-key', zone: zoneText({ type: 'cities', cities: ['Київ'] }) } }]
    google.mockImplementation(async (url) =>
      url.includes('autocomplete')
        ? answer('улица Крещатик, 9, Киев')
        : Response.json({ location: { latitude: KYIV.lat, longitude: KYIV.lng }, addressComponents: [{ longText: 'Київ', types: ['locality'] }] }),
    )
    expect(await checkCourierZone({ address: 'улица Крещатик, 9, Киев' })).toEqual({ status: 'inside' })
  })

  it('finds where the courier starts by a street and keeps its address', async () => {
    google.mockResolvedValue(Response.json({ data: [{ Addresses: [{ Present: 'вул. Хрещатик', Location: { lat: KYIV.lat, lon: KYIV.lng } }] }] }))
    const ref = 'e718a680-4b33-11e4-ab6d-005056801329'
    expect(await findCourierStart(ref, 'вул. Хрещатик')).toEqual({ point: KYIV, exact: true })
    expect(await findCourierStart('', 'вул. Хрещатик')).toBeNull()
    const from = 'м. Київ, вул. Хрещатик'
    expect(parseZone(zoneText({ type: 'circle', center: KYIV, km: 5, from }))).toEqual({ type: 'circle', center: KYIV, km: 5, from })
  })

  it('does not take a broken zone for "everywhere"', () => {
    expect(parseZone('')).toBeNull()
    for (const bad of ['{', '5', 'null', '{"center":[50,30]}', '{"center":[50,30],"km":-1}', '{"points":[[1,1],[2,2]]}', '{"points":[[1,1],[2,2],[999,2]]}'])
      expect(parseZone(bad), bad).toBeUndefined()
    expect(zoneText({ type: 'area', points: Array.from({ length: 60 }, () => ({ lat: 50.123456, lng: 30.123456 })) }).length).toBeLessThan(2000)
  })

  it('checks a street of the Nova Poshta directory without any key', async () => {
    shop.methods = [{ code: 'courier', config: { zone: circle } }]
    const street = (Present: string, p: { lat: number; lng: number }) => ({ Present, Location: { lat: p.lat, lon: p.lng } })
    google.mockImplementation(async () => Response.json({ data: [{ Addresses: [street('пров. Хрещатик', LVIV), street('вул. Хрещатик', KYIV)] }] }))
    const cityRef = 'e718a680-4b33-11e4-ab6d-005056801329'
    expect(await checkCourierZone({ cityRef, street: 'вул. Хрещатик' })).toEqual({ status: 'inside' })
    expect(await checkCourierZone({ cityRef, street: 'пров. Хрещатик' })).toEqual({ status: 'outside' })
    expect(await checkCourierZone({ cityRef, street: 'Вигадана' })).toEqual({ status: 'unknown' })
    expect(JSON.parse(String(google.mock.calls[0][1].body)).methodProperties.StreetName).toBe('Хрещатик')
  })

  it('asks Google once about a picked address and gives its parts to Nova Poshta', async () => {
    shop.methods = [{ code: 'courier', config: { apiKey: 'test-key', zone: circle } }]
    const text = 'вулиця Городоцька, 7, Львів'
    google.mockImplementation(async (url) => {
      if (url.includes('autocomplete')) return answer(`${text}, Україна`)
      const c = (longText: string, type: string) => ({ longText, types: [type] })
      return Response.json({
        location: { latitude: LVIV.lat, longitude: LVIV.lng },
        addressComponents: [c('7', 'street_number'), c('Городоцька вулиця', 'route'), c('Львів', 'locality')],
      })
    })
    await searchCourierAddress('Городоцька 7', 'uk')
    const outside = { status: 'outside', city: 'Львів', street: 'Городоцька вулиця', house: '7' }
    expect(await checkCourierZone({ address: text })).toEqual(outside)
    expect(await checkCourierZone({ address: text })).toEqual(outside)
    expect(google).toHaveBeenCalledTimes(2)
    limited.add('courier-google')
    expect(await checkCourierZone({ address: 'зовсім інша адреса 5' })).toEqual({ status: 'unknown' })
  })

  it('reads an address to the door back from its line', () => {
    const parts = { street: 'вул. Хрещатик', house: '1А', flat: 'кв. 5, 2 поверх' }
    expect(parseDoorAddress(formatDoorAddress(parts))).toEqual(parts)
    expect(parseDoorAddress('Хрещатик 12, кв. 5')).toEqual({ street: 'Хрещатик', house: '12', flat: 'кв. 5' })
    expect(parseDoorAddress('вул. 8 Березня, буд. 3')).toEqual({ street: 'вул. 8 Березня', house: '3', flat: '' })
  })

  it('never makes a waybill for Nova Poshta to the door, only follows its number', () => {
    expect(isNovaPoshtaOrder('np_courier')).toBe(false)
    expect(carrierTrackingUrl('np_courier', '20450000000000')).toContain('novaposhta')
  })
})
