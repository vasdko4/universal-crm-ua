import { notFound } from 'next/navigation'
import { getPromotionById, getTargetOptions } from '@/app/actions/promotions'
import { PromotionForm } from '@/components/promotions/promotion-form'
import { requireWritePermission } from '@/lib/session'

export const dynamic = 'force-dynamic'

export default async function EditPromotionPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  await requireWritePermission('promotions')
  const { id } = await params
  const promotionId = Number(id)
  if (!Number.isInteger(promotionId) || promotionId <= 0) notFound()

  const promotion = await getPromotionById(promotionId)
  if (!promotion) notFound()
  const options = await getTargetOptions((promotion.targetProductIds as number[] | null) ?? [])

  return (
    <PromotionForm
      groups={options.groups}
      products={options.products}
      promotion={promotion}
    />
  )
}
