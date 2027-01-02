import { db, pool } from '@/lib/db'
import { payments, paymentEvents, orders, orderHistory } from '@/lib/db/schema'
import { desc, eq } from 'drizzle-orm'
import { cancelRefundedUnshipped, finalizePaidOrder, restoreStockOnce } from '@/lib/shop/order-fulfillment'
import { reopenCartOfUnpaidOrder } from '@/lib/orders/left-cart'
import { reportError } from '@/lib/server-errors'
import { extractGatewayReceiptUrl } from '@/lib/payments/receipt'
import { classifyWebhookRefund } from '@/lib/payments/refund'

/**
 * Applies a verified gateway status update to the payment record and the linked
 * storefront order (matched by orderReference === orders.orderNumber).
 *
 * This is the single source of truth used by both webhook routes so the order's
 * paymentStatus stays in sync with the gateway. Safe to call repeatedly
 * (idempotent for the "paid" terminal state).
 */
export async function settlePayment(
  orderReference: string,
  reportedStatus: string,
  opts: {
    eventType?: string
    message?: string
    amount?: number
    /** ISO code the gateway charged in; not checked when it is not reported. */
    currency?: string
    refundedAmount?: number
    raw?: unknown
  } = {},
): Promise<{ ok: boolean; matchedPayment: boolean; matchedOrder: boolean }> {
  const [payment] = await db
    .select()
    .from(payments)
    .where(eq(payments.orderReference, orderReference))
    .orderBy(desc(payments.createdAt))
    .limit(1)

  const [order] = await db
    .select()
    .from(orders)
    .where(eq(orders.orderNumber, orderReference))
    .limit(1)

  // Both the payment and a partial refund of it were missed: record them in order.
  if (
    reportedStatus === 'refunded' &&
    order?.paymentStatus === 'unpaid' &&
    order.status !== 'cancelled' &&
    opts.refundedAmount != null &&
    classifyWebhookRefund(Number(order.total), opts.refundedAmount) === 'partially_refunded'
  ) {
    await settlePayment(orderReference, 'paid', { ...opts, refundedAmount: undefined })
    const [paid] = await db.select({ s: orders.paymentStatus }).from(orders).where(eq(orders.id, order.id))
    if (paid?.s === 'unpaid') return { ok: true, matchedPayment: Boolean(payment), matchedOrder: true }
    return settlePayment(orderReference, 'refunded', opts)
  }

  // The invoice was voided before the shop ever saw it paid: nothing was sold,
  // so there is no stock to return. Close the order like any unpaid one.
  const voidedUnpaid =
    reportedStatus === 'refunded' &&
    order?.status === 'pending_payment' &&
    order.paymentStatus === 'unpaid' &&
    payment?.status !== 'paid' &&
    classifyWebhookRefund(Number(order.total), opts.refundedAmount ?? opts.amount) === 'refunded'
  const status = voidedUnpaid ? 'expired' : reportedStatus

  // A late Approved after the merchant already refunded must not flip the
  // order back to paid or run fulfillment (WayForPay retries Service URL).
  const alreadyRefunded =
    payment?.status === 'refunded' ||
    payment?.status === 'partially_refunded' ||
    order?.paymentStatus === 'refunded'
  if (alreadyRefunded && status === 'paid') {
    if (payment) {
      await db
        .insert(paymentEvents)
        .values({
          paymentId: payment.id,
          type: opts.eventType ?? 'webhook',
          status: 'ignored_paid_after_refund',
          amount: opts.amount != null ? opts.amount.toFixed(2) : null,
          message: 'Поздний paid после возврата — заказ и платёж не тронуты',
          payload: (opts.raw as object) ?? null,
        })
        .catch(() => {})
    }
    return { ok: true, matchedPayment: Boolean(payment), matchedOrder: Boolean(order) }
  }

  // A late Approved after the order was already cancelled (the expire-pending
  // job won the race) must not resurrect it as paid or run fulfillment and
  // conversions (WayForPay retries Service URL).
  if (order?.status === 'cancelled' && status === 'paid') {
    if (payment) {
      await db
        .insert(paymentEvents)
        .values({
          paymentId: payment.id,
          type: opts.eventType ?? 'webhook',
          status: 'ignored_paid_after_cancel',
          amount: opts.amount != null ? opts.amount.toFixed(2) : null,
          message: 'Поздний paid после отмены — заказ и платёж не тронуты',
          payload: (opts.raw as object) ?? null,
        })
        .catch(() => {})
    }
    // The shopper's money arrived for an order nobody will ship: tell the
    // staff. An order paid BEFORE the cancel is a known case, not news.
    if (order.paymentStatus !== 'paid') await flagPaidAfterCancel(order.id, opts.amount)
    return { ok: true, matchedPayment: Boolean(payment), matchedOrder: Boolean(order) }
  }

  // 100 USD must not close a 100 UAH order.
  const expectedCurrency = payment?.currency ?? order?.currency ?? 'UAH'
  if (status === 'paid' && opts.currency && opts.currency !== expectedCurrency) {
    const message = `Оплата отклонена: валюта шлюза ${opts.currency}, ожидалась ${expectedCurrency}`
    if (payment) {
      await db
        .insert(paymentEvents)
        .values({
          paymentId: payment.id,
          type: opts.eventType ?? 'webhook',
          status: 'currency_mismatch',
          amount: opts.amount != null ? opts.amount.toFixed(2) : null,
          message,
          payload: (opts.raw as object) ?? null,
        })
        .catch(() => {})
    }
    if (order) {
      await db
        .insert(orderHistory)
        .values({ orderId: order.id, type: 'payment', message, actor: 'Платёжный шлюз' })
        .catch(() => {})
    }
    return { ok: true, matchedPayment: Boolean(payment), matchedOrder: Boolean(order) }
  }

  // A signed/authoritative `paid` must report a finite amount that covers
  // the order total. Missing amounts fail closed (FIX-08) — otherwise a
  // truncated webhook could mark the order paid without a sum.
  if (status === 'paid' && order) {
    const expected = Number(order.total)
    const paid = opts.amount
    if (paid == null || !Number.isFinite(paid) || paid + 0.001 < expected) {
      if (payment) {
        await db
          .insert(paymentEvents)
          .values({
            paymentId: payment.id,
            type: opts.eventType ?? 'webhook',
            status: 'amount_mismatch',
            amount: paid != null && Number.isFinite(paid) ? paid.toFixed(2) : null,
            message:
              paid != null && Number.isFinite(paid)
                ? `Сумма шлюза ${paid.toFixed(2)} меньше итога заказа ${expected.toFixed(2)} — заказ не отмечен оплаченным`
                : `Шлюз не передал сумму оплаты — заказ не отмечен оплаченным (итог ${expected.toFixed(2)})`,
            payload: (opts.raw as object) ?? null,
          })
          .catch(() => {})
      }
      await db
        .insert(orderHistory)
        .values({
          orderId: order.id,
          type: 'payment',
          message:
            paid != null && Number.isFinite(paid)
              ? `Оплата отклонена: сумма шлюза ${paid.toFixed(2)} < ${expected.toFixed(2)}`
              : `Оплата отклонена: шлюз не передал сумму (итог ${expected.toFixed(2)})`,
          actor: 'Платёжный шлюз',
        })
        .catch(() => {})
      return { ok: true, matchedPayment: Boolean(payment), matchedOrder: true }
    }
  }

  const incomingTerminal = status === 'paid' || status === 'refunded'
  const paymentTerminal =
    payment != null &&
    (payment.status === 'paid' ||
      payment.status === 'refunded' ||
      payment.status === 'partially_refunded')
  const orderTerminal =
    order != null && (order.paymentStatus === 'paid' || order.paymentStatus === 'refunded')
  // A late Pending / Declined / RefundInProcessing must not pull a paid or
  // refunded payment/order back to unpaid. Webhooks and admin refresh both
  // land here.
  if (!incomingTerminal && (paymentTerminal || orderTerminal)) {
    if (payment) {
      await db
        .insert(paymentEvents)
        .values({
          paymentId: payment.id,
          type: opts.eventType ?? 'webhook',
          status: `ignored_${status}`,
          amount: opts.amount != null ? opts.amount.toFixed(2) : null,
          message: `Пропущен нетерминальный статус «${status}» — платёж уже ${payment.status}`,
          payload: (opts.raw as object) ?? null,
        })
        .catch(() => {})
    }
    return { ok: true, matchedPayment: Boolean(payment), matchedOrder: Boolean(order) }
  }

  let matchedPayment = false
  if (payment) {
    matchedPayment = true
    // Do not downgrade a fully refunded payment back to paid/pending.
    // Partial refunds are covered by the non-terminal guard above; a later
    // `refunded` webhook is allowed through so the cabinet can complete it.
    const keepRefunded = payment.status === 'refunded' && status !== 'refunded'
    // If the gateway's status/webhook payload happens to include a real
    // fiscal receipt URL (only WayForPay/Monobank accounts with
    // fiscalization enabled do), capture it once so the order's receipt can
    // link to it instead of the non-fiscal fallback.
    const receiptUrl = payment.receiptUrl ?? extractGatewayReceiptUrl(payment.gatewayCode, opts.raw)
    // Incoming `refunded` is classified below (full vs partial). Do not stamp
    // the payment as fully refunded here or the partial UPDATE will miss it.
    const nextPaymentStatus = keepRefunded
      ? 'refunded'
      : status === 'refunded'
        ? payment.status
        : status
    await db
      .update(payments)
      .set({
        status: nextPaymentStatus,
        receiptUrl: receiptUrl ?? payment.receiptUrl,
        updatedAt: new Date(),
      })
      .where(eq(payments.id, payment.id))
    await db.insert(paymentEvents).values({
      paymentId: payment.id,
      type: opts.eventType ?? 'webhook',
      status,
      amount: opts.amount != null ? opts.amount.toFixed(2) : null,
      message: opts.message ?? `Колбэк шлюза: ${status}`,
      payload: (opts.raw as object) ?? null,
    })
  }

  // LiqPay test keys answer `sandbox`: the order goes through, but no money
  // came, so no fiscal receipt and no conversions.
  const isSandbox = (opts.raw as { status?: unknown } | undefined)?.status === 'sandbox'

  const refundKind =
    status === 'refunded'
      ? classifyWebhookRefund(Number(payment?.amount ?? order?.total), opts.refundedAmount ?? opts.amount)
      : null
  if (payment && refundKind) {
    await recordGatewayRefund(payment.id, refundKind, Number(opts.refundedAmount ?? opts.amount))
  }

  let matchedOrder = false
  if (order) {
    matchedOrder = true
    const paymentStatus =
      status === 'paid'
        ? 'paid'
        : // A repeated callback about an earlier part must not reopen a full refund.
          refundKind === 'partially_refunded' && order.paymentStatus !== 'refunded'
          ? 'partially_refunded'
          : status === 'refunded'
            ? 'refunded'
            : 'unpaid'
    // Atomic unpaid -> paid claim: the `order` row above is a stale snapshot,
    // so two overlapping `paid` callbacks would both see `unpaid` and both
    // fire the conversions below. Only the caller whose UPDATE actually flips
    // payment_status from 'unpaid' to 'paid' may fire them — the loser's
    // UPDATE matches zero rows (READ COMMITTED sees the winner's commit), so
    // it writes no history and fires no conversion. Sequential retries stay
    // safe: a stale snapshot that already reads 'paid' never enters here.
    // A 'paid' after a partial refund is deliberately NOT claimed: that is a
    // duplicate/late webhook for an already-paid invoice, not a new payment.
    let claimedPaidTransition = false
    if (order.paymentStatus !== paymentStatus) {
      if (status === 'paid') {
        const claimed = await pool.query(
          `UPDATE orders SET payment_status = 'paid', updated_at = NOW()
            WHERE id = $1 AND payment_status = 'unpaid' AND status <> 'cancelled'
            RETURNING id`,
          [order.id],
        )
        claimedPaidTransition = (claimed.rowCount ?? 0) > 0
        if (!claimedPaidTransition) {
          // Cancelled between our read and this write.
          const { rows } = await pool.query(
            `SELECT 1 FROM orders WHERE id = $1 AND status = 'cancelled' AND payment_status = 'unpaid'`,
            [order.id],
          )
          if (rows.length > 0) {
            await flagPaidAfterCancel(order.id, opts.amount)
            return { ok: true, matchedPayment, matchedOrder }
          }
        }
      } else {
        await db
          .update(orders)
          .set({ paymentStatus, updatedAt: new Date() })
          .where(eq(orders.id, order.id))
      }
      if (status !== 'paid' || claimedPaidTransition) {
        await db.insert(orderHistory).values({
          orderId: order.id,
          type: 'payment',
          message:
            status === 'paid'
              ? isSandbox
                ? '⚠ Тестовая оплата LiqPay (ключи sandbox): реальных денег нет'
                : 'Оплата получена (онлайн-шлюз)'
              : refundKind === 'partially_refunded'
                ? 'Частичный возврат (онлайн-шлюз) — склад не восстановлен'
                : status === 'refunded'
                  ? 'Средства возвращены (онлайн-шлюз)'
                  : `Статус оплаты обновлён: ${status}`,
          actor: 'Платёжный шлюз',
        })
      }
    }
    // On confirmed payment, promote a pending online order to a real order
    // (decrement stock, record promo usage, analytics). Idempotent.
    //
    // `firePaidEffects` picks the one caller that sends GA4 / fiscal receipt
    // / Ads. For a pending order that is whoever promotes it, NOT whoever won
    // the payment_status claim: the claim commits before finalizePaidOrder,
    // so if finalize throws, the gateway's retry finds the order already
    // `paid` and would skip the effects forever. An order that was never
    // pending has nothing to promote, so there the claim decides.
    let firePaidEffects = false
    if (status === 'paid') {
      try {
        const promoted = (await finalizePaidOrder(orderReference)) != null
        firePaidEffects = !isSandbox && (promoted || (claimedPaidTransition && order.status !== 'pending_payment'))
      } catch (e) {
        // The payment is already recorded as paid above; a finalize failure
        // leaves the order stuck in pending_payment, so alert the admin —
        // but still rethrow so the gateway retries (the webhook answers 500).
        await reportError('payments.settle-finalize', e, {
          alertAdmin: true,
          context: { reason: `finalize failed for ${orderReference}` },
        })
        throw e
      }
      // Server-side GA4 purchase (Measurement Protocol): the browser pixel
      // can be blocked by ad blockers, so a confirmed payment resends the
      // purchase from the server. Best-effort and never throws — it must not
      // affect settlement. Gated by firePaidEffects, so concurrent webhook
      // retries do not resend.
      if (firePaidEffects) {
        const { reportGa4Purchase } = await import('@/lib/analytics/ga4')
        await reportGa4Purchase(orderReference)
      }
    }
    // Google Ads server-side conversion duplicate: gated by firePaidEffects —
    // the stale `order` snapshot cannot double-fire it for overlapping
    // callbacks.
    // Every paid path routes through settlePayment (webhooks, status
    // checks, manual test-mode marks), so this is the single hook point.
    // Best-effort: uploadOfflineConversion reports failures internally and
    // never throws, so an Ads outage can never break settlement.
    // Checkbox ПРРО fiscal receipt: only the firePaidEffects caller
    // issues it, and fiscalizeOrder is idempotent via
    // the stored receipt UUID. Runs after the response: opening a shift and
    // waiting for the signature can take 20s+, longer than a gateway waits.
    // A failed receipt is retried by the expire-pending cron.
    if (firePaidEffects) {
      const { queueFiscalReceipt } = await import('@/lib/checkbox-queue')
      await queueFiscalReceipt(order.id)
    }
    if (firePaidEffects) {
      const { uploadOfflineConversion } = await import('@/lib/ads/offline-conversions')
      await uploadOfflineConversion({
        orderNumber: orderReference,
        value: Number(order.total),
        currency: order.currency ?? 'UAH',
        email: order.customerEmail,
        phone: order.customerPhone,
      })
    }
    // Declined / expired invoices should leave the admin list, not hang as
    // pending_payment forever (FIX-07).
    if ((status === 'failed' || status === 'expired') && order.status === 'pending_payment') {
      const cancelled = await pool.query(
        `UPDATE orders SET status = 'cancelled', updated_at = NOW()
          WHERE id = $1 AND status = 'pending_payment' AND payment_status = 'unpaid'`,
        [order.id],
      )
      // 3.4.109: a failed/expired invoice voids the unpaid order — free
      // the promo slot its reservation held so the code can be reused.
      // releasePromotionUsageForOrder also releases still-active
      // reservations (the order never reached the ledger).
      if ((cancelled.rowCount ?? 0) > 0) {
        const { releasePromotionUsageForOrder } = await import('@/lib/shop/promo-usage')
        await releasePromotionUsageForOrder(orderReference)
        await reopenCartOfUnpaidOrder(orderReference)
      }
    }
    // A refund initiated in the gateway cabinet (or a chargeback) never
    // goes through refundPayment. Full refunds restore stock once; partial
    // ones only record the amount (FIX-05). A cancelled order still gets its
    // payment row updated; its stock and promo slot were already released by
    // the cancel, so only those two steps are skipped.
    if (status === 'refunded') {
      const releaseGoods = order.status !== 'cancelled'
      if (payment) {
        if (refundKind !== 'partially_refunded' && releaseGoods) {
          await restoreStockOnce(order.id)
          // BUGFIX: a full refund from the gateway cabinet voids the sale —
          // free the promo-code slot just like the admin refund path does.
          // Partial refunds keep the usage.
          const { releasePromotionUsageForOrder } = await import('@/lib/shop/promo-usage')
          const { released } = await releasePromotionUsageForOrder(orderReference)
          if (released.length > 0) {
            await pool.query(
              `INSERT INTO order_history (order_id, type, message, actor) VALUES ($1, 'note', $2, $3)`,
              [
                order.id,
                `Использование промокода освобождено (полный возврат): ${released.map((r) => r.promoCode ?? `#${r.promotionId}`).join(', ')}`,
                'Платёжный шлюз',
              ],
            )
          }
        }
      } else if (releaseGoods) {
        await restoreStockOnce(order.id)
      }
      if (refundKind !== 'partially_refunded') await cancelRefundedUnshipped(order.id, 'Платёжный шлюз')
      const { queueRefundReceipts } = await import('@/lib/checkbox-queue')
      await queueRefundReceipts(order.id)
    }
  }

  return { ok: matchedPayment || matchedOrder, matchedPayment, matchedOrder }
}

/** Ledger side of a refund the gateway reported; also covers invoices without an order. */
async function recordGatewayRefund(
  paymentId: number,
  kind: 'refunded' | 'partially_refunded',
  reported: number,
): Promise<void> {
  if (kind === 'partially_refunded') {
    await pool.query(
      `UPDATE payments
          SET refunded_amount = GREATEST(refunded_amount, $2),
              status = 'partially_refunded',
              updated_at = NOW()
        WHERE id = $1 AND status IN ('paid', 'partially_refunded')`,
      [paymentId, reported.toFixed(2)],
    )
    return
  }
  // The whole sum is back, so a reserve waiting for confirmation is settled too.
  await pool.query(
    `UPDATE payments
        SET refunded_amount = amount,
            status = 'refunded',
            pending_refund_amount = 0,
            pending_refund_at = NULL,
            updated_at = NOW()
      WHERE id = $1 AND refunded_amount < amount`,
    [paymentId],
  )
}

/**
 * Records a payment that landed on a cancelled order and alerts the admin.
 * The pay page polls the gateway, so the same payment is seen many times:
 * the history row doubles as the "already alerted" marker.
 */
async function flagPaidAfterCancel(orderId: number, amount?: number): Promise<void> {
  const sum = amount != null && Number.isFinite(amount) ? ` (${amount.toFixed(2)})` : ''
  const message = `⚠ Получена оплата${sum} по отменённому заказу. Проверьте платёж в кабинете шлюза: верните деньги или оформите заказ заново.`
  try {
    const inserted = await pool.query(
      `INSERT INTO order_history (order_id, type, message, actor)
       SELECT $1::int, 'payment', $2::text, 'Платёжный шлюз'
        WHERE NOT EXISTS (
          SELECT 1 FROM order_history WHERE order_id = $1::int AND type = 'payment' AND message = $2::text
        )
       RETURNING id`,
      [orderId, message],
    )
    if (!inserted.rowCount) return
  } catch (e) {
    // Losing the history row must not lose the alert as well.
    console.error('[settle] paid-after-cancel history failed:', (e as Error).message)
  }
  await reportError('payments.paid-after-cancel', new Error('payment received for a cancelled order'), {
    alertAdmin: true,
    context: { orderId },
  })
}
