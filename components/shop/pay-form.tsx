'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Check, Loader2, ShieldCheck, ExternalLink, RefreshCw, Clock, ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { formatPrice, useCart } from '@/lib/shop/cart-context'
import { takePendingOrder } from '@/lib/shop/pending-order'
import { checkOrderPaymentStatus } from '@/app/actions/shop'
import { useI18n } from '@/lib/i18n/client'
import { localizedPath } from '@/lib/i18n/config'

const GATEWAY_NAMES: Record<string, string> = { wayforpay: 'WayForPay', monobank: 'Monobank', liqpay: 'LiqPay' }

export function PayForm({
  orderNumber,
  total,
  paid,
  gatewayCode,
  gatewayPaymentUrl = null,
  paymentStatus = null,
  children,
}: {
  orderNumber: string
  total: number
  paid: boolean
  gatewayCode: string | null
  gatewayPaymentUrl?: string | null
  paymentStatus?: string | null
  /** Printed once the order is paid. */
  children?: ReactNode
}) {
  const router = useRouter()
  const { dict, locale } = useI18n()
  const t = dict.pay
  const lp = (p: string) => localizedPath(p, locale)
  const { clear, clearBuyNow } = useCart()
  const [checking, setChecking] = useState(false)
  const [success, setSuccess] = useState(paid || paymentStatus === 'paid')

  const [failed, setFailed] = useState(paymentStatus === 'failed' || paymentStatus === 'expired')

  const [autoChecking, setAutoChecking] = useState(!paid && paymentStatus !== 'paid')
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null)

  // The cart is intentionally preserved through the whole payment step so a
  // shopper who backs out can retry. Clear only what the paid order was made from.
  useEffect(() => {
    if (!success) return
    const source = takePendingOrder(orderNumber)
    if (source === 'buyNow') clearBuyNow()
    else if (source === 'cart') clear()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [success])

  // Auto-poll the gateway after returning from the hosted payment page so the
  // shopper doesn't have to press "check status" manually. Poll every 5s for
  // up to 2 minutes, then fall back to the manual button.
  useEffect(() => {
    if (success) return
    let attempts = 0
    const maxAttempts = 24

    async function poll() {
      attempts += 1
      try {
        const r = await checkOrderPaymentStatus(orderNumber)
        if (r.status === 'paid') {
          if (pollRef.current) clearInterval(pollRef.current)
          setAutoChecking(false)
          setSuccess(true)
          return
        }
        if (r.status === 'failed' || r.status === 'expired' || attempts >= maxAttempts) {
          if (pollRef.current) clearInterval(pollRef.current)
          setAutoChecking(false)
          if (r.status === 'failed' || r.status === 'expired') setFailed(true)
        }
      } catch {
        /* transient network error — keep polling */
      }
    }

    void poll()
    pollRef.current = setInterval(() => void poll(), 5000)
    return () => {
      if (pollRef.current) clearInterval(pollRef.current)
    }
  }, [success, orderNumber])

  async function handleCheckStatus() {
    setChecking(true)
    try {
      const r = await checkOrderPaymentStatus(orderNumber)
      if (r.status === 'paid') {
        setSuccess(true)
      } else if (r.status === 'failed' || r.status === 'expired') {
        setFailed(true)
        toast.error(t.statusFailed)
      } else {
        toast.info(t.statusPending)
      }
    } catch {
      toast.error(dict.account.genericError)
    } finally {
      setChecking(false)
    }
  }

  if (success) {
    return (
      <div className="flex flex-col items-center rounded-2xl border border-border bg-card px-6 py-12 text-center">
        <div className="flex size-16 items-center justify-center rounded-full bg-success/15 text-success">
          <Check className="size-8" />
        </div>
        <h2 className="mt-5 text-xl font-bold text-foreground">{t.successTitle}</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          {t.successDesc.replace('{orderNumber}', orderNumber)}
        </p>
        <Button
          className="mt-6 w-full"
          onClick={() => router.push(lp(`/order/${encodeURIComponent(orderNumber)}`))}
        >
          {t.orderDetails}
        </Button>
        {children}
      </div>
    )
  }

  const gatewayName = gatewayCode ? (GATEWAY_NAMES[gatewayCode] ?? gatewayCode) : null
  return (
    <div className="rounded-2xl border border-border bg-card p-6">
      <div className="flex items-center gap-3">
        <div className="flex size-10 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Clock className="size-5" />
        </div>
        <div>
          <h1 className="text-lg font-semibold text-foreground">
            {t.orderPaymentTitle.replace('{orderNumber}', orderNumber)}
          </h1>
          {gatewayName && (
            <p className="text-sm text-muted-foreground">{t.payVia.replace('{gateway}', gatewayName)}</p>
          )}
        </div>
      </div>

      <div className="mt-6 flex items-center justify-between border-t border-border pt-4">
        <span className="text-sm text-muted-foreground">{t.toPay}</span>
        <span className="text-xl font-bold text-foreground">{formatPrice(total, 'UAH', locale)}</span>
      </div>

      {failed && (
        <p role="alert" className="mt-4 rounded-lg bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {t.statusFailedRetry}
        </p>
      )}

      {autoChecking && !failed && (
        <div className="mt-4 flex items-center justify-center gap-2 rounded-lg bg-muted px-4 py-3 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" />
          {t.autoChecking}
        </div>
      )}

      {gatewayPaymentUrl && !failed && (
        <Button asChild size="lg" className="mt-5 w-full gap-2">
          <a href={gatewayPaymentUrl}>
            <ExternalLink className="size-4" /> {t.goToPayment}
          </a>
        </Button>
      )}

      <Button
        variant="outline"
        size="lg"
        className="mt-3 w-full gap-2"
        onClick={handleCheckStatus}
        disabled={checking}
      >
        {checking ? <Loader2 className="size-4 animate-spin" /> : <RefreshCw className="size-4" />}
        {t.checkStatus}
      </Button>

      <Button
        variant={failed ? 'default' : 'ghost'}
        size="lg"
        className={failed ? 'mt-2 w-full gap-2' : 'mt-2 w-full gap-2 text-muted-foreground'}
        onClick={() => router.push(lp('/checkout'))}
      >
        <ArrowLeft className="size-4" /> {t.backToCheckout}
      </Button>

      <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-xs text-muted-foreground">
        <ShieldCheck className="size-3.5" /> {t.gatewayNote}
      </p>
    </div>
  )
}
