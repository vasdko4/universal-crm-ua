import { getFestiveAdmin } from '@/app/actions/festive'
import { FestiveSettings } from '@/components/modal-ads/festive-settings'
import { requirePermission } from '@/lib/session'
import { kyivToday } from '@/lib/shop/festive-calendar'
import { getTemplate } from '@/lib/shop/templates'
import { getStoreSettingsInternal } from '@/lib/store-settings'
import '@/app/(shop)/wheel.css'
import '@/app/(shop)/popup-motion.css'
import '@/app/(shop)/festive.css'
import '@/app/(shop)/games.css'

export default async function FestivePage() {
  await requirePermission('modal_ads')
  const [data, settings] = await Promise.all([getFestiveAdmin(), getStoreSettingsInternal()])
  return <FestiveSettings data={data} template={getTemplate(settings.activeTemplate).id} today={kyivToday(new Date())} />
}
