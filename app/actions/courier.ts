'use server'

import { headers } from 'next/headers'
import { eq } from 'drizzle-orm'
import { clientIpFromHeaders, isRateLimited } from '@/lib/api/rate-limit'
import { db } from '@/lib/db'
import { deliveryMethods } from '@/lib/db/schema'
import { courierZone, googleSuggestions, type CourierPlace, type ZoneAnswer } from '@/lib/delivery/courier-zone'
import { ADDRESS_MIN_LENGTH, courierApiKey, suggestAddresses } from '@/lib/delivery/google-places'
import { streetsOf } from '@/lib/delivery/np-streets'
import type { Point } from '@/lib/delivery/zone'
import { assertWritePermission } from '@/lib/session'
import { getActiveDeliveryMethods } from '@/lib/shop/queries'

const line = (v: unknown, max = 200) => (typeof v === 'string' ? v.trim().slice(0, max) : '')
const visitor = async () => clientIpFromHeaders(await headers())
const activeCourier = async () => (await getActiveDeliveryMethods()).find((m) => m.code === 'courier')

/** Public: what the shopper types at checkout → addresses. Nothing found or no key: an empty list, the text stays as typed. */
export async function searchCourierAddress(query: string, locale: string): Promise<string[]> {
  const text = line(query)
  if (text.length < ADDRESS_MIN_LENGTH) return []
  return (await googleSuggestions(await activeCourier(), text, locale === 'ru' ? 'ru' : 'uk', await visitor())).map((s) => s.text)
}

/** Public: streets of the chosen city from the Nova Poshta directory. */
export async function searchStreets(settlementRef: string, query: string): Promise<string[]> {
  if (await isRateLimited('np-street', await visitor(), 60)) return []
  return (await streetsOf(line(settlementRef, 40), line(query))).map((s) => s.name)
}

/** Public: does our own courier go there? The order asks the same again on the server. */
export async function checkCourierZone(at: CourierPlace): Promise<ZoneAnswer> {
  const courier = await activeCourier()
  const ip = await visitor()
  if (!courier || (await isRateLimited('courier-zone', ip, 30))) return { status: 'unknown' }
  return courierZone(courier, { city: line(at?.city), cityRef: line(at?.cityRef, 40), street: line(at?.street), address: line(at?.address, 400) }, ip)
}

/** Where the courier starts, for the distance: a street of the directory and its place. */
export async function findCourierStart(settlementRef: string, street: string): Promise<Point | null> {
  await assertWritePermission('delivery')
  const name = line(street)
  const found = await streetsOf(line(settlementRef, 40), name)
  return (found.find((s) => s.name === name) ?? found[0])?.point ?? null
}

/** The button "Check" in the admin: the typed key, or the stored one. Shows the answer of Google as it is. */
export async function checkCourierKey(typed: string): Promise<{ ok: true; example: string } | { ok: false; error: string }> {
  await assertWritePermission('delivery')
  const [courier] = await db.select().from(deliveryMethods).where(eq(deliveryMethods.code, 'courier'))
  const key = String(typed ?? '').trim() || courierApiKey(courier)
  if (!/^[\w-]{20,100}$/.test(key)) return { ok: false, error: 'Вставте ключ Google цілком' }
  const found = await suggestAddresses(key, 'Хрещатик 1 Київ', 'uk')
  if (!found.ok) return { ok: false, error: `Google: ${found.error}` }
  return { ok: true, example: found.items[0]?.text ?? '—' }
}
