import { requirePermission } from '@/lib/session'
import { getModalAds } from '@/app/actions/modal-ads'
import { ModalAdsManager } from '@/components/modal-ads/modal-ads-manager'
import { getStoreSettingsInternal } from '@/lib/store-settings'
import { getTemplate } from '@/lib/shop/templates'
import { parsePage } from '@/lib/api/helpers'
import { redirectPastLastPage } from '@/lib/api/last-page'

export default async function ModalAdsPage(props: {
  searchParams: Promise<{ q?: string; status?: string; page?: string }>
}) {
  await requirePermission('modal_ads')
  const sp = await props.searchParams
  const search = sp.q ?? ''
  const status = (sp.status as 'all' | 'active' | 'inactive') ?? 'all'
  const page = parsePage(sp.page)

  const [data, settings] = await Promise.all([getModalAds({ search, status, page }), getStoreSettingsInternal()])
  redirectPastLastPage('/admin/modal-ads', sp, data.page, data.totalPages)

  return <ModalAdsManager data={data} search={search} status={status} template={getTemplate(settings.activeTemplate).id} />
}
