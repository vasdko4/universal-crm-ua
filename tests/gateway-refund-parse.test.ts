import { describe, expect, it } from 'vitest'
import { monoRefundedAmount, reconcilePendingRefund } from '@/lib/payments/clients'

describe('monoRefundedAmount', () => {
  it('sums only the refunds that were carried out', () => {
    expect(monoRefundedAmount([{ status: 'success', amount: 3000 }, { status: 'processing', amount: 500 }, { status: 'success', amount: 50 }])).toBe(30.5)
    expect(monoRefundedAmount([])).toBeUndefined()
    expect(monoRefundedAmount(undefined)).toBeUndefined()
  })
})

describe('reconcilePendingRefund with a reported sum', () => {
  const base = { gatewayStatus: 'refunded', pendingAmount: 30, alreadyRefunded: 20, total: 100 }
  it('trusts the sum over the status', () => {
    expect(reconcilePendingRefund({ ...base, gatewayRefunded: 50 }).outcome).toBe('finalized')
    expect(reconcilePendingRefund({ ...base, gatewayRefunded: 20 }).outcome).toBe('cleared')
    expect(reconcilePendingRefund({ ...base, gatewayRefunded: 35 }).outcome).toBe('unknown')
  })
})
