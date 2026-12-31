import { fetchWithTimeout } from '@/lib/http'
import { digitsPhone, type InternetDocumentProperties } from './ttn'

const NP_ENDPOINT = 'https://api.novaposhta.ua/v2.0/json/'

// Справочные Ref'ы типов отделений Нова Пошта
const POSTOMAT_REF = 'f9316480-5f2d-425d-bc2c-ac7cd29decf0'

export type NpWarehouse = {
  ref: string
  number: string
  description: string
  shortAddress: string
  city: string
  type: 'branch' | 'postomat'
  maxWeight?: string
}

export type NpCity = {
  ref: string
  name: string
  area: string
}

export type NpTrackingResult = {
  ttn: string
  status: string
  statusCode: string
  delivered: boolean
  returned: boolean
}

type NpResponse<T> = {
  success: boolean
  data: T[]
  errors: string[]
  warnings: string[]
}

async function npRequest<T>(
  apiKey: string,
  modelName: string,
  calledMethod: string,
  methodProperties: Record<string, unknown>,
): Promise<NpResponse<T>> {
  // Nova Poshta feeds checkout (city/warehouse pickers) — a hung API must
  // not hang the shopper. 10s hard timeout.
  const res = await fetchWithTimeout(NP_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ apiKey, modelName, calledMethod, methodProperties }),
    cache: 'no-store',
    timeoutMs: 10_000,
    label: 'Nova Poshta API',
  })
  if (!res.ok) throw new Error(`Nova Poshta API вернул статус ${res.status}`)
  return (await res.json()) as NpResponse<T>
}

/* --------------------------- Демо-данные (без ключа) --------------------------- */

const DEMO_CITIES: NpCity[] = [
  { ref: 'db5c88d0-391c-11dd-90d9-001a92567626', name: 'Київ', area: 'Київська' },
  { ref: 'db5c88f0-391c-11dd-90d9-001a92567626', name: 'Харків', area: 'Харківська' },
  { ref: 'db5c890f-391c-11dd-90d9-001a92567626', name: 'Львів', area: 'Львівська' },
  { ref: 'db5c896a-391c-11dd-90d9-001a92567626', name: 'Одеса', area: 'Одеська' },
  { ref: 'db5c8970-391c-11dd-90d9-001a92567626', name: 'Дніпро', area: 'Дніпропетровська' },
]

function demoWarehouses(city: string, query: string, type: 'branch' | 'postomat'): NpWarehouse[] {
  const base: NpWarehouse[] = []
  const count = type === 'postomat' ? 6 : 12
  for (let i = 1; i <= count; i++) {
    const num = String(i)
    base.push({
      ref: `demo-${type}-${city}-${i}`,
      number: num,
      description:
        type === 'postomat'
          ? `Поштомат №${num}`
          : `Відділення №${num}`,
      shortAddress: `${city}, вул. Прикладна, ${i * 3}`,
      city,
      type,
      maxWeight: type === 'postomat' ? '30' : '1100',
    })
  }
  const q = query.trim().toLowerCase()
  if (!q) return base
  return base.filter(
    (w) =>
      w.number.includes(q) ||
      w.description.toLowerCase().includes(q) ||
      w.shortAddress.toLowerCase().includes(q),
  )
}

/* ------------------------------- Публичные методы ------------------------------- */

// Коды статусов Нова Пошта: 9/10/11 — получена, 106 — получена и создана
// накладная обратной доставки (деньги, документы), остальные 10x — возврат/отказ.
const DELIVERED_CODES = new Set(['9', '10', '11', '106'])
const RETURNED_CODES = new Set(['102', '103', '104', '105', '108'])

/**
 * Запрашивает статусы накладных (ТТН) через TrackingDocument/getStatusDocuments.
 * Nova Poshta принимает до 100 документов за один запрос — батчим автоматически.
 */
export async function trackDocuments(
  apiKey: string,
  ttns: string[],
): Promise<NpTrackingResult[]> {
  const unique = [...new Set(ttns.map((t) => t.trim()).filter(Boolean))]
  if (unique.length === 0) return []

  const results: NpTrackingResult[] = []
  for (let i = 0; i < unique.length; i += 100) {
    const batch = unique.slice(i, i + 100)
    const resp = await npRequest<{
      Number: string
      Status: string
      StatusCode: string
    }>(apiKey, 'TrackingDocument', 'getStatusDocuments', {
      Documents: batch.map((ttn) => ({ DocumentNumber: ttn, Phone: '' })),
    })
    if (!resp.success) {
      throw new Error(resp.errors.join(', ') || 'Ошибка запроса статусов ТТН')
    }
    for (const d of resp.data) {
      if (!d.Number || !d.Status) continue
      const code = String(d.StatusCode ?? '')
      results.push({
        ttn: d.Number,
        status: d.Status,
        statusCode: code,
        delivered: DELIVERED_CODES.has(code),
        returned: RETURNED_CODES.has(code),
      })
    }
  }
  return results
}

export async function saveInternetDocument(
  apiKey: string,
  methodProperties: InternetDocumentProperties,
): Promise<{ ok: boolean; ttn?: string; ref?: string; error?: string; raw?: unknown }> {
  const resp = await npRequest<Record<string, unknown>>(
    apiKey,
    'InternetDocument',
    'save',
    methodProperties,
  )
  if (!resp.success) {
    return { ok: false, error: resp.errors.join(', ') || 'Не вдалося створити ТТН', raw: resp }
  }
  const row = resp.data[0] ?? {}
  const ttn = String(row.IntDocNumber ?? row.IntDocNumberString ?? '').trim()
  const ref = String(row.Ref ?? '').trim()
  if (!ttn) return { ok: false, error: 'Nova Poshta не повернула номер ТТН', raw: resp.data }
  return { ok: true, ttn, ref: ref || undefined, raw: resp.data }
}

export type NpRecentDocument = {
  ttn: string
  phone: string
  cost: number | null
  dateTime: string
}

function npDate(d: Date): string {
  const dd = String(d.getDate()).padStart(2, '0')
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  return `${dd}.${mm}.${d.getFullYear()}`
}

/**
 * Lists the sender's waybills created in the last `daysBack` days, filtered
 * to the recipient phone. Both sides are normalized with digitsPhone() to
 * the 380… form, so 067…, +380… and 380… all match the phone Nova Poshta
 * stored at creation time. Used to reconcile a TTN create whose response
 * was lost: if Nova Poshta already created the waybill, the retry binds it
 * instead of creating a second one.
 * Never throws for an empty result — returns [] when nothing matches.
 * Throws when the NP request itself fails, so the caller can abort instead
 * of treating "lookup failed" as "no waybill exists".
 */
export async function findRecentDocumentsByPhone(
  apiKey: string,
  phone: string,
  daysBack = 2,
): Promise<NpRecentDocument[]> {
  const digits = digitsPhone(phone)
  if (!digits) return []
  const to = new Date()
  const from = new Date()
  from.setDate(from.getDate() - Math.max(0, daysBack))
  const resp = await npRequest<Record<string, unknown>>(apiKey, 'InternetDocument', 'getDocumentList', {
    DateTimeFrom: npDate(from),
    DateTimeTo: npDate(to),
    GetFullList: '1',
  })
  if (!resp.success) {
    throw new Error(resp.errors.join(', ') || 'Не вдалося отримати список накладних')
  }
  const out: NpRecentDocument[] = []
  for (const row of resp.data) {
    const ttn = String(row.IntDocNumber ?? '').trim()
    const rowPhone = digitsPhone(String(row.RecipientsPhone ?? ''))
    if (!ttn || rowPhone !== digits) continue
    const costRaw = row.Cost
    const cost = typeof costRaw === 'number' ? costRaw : costRaw != null ? Number(String(costRaw).replace(',', '.')) : NaN
    out.push({
      ttn,
      phone: rowPhone,
      cost: Number.isFinite(cost) ? cost : null,
      dateTime: String(row.DateTime ?? ''),
    })
  }
  return out
}

/**
 * Parses a Nova Poshta `DateTime` (`dd.mm.yyyy hh:mm:ss`) into epoch ms.
 * Returns 0 when unparseable, so a malformed timestamp never wins over a
 * real one. A plain string comparison is WRONG here: '01.12.2026' sorts
 * before '30.11.2026' lexicographically, so the "newest" pick would flip
 * across a month boundary.
 */
export function parseNpDateTime(s: string): number {
  const m = /^(\d{2})\.(\d{2})\.(\d{4}) (\d{2}):(\d{2}):(\d{2})$/.exec(s.trim())
  if (!m) return 0
  const [, dd, mm, yyyy, hh, mi, ss] = m
  return Date.UTC(Number(yyyy), Number(mm) - 1, Number(dd), Number(hh), Number(mi), Number(ss))
}

/**
 * Result of the reconcile match. Tri-state on purpose: phone + declared
 * value alone cannot identify a waybill when the same customer has two
 * same-amount orders in the window, so two or more matches must refuse
 * to bind instead of silently picking one.
 *  - `{ doc }` — exactly one match, safe to bind;
 *  - `{ ambiguous: true }` — more than one match, never bind;
 *  - `null` — no match at all.
 */
export type RecentDocumentMatch = { doc: NpRecentDocument } | { ambiguous: true } | null

/**
 * Picks the waybill to bind when reconciling a TTN create whose response
 * was lost. A document matches only when its recipient phone (normalized
 * to the 380… form) and its declared value agree with the order — the
 * declared value is the one Nova Poshta stores, i.e. the cost rounded to
 * whole hryvnias (see declaredCost in ./ttn), compared with a small
 * tolerance for float noise only. Among matches the newest by parsed
 * dateTime wins. Pure — no network, no DB. Returns null when nothing
 * matches, `{ ambiguous: true }` when two or more match; never throws.
 */
export function matchRecentDocument(
  docs: NpRecentDocument[],
  opts: { declaredCost: number; phone: string; tolerance?: number },
): RecentDocumentMatch {
  const phone = digitsPhone(opts.phone)
  const tolerance = opts.tolerance ?? 0.01
  let best: NpRecentDocument | null = null
  let bestTime = 0
  let matches = 0
  for (const d of docs) {
    if (d.cost == null || Math.abs(d.cost - opts.declaredCost) > tolerance) continue
    if (digitsPhone(d.phone) !== phone) continue
    matches++
    const t = parseNpDateTime(d.dateTime)
    if (!best || t > bestTime) {
      best = d
      bestTime = t
    }
  }
  if (matches === 0) return null
  if (matches > 1) return { ambiguous: true }
  return { doc: best! }
}

export async function fetchSenderProfile(apiKey: string) {
  const { parseSenderProfile, cityNameFromAddress } = await import('@/lib/delivery/np-sender')
  const counterparties = await npRequest<Record<string, unknown>>(
    apiKey,
    'Counterparty',
    'getCounterparties',
    { CounterpartyProperty: 'Sender', Page: 1 },
  )
  if (!counterparties.success) {
    return { ok: false as const, error: counterparties.errors.join(', ') || 'Не вдалося отримати відправників' }
  }
  const sender = counterparties.data[0]
  const senderRef = String(sender?.Ref ?? '').trim()
  if (!senderRef) return { ok: false as const, error: 'У кабінеті НП немає контрагента-відправника' }

  const [addressesWithProp, contacts] = await Promise.all([
    npRequest<Record<string, unknown>>(apiKey, 'Counterparty', 'getCounterpartyAddresses', {
      Ref: senderRef,
      CounterpartyProperty: 'Sender',
    }),
    npRequest<Record<string, unknown>>(apiKey, 'Counterparty', 'getCounterpartyContactPersons', {
      Ref: senderRef,
      Page: 1,
    }),
  ])
  let addresses = addressesWithProp
  if (!addresses.success || !addresses.data?.length) {
    addresses = await npRequest<Record<string, unknown>>(apiKey, 'Counterparty', 'getCounterpartyAddresses', {
      Ref: senderRef,
    })
  }
  if (!addresses.success) {
    return { ok: false as const, error: addresses.errors.join(', ') || 'Не вдалося отримати адреси відправника' }
  }
  if (!contacts.success) {
    return { ok: false as const, error: contacts.errors.join(', ') || 'Не вдалося отримати контакти відправника' }
  }

  let refs = parseSenderProfile({
    counterparties: counterparties.data,
    addresses: addresses.data,
    contacts: contacts.data,
  })
  // getCounterpartyAddresses often omits CityRef. Resolve city by name.
  if (!refs) {
    const cityName = cityNameFromAddress(addresses.data) || String(sender?.CityDescription ?? sender?.City ?? '').trim()
    if (cityName) {
      const cities = await searchCities(apiKey, cityName)
      const city = cities.find((c) => c.name.toLowerCase() === cityName.toLowerCase()) ?? cities[0]
      if (city) {
        refs = parseSenderProfile({
          counterparties: counterparties.data.map((row) => ({ ...row, CitySender: city.ref })),
          addresses: addresses.data.map((row) => ({ ...row, CityRef: city.ref })),
          contacts: contacts.data,
        })
      }
    }
  }
  if (!refs) {
    return {
      ok: false as const,
      error:
        'НП не повернула повний набір Ref відправника (потрібні контрагент, адреса з містом і контактна особа в кабінеті НП).',
    }
  }
  return { ok: true as const, refs }
}

export async function searchCities(apiKey: string, query: string): Promise<NpCity[]> {
  const q = query.trim()
  if (!apiKey) {
    const lower = q.toLowerCase()
    return DEMO_CITIES.filter((c) => !lower || c.name.toLowerCase().includes(lower))
  }
  const resp = await npRequest<{ Ref: string; Description: string; AreaDescription: string }>(
    apiKey,
    'Address',
    'getCities',
    { FindByString: q, Limit: '20' },
  )
  if (!resp.success) throw new Error(resp.errors.join(', ') || 'Ошибка поиска городов')
  return resp.data.map((c) => ({ ref: c.Ref, name: c.Description, area: c.AreaDescription }))
}

export async function searchWarehouses(
  apiKey: string,
  params: { cityName: string; cityRef?: string; query: string; type: 'branch' | 'postomat' },
): Promise<{ demo: boolean; items: NpWarehouse[] }> {
  const { cityName, cityRef, query, type } = params
  if (!apiKey) {
    return { demo: true, items: demoWarehouses(cityName || 'Київ', query, type) }
  }
  const methodProperties: Record<string, unknown> = {
    FindByString: query.trim(),
    Limit: '30',
  }
  if (cityRef) methodProperties.CityRef = cityRef
  else if (cityName) methodProperties.CityName = cityName
  if (type === 'postomat') methodProperties.TypeOfWarehouseRef = POSTOMAT_REF

  const resp = await npRequest<{
    Ref: string
    Number: string
    Description: string
    ShortAddress: string
    CityDescription: string
    CategoryOfWarehouse: string
    PlaceMaxWeightAllowed: string
  }>(apiKey, 'Address', 'getWarehouses', methodProperties)

  if (!resp.success) throw new Error(resp.errors.join(', ') || 'Ошибка поиска отделений')

  const items = resp.data
    .filter((w) =>
      type === 'postomat'
        ? w.CategoryOfWarehouse === 'Postomat'
        : w.CategoryOfWarehouse !== 'Postomat',
    )
    .map<NpWarehouse>((w) => ({
      ref: w.Ref,
      number: w.Number,
      description: w.Description,
      shortAddress: w.ShortAddress || w.Description,
      city: w.CityDescription,
      type,
      maxWeight: w.PlaceMaxWeightAllowed,
    }))
  return { demo: false, items }
}

/**
 * Finds the refs for a city and branch stored as text: orders made by phone,
 * from a saved address, or with the branch typed instead of picked. Returns
 * null unless exactly one branch fits — a guess would misroute the parcel.
 */
export async function resolveRecipientWarehouse(
  apiKey: string,
  input: { city: string; branch: string },
): Promise<{ cityRef: string; warehouseRef: string } | null> {
  const [head = '', ...rest] = input.city.split(',')
  const cityName = head.replace(/^\s*(?:м|с|смт|г|пгт)\.\s*/iu, '').trim()
  const branch = input.branch.replace(/^\s*[^:№]*:\s*(?=\S)/u, '').trim()
  if (!apiKey || !cityName || !branch) return null

  const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()
  const region = rest.join(',').toLowerCase()
  let cities = (await searchCities(apiKey, cityName)).filter((c) => same(c.name, cityName))
  if (region) cities = cities.filter((c) => c.area && region.includes(c.area.toLowerCase()))
  if (cities.length !== 1) return null

  const number = /№\s*(\d+)/.exec(branch)?.[1] ?? /^\d+$/.exec(branch)?.[0]
  const type = /поштомат|почтомат/i.test(input.branch) ? 'postomat' : 'branch'
  const { items } = await searchWarehouses(apiKey, {
    cityName,
    cityRef: cities[0].ref,
    query: number ?? branch,
    type,
  })
  const exact = items.filter((w) => same(w.description, branch))
  const found = exact.length ? exact : items.filter((w) => number && w.number === number)
  return found.length === 1 ? { cityRef: cities[0].ref, warehouseRef: found[0].ref } : null
}
