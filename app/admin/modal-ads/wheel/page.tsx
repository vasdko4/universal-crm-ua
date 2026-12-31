import { getWheelAdmin } from '@/app/actions/wheel'
import { WheelSettings } from '@/components/modal-ads/wheel-settings'
import { requirePermission } from '@/lib/session'
import { getTemplate } from '@/lib/shop/templates'
import { getStoreSettingsInternal } from '@/lib/store-settings'
import '@/app/(shop)/wheel.css'
import '@/app/(shop)/popup-motion.css'

export default async function WheelPage() {
  await requirePermission('modal_ads')
  const [data, settings] = await Promise.all([getWheelAdmin(), getStoreSettingsInternal()])
  return <WheelSettings data={data} template={getTemplate(settings.activeTemplate).id} />
}
