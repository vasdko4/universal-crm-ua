import { requirePermission } from '@/lib/session'
import { getStoreSettingsInternal, getStoreSettingsOrNull, stripSecrets } from '@/lib/store-settings'
import { SettingsManager } from '@/components/settings/settings-manager'

export const dynamic = 'force-dynamic'

export default async function SettingsPage() {
  await requirePermission('settings')
  // Older rows without later columns are filled in by the normalizer. An
  // unreadable row must not open as a form with defaults: saving it would
  // overwrite the real settings.
  if (!(await getStoreSettingsOrNull())) throw new Error('Store settings are unreadable')
  // Secrets stay off the wire; writeStoreSettings keeps previous values on blank.
  const settings = stripSecrets(await getStoreSettingsInternal())
  return <SettingsManager initial={settings} />
}
