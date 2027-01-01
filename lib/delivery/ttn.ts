export type TtnSender = {
  cityRef: string
  senderRef: string
  senderAddressRef: string
  contactSenderRef: string
  phone: string
}

export type TtnRecipient = {
  name: string
  phone: string
  cityName: string
  cityRef?: string
  warehouseRef?: string
  warehouseName?: string
  address?: string
}

export type TtnCargo = {
  description: string
  cost: number
  weightKg: number
  seats: number
  /** Box size, cm. Nova Poshta needs it for parcel lockers. */
  box?: ParcelBox
}

export type ParcelBox = { width: number; length: number; height: number }

/** Box for the whole order: items stacked on top of each other. Null when any size is missing. */
export function parcelBoxCm(
  lines: { width?: unknown; length?: unknown; height?: unknown; quantity: number }[],
): ParcelBox | null {
  const box = { width: 0, length: 0, height: 0 }
  for (const line of lines) {
    // Lay each item flat: the smallest side is the one that is stacked.
    const [h, w, l] = [Number(line.width), Number(line.length), Number(line.height)].sort((a, b) => a - b)
    if (!(h > 0) || !Number.isFinite(l)) return null
    box.width = Math.max(box.width, w)
    box.length = Math.max(box.length, l)
    box.height += h * Math.max(1, line.quantity)
  }
  if (!lines.length) return null
  return { width: Math.ceil(box.width), length: Math.ceil(box.length), height: Math.ceil(box.height) }
}

/**
 * How Nova Poshta collects the money for a cash-on-delivery order:
 *  - 'transfer' — money transfer back to the sender, no contract needed;
 *  - 'control' — "Контроль оплати" to the merchant's account (NP contract);
 *  - 'manual' — nothing in the waybill, the merchant handles it.
 */
export const COD_MODES = ['transfer', 'control', 'manual'] as const
export type CodMode = (typeof COD_MODES)[number]

export function parseCodMode(v: unknown): CodMode | null {
  return COD_MODES.find((m) => m === v) ?? null
}

type BackwardDelivery = { PayerType: string; CargoType: string; RedeliveryString: string }
export type InternetDocumentProperties = Record<string, string | BackwardDelivery[] | Record<string, string>[]>

export function digitsPhone(phone: string): string {
  const d = phone.replace(/\D/g, '')
  if (d.startsWith('380') && d.length >= 12) return d.slice(0, 12)
  if (d.startsWith('0') && d.length >= 10) return `380${d.slice(1, 10)}`
  if (d.startsWith('80') && d.length === 11) return `3${d}`
  if (d.length === 9) return `380${d}`
  return d
}

/**
 * The declared value Nova Poshta actually stores for a waybill: the cost
 * rounded to whole hryvnias, at least 1. The TTN reconciliation must
 * compare against this value — not the raw order total, whose kopecks NP
 * never sees (e.g. 1500.50 is stored as 1501). Shared by the payload
 * builder and the reconcile block so the two can never drift apart.
 */
export function declaredCost(cost: number): number {
  return Math.max(1, Math.round(cost))
}

/** dd.mm.yyyy in Kyiv, the day Nova Poshta counts by; the server usually runs in UTC. */
export function kyivDate(now = new Date()): string {
  const kyiv = new Date(now.toLocaleString('en-US', { timeZone: 'Europe/Kyiv' }))
  const dd = String(kyiv.getDate()).padStart(2, '0')
  const mm = String(kyiv.getMonth() + 1).padStart(2, '0')
  const yyyy = kyiv.getFullYear()
  return `${dd}.${mm}.${yyyy}`
}

/**
 * Builds InternetDocument.save methodProperties for a warehouse-to-warehouse
 * parcel. Pure so the payload can be unit-tested without hitting NP.
 */
export function buildInternetDocumentPayload(input: {
  sender: TtnSender
  recipient: TtnRecipient
  cargo: TtnCargo
  payerType?: 'Sender' | 'Recipient'
  /** Money to collect from the recipient; omit for prepaid orders. */
  cod?: { mode: CodMode; amount: number }
}): InternetDocumentProperties {
  const phone = digitsPhone(input.recipient.phone)
  const senderPhone = digitsPhone(input.sender.phone)
  const cost = declaredCost(input.cargo.cost)
  const weight = Math.max(0.1, Number(input.cargo.weightKg.toFixed(2)))
  const seats = Math.max(1, Math.floor(input.cargo.seats))
  const serviceType = input.recipient.warehouseRef || input.recipient.warehouseName ? 'WarehouseWarehouse' : 'WarehouseDoors'

  const props: InternetDocumentProperties = {
    PayerType: input.payerType ?? 'Sender',
    PaymentMethod: 'Cash',
    DateTime: kyivDate(),
    CargoType: 'Parcel',
    Weight: String(weight),
    ServiceType: serviceType,
    SeatsAmount: String(seats),
    Description: (input.cargo.description || 'Товари').slice(0, 100),
    Cost: String(cost),
    CitySender: input.sender.cityRef,
    Sender: input.sender.senderRef,
    SenderAddress: input.sender.senderAddressRef,
    ContactSender: input.sender.contactSenderRef,
    SendersPhone: senderPhone,
    RecipientsPhone: phone,
    RecipientName: input.recipient.name.slice(0, 100),
    RecipientType: 'PrivatePerson',
  }

  if (input.cargo.box && seats === 1) {
    props.OptionsSeat = [
      {
        volumetricWidth: String(input.cargo.box.width),
        volumetricLength: String(input.cargo.box.length),
        volumetricHeight: String(input.cargo.box.height),
        weight: String(weight),
      },
    ]
  }

  if (input.recipient.warehouseRef) {
    if (input.recipient.cityRef) props.CityRecipient = input.recipient.cityRef
    props.RecipientAddress = input.recipient.warehouseRef
  } else {
    props.NewAddress = '1'
    props.RecipientCityName = input.recipient.cityName
    props.RecipientAddressName = (input.recipient.warehouseName || input.recipient.address || '').slice(0, 120)
    props.RecipientHouse = ''
    props.RecipientFlat = ''
  }

  if (input.cod && input.cod.mode !== 'manual') {
    // Whole hryvnias, like Cost: the amount to collect may not exceed it.
    const amount = String(declaredCost(input.cod.amount))
    if (input.cod.mode === 'control') props.AfterpaymentOnGoodsCost = amount
    else props.BackwardDeliveryData = [{ PayerType: 'Recipient', CargoType: 'Money', RedeliveryString: amount }]
  }

  return props
}

/** Sum product weights × qty; fall back to default when none of the lines have weight. */
/** Weight typed by a person: "1,5" and "1.5" both mean one and a half. Null when empty or not a weight. */
export function parseWeightKg(raw: unknown): number | null {
  const n = Number(String(raw ?? '').trim().replace(',', '.'))
  return Number.isFinite(n) && n > 0 ? n : null
}

export function parcelWeightKg(
  lines: { weightKg?: number | string | null; quantity: number }[],
  fallbackKg: number,
): number {
  let sum = 0
  let any = false
  let missing = 0
  for (const line of lines) {
    const w = Number(line.weightKg)
    const q = Math.max(1, Math.floor(Number(line.quantity)) || 1)
    if (Number.isFinite(w) && w > 0) {
      sum += w * q
      any = true
    } else {
      missing += q
    }
  }
  const fallback = Number.isFinite(fallbackKg) && fallbackKg > 0 ? fallbackKg : 0.5
  // No weights at all (including no lines) → the parcel weighs the default.
  if (!any) return Math.max(0.1, Number(fallback.toFixed(2)))
  // Partial weights used to understate the parcel: the unweighed lines were
  // silently dropped. Add the default once for the unknown portion instead.
  return Math.max(0.1, Number((sum + (missing > 0 ? fallback : 0)).toFixed(2)))
}

/** Carriers show the number in groups ("20 4500 1234 5678"); their API wants the digits alone. */
export function cleanTtn(raw: string): string {
  const v = raw.trim()
  return /^[\d\s]+$/.test(v) ? v.replace(/\s/g, '') : v
}

export function parseTtnFromSaveResponse(data: unknown): string | null {
  if (!data || typeof data !== 'object') return null
  const row = Array.isArray(data) ? data[0] : data
  if (!row || typeof row !== 'object') return null
  const rec = row as Record<string, unknown>
  const ttn = rec.IntDocNumber ?? rec.IntDocNumberString ?? rec.Ref
  return typeof ttn === 'string' && ttn.trim() ? ttn.trim() : null
}

export function novaPoshtaPrintUrl(apiKey: string, ttn: string): string {
  return novaPoshtaPrintUrlMany(apiKey, [ttn])
}

export const NP_LABELS_PER_PDF = 50

/** One PDF with labels for several waybills (bulk print). */
export function novaPoshtaPrintUrlMany(apiKey: string, ttns: string[]): string {
  const key = encodeURIComponent(apiKey)
  const docs = ttns.map((ttn) => `orders[]/${encodeURIComponent(ttn)}`).join('/')
  return `https://my.novaposhta.ua/orders/printDocument/${docs}/type/pdf/apiKey/${key}`
}

export function novaPoshtaTrackingUrl(ttn: string): string {
  return `https://novaposhta.ua/tracking/?cargo_number=${encodeURIComponent(ttn)}`
}

/** Public tracking page of the carrier; null for a courier or a pickup. */
export function carrierTrackingUrl(deliveryMethod: string | null, ttn: string): string | null {
  if (deliveryMethod === 'nova_poshta' || deliveryMethod === 'np_courier') return novaPoshtaTrackingUrl(ttn)
  if (deliveryMethod === 'ukrposhta') {
    return `https://track.ukrposhta.ua/tracking_UA.html?barcode=${encodeURIComponent(ttn)}`
  }
  return null
}

/**
 * Waybills made and printed from the shop: branches only. Delivery to the door
 * (`np_courier`) is arranged by hand, its number is typed into the order.
 * Orders without a method are old ones: only Nova Poshta gives out waybills here.
 */
export function isNovaPoshtaOrder(deliveryMethod: string | null): boolean {
  return !deliveryMethod || deliveryMethod === 'nova_poshta'
}
