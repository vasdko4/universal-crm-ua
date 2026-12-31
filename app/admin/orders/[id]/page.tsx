import { notFound } from 'next/navigation'
import { requirePermission } from '@/lib/session'
import { getOrder } from '@/app/actions/orders'
import { getDefaultTtnPayer } from '@/app/actions/ttn'
import { OrderDetail } from '@/components/orders/order-detail'
import { parsePositiveInt } from '@/lib/api/helpers'

export const dynamic = 'force-dynamic'

export default async function OrderDetailPage(props: { params: Promise<{ id: string }> }) {
  await requirePermission('orders')
  const { id } = await props.params
  const idNum = parsePositiveInt(id)
  if (idNum == null) notFound()
  const data = await getOrder(idNum)
  const defaultPayer = await getDefaultTtnPayer(data?.order)
  if (!data) notFound()
  return (
    <OrderDetail
      order={data.order}
      defaultPayer={defaultPayer}
      items={data.items}
      history={data.history}
      receipt={data.receipt}
      refundReceipts={data.refundReceipts}
      productSlugs={data.productSlugs}
    />
  )
}
