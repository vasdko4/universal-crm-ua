import { requirePermission } from '@/lib/session'
import { getMedia } from '@/app/actions/media'
import { MediaManager } from '@/components/media/media-manager'

export const dynamic = 'force-dynamic'

export default async function MediaPage() {
  await requirePermission('products')
  const { items, hasMore } = await getMedia()
  return <MediaManager initial={items} initialHasMore={hasMore} />
}
