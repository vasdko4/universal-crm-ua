import { requirePermission } from '@/lib/session'
import { listMedia } from '@/lib/media'
import { MediaManager } from '@/components/media/media-manager'

export const dynamic = 'force-dynamic'

export default async function MediaPage() {
  await requirePermission('products')
  const items = await listMedia('')
  return <MediaManager initial={items} />
}
