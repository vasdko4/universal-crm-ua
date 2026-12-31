import { requireWritePermission } from '@/lib/session'
import { getActiveDeliveryMethods } from '@/lib/shop/queries'
import { OrderBuilder } from '@/components/orders/order-builder'

export const dynamic = 'force-dynamic'

export default async function NewOrderPage() {
  await requireWritePermission('orders')
  const methods = await getActiveDeliveryMethods()
  return <OrderBuilder deliveryCodes={methods.map((m) => m.code)} />
}
