import { getPages } from '@/app/actions/pages'
import { PagesManager } from '@/components/pages/pages-manager'
import { requirePermission } from '@/lib/session'
import { parsePage } from '@/lib/api/helpers'
import { redirectPastLastPage } from '@/lib/api/last-page'

export const dynamic = 'force-dynamic'

export default async function PagesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; page?: string }>
}) {
  await requirePermission('pages')
  const sp = await searchParams
  const data = await getPages({
    search: sp.q ?? '',
    status: (sp.status as 'all' | 'draft' | 'published') ?? 'all',
    page: parsePage(sp.page),
  })
  redirectPastLastPage('/admin/pages', sp, data.page, data.totalPages)

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 md:px-8">
      <PagesManager initialData={data} />
    </div>
  )
}
