import { describe, expect, it, vi } from 'vitest'

vi.mock('@/lib/db', () => ({
  db: { select: () => ({ from: () => ({ where: () => ({ limit: async () => [] }) }) }) },
}))
vi.mock('@/lib/seo', () => ({ getPublicSiteUrl: async () => '' }))
vi.mock('@/lib/store-settings', () => ({ getStoreSettingsInternal: async () => ({ storeName: 'Shop' }) }))

describe('order receipt of a shop without a domain', () => {
  it('has no QR code instead of failing the whole order page', async () => {
    const { buildOrderReceipt } = await import('@/lib/receipts/build-receipt')
    const receipt = await buildOrderReceipt({ id: 1, orderNumber: 'A-1' } as never, [])
    expect(receipt).toMatchObject({ qrDataUrl: null, isFiscal: false })
  })
})
