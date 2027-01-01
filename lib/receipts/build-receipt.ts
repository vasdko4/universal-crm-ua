// Shared, plain (non 'use server') helper for building the printable order
// receipt shown in both the admin order page and the customer's account
// order page. No permission checks here — callers (already permission-gated
// server actions/pages) pass in the order/items they've already loaded.
import { db } from '@/lib/db'
import { payments, type Order, type OrderItem } from '@/lib/db/schema'
import { eq } from 'drizzle-orm'
import { generateReceiptQrDataUrl } from '@/lib/payments/receipt'
import { getPublicSiteUrl } from '@/lib/seo'
import { getStoreSettingsInternal } from '@/lib/store-settings'

export type OrderReceiptData = {
  storeName: string
  siteUrl: string
  order: Order
  items: OrderItem[]
  isFiscal: boolean
  receiptTargetUrl: string
  /** Null while the shop has no domain: there is nothing to link to. */
  qrDataUrl: string | null
}

export async function buildOrderReceipt(order: Order, items: OrderItem[]): Promise<OrderReceiptData> {
  const [settings, [payment]] = await Promise.all([
    getStoreSettingsInternal(),
    db.select().from(payments).where(eq(payments.orderReference, order.orderNumber)).limit(1),
  ])

  // With https even when the domain was typed without it: the QR code must open.
  const siteUrl = await getPublicSiteUrl()
  const isFiscal = Boolean(payment?.receiptUrl)
  // Non-fiscal fallback: the QR just points at the store itself, never at
  // anything resembling an official fiscal check — we only link a real
  // fiscal URL when the gateway's own API actually returned one.
  const receiptTargetUrl = isFiscal ? payment!.receiptUrl! : siteUrl
  const qrDataUrl = receiptTargetUrl ? await generateReceiptQrDataUrl(receiptTargetUrl) : null

  return {
    storeName: settings.storeName,
    siteUrl,
    order,
    items,
    isFiscal,
    receiptTargetUrl,
    qrDataUrl,
  }
}
