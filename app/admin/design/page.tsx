import { getDesignAdmin } from '@/app/actions/design'
import { DesignEditor } from '@/components/design/editor'
import { requirePermission } from '@/lib/session'

export default async function DesignPage() {
  await requirePermission('design')
  return <DesignEditor data={await getDesignAdmin()} />
}
