'use server'

import { headers } from 'next/headers'
import { revalidatePath } from 'next/cache'
import { db } from '@/lib/db'
import { deliveryMethods } from '@/lib/db/schema'
import { eq } from 'drizzle-orm'
import { clientIpFromHeaders, isRateLimited } from '@/lib/api/rate-limit'
import { decryptSecret, encryptConfigSecrets, DELIVERY_CONFIG_SECRET_KEYS } from '@/lib/secrets'

const NP_URL = 'https://api.novaposhta.ua/v2.0/json/'

// SECURITY: these are public server actions that proxy to the Nova Poshta API
// with the store's key. Rate-limit per IP so a script cannot burn the API
// quota (NP throttles/blocks keys that flood requests).
async function isNpSearchRateLimited(): Promise<boolean> {
  return await isRateLimited('np-search', clientIpFromHeaders(await headers()), 60)
}

async function getApiKey(): Promise<string | null> {
  const [row] = await db
    .select()
    .from(deliveryMethods)
    .where(eq(deliveryMethods.code, 'nova_poshta'))
    .limit(1)
  const config = (row?.config as Record<string, unknown>) ?? {}
  return decryptSecret(config.apiKey) || process.env.NOVA_POSHTA_API_KEY || null
}

async function npRequest(modelName: string, calledMethod: string, methodProperties: Record<string, unknown>) {
  // The list of settlements is public, the rest asks for a key.
  const apiKey = (await getApiKey()) ?? ''
  if (!apiKey && calledMethod !== 'searchSettlements') return { success: false, error: 'Нова Пошта не настроена', data: [] }
  try {
    // BUGFIX: no timeout — a hung NP API hung the city/warehouse
    // autocomplete server action. (lib/delivery/nova-poshta.ts already
    // uses 10s; unified here too.)
    const res = await fetch(NP_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ apiKey, modelName, calledMethod, methodProperties }),
      cache: 'no-store',
      signal: AbortSignal.timeout(10_000),
    })
    const json = await res.json()
    return { success: json.success as boolean, data: json.data ?? [], error: (json.errors ?? []).join(', ') }
  } catch (e) {
    return { success: false, error: e instanceof Error ? e.message : 'Ошибка запроса', data: [] }
  }
}

export type NpCity = { ref: string; name: string; area: string; deliveryCityRef: string }

export async function searchCities(query: string): Promise<NpCity[]> {
  if (!query || query.trim().length < 2) return []
  if (await isNpSearchRateLimited()) return []
  const res = await npRequest('Address', 'searchSettlements', {
    CityName: query.trim(),
    Limit: 15,
    Page: 1,
  })
  if (!res.success) return []
  const addresses = res.data?.[0]?.Addresses ?? []
  return addresses.map((a: Record<string, unknown>) => ({
    ref: a.Ref as string,
    name: a.Present as string,
    area: (a.Area as string) ?? '',
    deliveryCityRef: (a.DeliveryCity as string) ?? '',
  }))
}

export type NpWarehouse = { ref: string; name: string; number: string }

const POSTOMAT_TYPE_REF = 'f9316480-5f2d-425d-bc2c-ac7cd29decf0'

export async function loadNovaPoshtaSender(apiKeyFromForm?: string): Promise<
  | { ok: true; refs: import('@/lib/delivery/np-sender').NpSenderRefs }
  | { ok: false; error: string }
> {
  const { assertWritePermission } = await import('@/lib/session')
  await assertWritePermission('delivery')
  const typed = (apiKeyFromForm ?? '').trim()
  const apiKey = typed || (await getApiKey())
  if (!apiKey) return { ok: false, error: 'Не задано API-ключ Нової Пошти. Збережіть ключ або вставте його в поле.' }
  const { fetchSenderProfile } = await import('@/lib/delivery/nova-poshta')
  const fetched = await fetchSenderProfile(apiKey)
  if (!fetched.ok) return fetched
  const [row] = await db
    .select()
    .from(deliveryMethods)
    .where(eq(deliveryMethods.code, 'nova_poshta'))
    .limit(1)
  const config = ((row?.config as Record<string, unknown>) ?? {}) as Record<string, unknown>
  await db
    .update(deliveryMethods)
    // SECURITY: the Nova Poshta API key is encrypted at rest — lib/secrets.ts.
    .set({
      config: encryptConfigSecrets(
        {
          ...config,
          ...(typed ? { apiKey: typed } : {}),
          senderCityRef: fetched.refs.senderCityRef,
          senderRef: fetched.refs.senderRef,
          senderAddressRef: fetched.refs.senderAddressRef,
          contactSenderRef: fetched.refs.contactSenderRef,
          senderPhone: fetched.refs.senderPhone || String(config.senderPhone ?? ''),
        },
        DELIVERY_CONFIG_SECRET_KEYS,
      ),
      updatedAt: new Date(),
    })
    .where(eq(deliveryMethods.code, 'nova_poshta'))
  revalidatePath('/admin/delivery')
  return fetched
}

export async function searchWarehouses(
  cityRef: string,
  query = '',
  type?: 'branch' | 'postomat',
): Promise<NpWarehouse[]> {
  if (!cityRef) return []
  if (await isNpSearchRateLimited()) return []
  const props: Record<string, unknown> = { CityRef: cityRef, Limit: 50, Page: 1 }
  if (typeof query === 'string' && query.trim()) props.FindByString = query.trim().slice(0, 100)
  if (type === 'postomat') props.TypeOfWarehouseRef = POSTOMAT_TYPE_REF
  const res = await npRequest('AddressGeneral', 'getWarehouses', props)
  if (!res.success) return []
  return (res.data ?? []).map((w: Record<string, unknown>) => ({
    ref: w.Ref as string,
    name: w.Description as string,
    number: (w.Number as string) ?? '',
  }))
}
