import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { paymentGateways } from '@/lib/db/schema'
import { eq } from 'drizzle-orm'
import { liqpayVerifyCallback } from '@/lib/payments/clients'
import { settlePayment } from '@/lib/payments/settle'
import { isRateLimited, clientIp } from '@/lib/api/rate-limit'
import { decryptSecret } from '@/lib/secrets'

export const dynamic = 'force-dynamic'
// The fiscal receipt is issued in after(), past the response.
export const maxDuration = 60

// Browsers may land here with GET if the callback URL is mistakenly used as
// a redirect URL. Forward the shopper to the proper return page.
export async function GET(req: Request) {
  const url = new URL(req.url)
  const orderRef = url.searchParams.get('orderReference') || url.searchParams.get('order')
  const target = new URL('/checkout/return', url.origin)
  if (orderRef) target.searchParams.set('orderReference', orderRef)
  return NextResponse.redirect(target, 302)
}

// LiqPay server_url callback: form fields data + signature. The signature
// (base64 sha1 of private_key + data + private_key) is verified against
// the stored private key before anything settles.
export async function POST(req: Request) {
  // 429, not 200: "ok" would tell LiqPay the callback was handled and the
  // payment status would be lost. All callbacks come from a few gateway IPs,
  // hence the higher per-IP cap.
  if (await isRateLimited('liqpay-webhook-ip', clientIp(req), 120, 60_000)) {
    return NextResponse.json({ error: 'too many requests' }, { status: 429 })
  }

  const form = await req.formData().catch(() => null)
  const data = form?.get('data')
  const signature = form?.get('signature')
  if (typeof data !== 'string' || typeof signature !== 'string' || !data || !signature) {
    return NextResponse.json({ error: 'bad request' }, { status: 400 })
  }

  const [gateway] = await db
    .select()
    .from(paymentGateways)
    .where(eq(paymentGateways.code, 'liqpay'))
    .limit(1)
  const privateKey = decryptSecret(((gateway?.config ?? {}) as Record<string, string>).privateKey)
  if (!privateKey) return NextResponse.json({ error: 'gateway not configured' }, { status: 400 })

  const callback = liqpayVerifyCallback(privateKey, data, signature)
  if (!callback.valid || !callback.orderReference) {
    return NextResponse.json({ error: 'invalid signature' }, { status: 400 })
  }

  if (callback.status === 'paid' || callback.status === 'refunded' || callback.status === 'failed') {
    await settlePayment(callback.orderReference, callback.status, {
      eventType: 'webhook',
      amount: callback.amount,
      currency: callback.currency,
      refundedAmount: callback.refundedAmount,
      raw: callback.raw,
      message: typeof callback.raw.status === 'string' ? callback.raw.status : undefined,
    })
  }

  return NextResponse.json({ ok: true })
}
