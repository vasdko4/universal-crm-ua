'use client'

import { useEffect, useState } from 'react'
import { useAdminTransition } from '@/lib/hooks/use-admin-transition'
import { toast } from '@/lib/admin-toast'
import { Eye, EyeOff, HardDrive, Loader2, PlugZap, UploadCloud } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type { StoreSettingsData } from '@/app/actions/settings-store'
import {
  deleteUnusedLocalPhotos,
  getLocalPhotosInfo,
  getUnusedLocalPhotosInfo,
  migrateLocalPhotosToS3,
  testStorageConnection,
} from '@/app/actions/storage'
import { useAdminI18n } from '@/lib/i18n/admin/context'
import { SecretClear } from './secret-clear'
import type { SectionProps } from './settings-types'

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`
  return `${(bytes / 1024 / 1024 / 1024).toFixed(2)} GB`
}

export function StorageSection({ data, setData, t }: SectionProps) {
  const { canWrite } = useAdminI18n()
  const canEdit = canWrite('settings')
  const s = data.storage
  const set = (patch: Partial<StoreSettingsData['storage']>) =>
    setData((d) => ({ ...d, storage: { ...d.storage, ...patch } }))
  const [showSecret, setShowSecret] = useState(false)
  const [testing, startTest] = useAdminTransition()
  const [migrating, startMigrate] = useAdminTransition()
  const [localInfo, setLocalInfo] = useState<{ count: number; bytes: number } | null>(null)
  const [unusedInfo, setUnusedInfo] = useState<{ used: number; unused: number; unusedBytes: number } | null>(null)
  const [cleaning, startCleanup] = useAdminTransition()
  const [cleanupProgress, setCleanupProgress] = useState<{ done: number; total: number } | null>(null)

  useEffect(() => {
    // Counting needs the right to change settings, like the buttons below.
    if (!canEdit) return
    let cancelled = false
    getLocalPhotosInfo()
      .then((info) => {
        if (!cancelled) setLocalInfo(info)
      })
      .catch(() => {})
    getUnusedLocalPhotosInfo()
      .then((info) => {
        if (!cancelled) setUnusedInfo(info)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [canEdit])

  function testConnection() {
    startTest(async () => {
      try {
        const res = await testStorageConnection(s)
        if (res.ok) toast.success(t.storageTestOk)
        else toast.error(res.error || t.storageTestError)
      } catch {
        toast.error(t.storageTestError)
      }
    })
  }

  const [migrateProgress, setMigrateProgress] = useState<{ done: number; total: number } | null>(null)

  function migrate() {
    startMigrate(async () => {
      let offset = 0
      let copied = 0
      try {
        for (;;) {
          const res = await migrateLocalPhotosToS3(offset)
          if (!res.ok) {
            toast.error(res.error || t.storageMigrateError)
            return
          }
          copied += res.copied ?? 0
          offset = res.nextOffset ?? offset
          setMigrateProgress({ done: offset, total: res.total ?? offset })
          if (res.done) {
            toast.success(
              t.storageMigrateDone
                .replace('{{copied}}', String(copied))
                .replace('{{rewritten}}', String(res.rewritten ?? 0)),
              { duration: 8000 },
            )
            return
          }
        }
      } catch {
        toast.error(t.storageMigrateError)
      } finally {
        setMigrateProgress(null)
      }
    })
  }

  function cleanup() {
    if (!unusedInfo || unusedInfo.unused === 0) return
    const question = t.storageCleanupConfirm
      .replace('{{count}}', String(unusedInfo.unused))
      .replace('{{size}}', formatBytes(unusedInfo.unusedBytes))
    if (!window.confirm(question)) return
    startCleanup(async () => {
      let skip = 0
      let deleted = 0
      try {
        for (;;) {
          const res = await deleteUnusedLocalPhotos(skip)
          deleted += res.deleted
          skip = res.skip
          setCleanupProgress({ done: deleted, total: deleted + skip + res.remaining })
          if (res.remaining === 0) break
        }
        toast.success(t.storageCleanupDone.replace('{{count}}', String(deleted)), { duration: 8000 })
        setUnusedInfo(await getUnusedLocalPhotosInfo())
        setLocalInfo(await getLocalPhotosInfo())
      } catch {
        toast.error(t.storageCleanupError)
      } finally {
        setCleanupProgress(null)
      }
    })
  }

  return (
    <div className="flex max-w-xl flex-col gap-5">
      <div>
        <h2 className="flex items-center gap-2 text-base font-semibold text-foreground">
          <HardDrive className="size-4" />
          {t.storageTitle}
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{t.storageDesc}</p>
      </div>

      <div className="flex flex-col gap-2">
        <Label>{t.storageDriverLabel}</Label>
        <Select
          value={s.driver}
          onValueChange={(v) => set({ driver: v === 's3' ? 's3' : 'local' })}
          disabled={!canEdit}
        >
          <SelectTrigger aria-label={t.storageDriverLabel}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="local">{t.storageDriverLocal}</SelectItem>
            <SelectItem value="s3">{t.storageDriverS3}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {s.driver === 's3' && (
        <>
          <div className="flex flex-col gap-2">
            <Label htmlFor="storage-tab-storageEndpointLabel">{t.storageEndpointLabel}</Label>
            <Input id="storage-tab-storageEndpointLabel"
              value={s.endpoint}
              onChange={(e) => set({ endpoint: e.target.value })}
              placeholder="https://<account-id>.r2.cloudflarestorage.com"
              disabled={!canEdit}
              autoComplete="off"
            />
            <p className="text-xs text-muted-foreground">{t.storageEndpointHint}</p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="storage-tab-storageBucketLabel">{t.storageBucketLabel}</Label>
              <Input id="storage-tab-storageBucketLabel"
                value={s.bucket}
                onChange={(e) => set({ bucket: e.target.value })}
                placeholder="powerfox-photos"
                disabled={!canEdit}
                autoComplete="off"
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="storage-tab-storageRegionLabel">{t.storageRegionLabel}</Label>
              <Input id="storage-tab-storageRegionLabel"
                value={s.region}
                onChange={(e) => set({ region: e.target.value })}
                placeholder="auto"
                disabled={!canEdit}
                autoComplete="off"
              />
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="storage-tab-storageAccessKeyLabel">{t.storageAccessKeyLabel}</Label>
            <Input id="storage-tab-storageAccessKeyLabel"
              value={s.accessKeyId}
              onChange={(e) => set({ accessKeyId: e.target.value })}
              disabled={!canEdit}
              autoComplete="off"
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="storage-secret">{t.storageSecretKeyLabel}</Label>
            <div className="relative">
              <Input
                id="storage-secret"
                type={showSecret ? 'text' : 'password'}
                value={s.secretAccessKey}
                onChange={(e) => set({ secretAccessKey: e.target.value })}
                disabled={!canEdit}
                autoComplete="new-password"
                className="pr-10"
              />
              <button
                type="button"
                onClick={() => setShowSecret((v) => !v)}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                aria-label={showSecret ? t.hideSecretAria : t.showSecretAria}
              >
                {showSecret ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
            <p className="text-xs text-muted-foreground">{t.storageSecretHint}</p>
            <SecretClear value={s.secretAccessKey} onChange={(secretAccessKey) => set({ secretAccessKey })} disabled={!canEdit} />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="storage-tab-storagePublicUrlLabel">{t.storagePublicUrlLabel}</Label>
            <Input id="storage-tab-storagePublicUrlLabel"
              value={s.publicUrl}
              onChange={(e) => set({ publicUrl: e.target.value })}
              placeholder="https://img.example.com"
              disabled={!canEdit}
              autoComplete="off"
            />
            <p className="text-xs text-muted-foreground">{t.storagePublicUrlHint}</p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" onClick={testConnection} disabled={testing || !canEdit}>
              {testing ? <Loader2 className="size-4 animate-spin" /> : <PlugZap className="size-4" />}
              {testing ? t.storageTesting : t.storageTestButton}
            </Button>
            <Button type="button" variant="outline" onClick={migrate} disabled={migrating || !canEdit}>
              {migrating ? <Loader2 className="size-4 animate-spin" /> : <UploadCloud className="size-4" />}
              {migrating
                ? migrateProgress
                  ? `${t.storageMigrating} ${migrateProgress.done}/${migrateProgress.total}`
                  : t.storageMigrating
                : t.storageMigrateButton}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">{t.storageSaveFirstHint}</p>
        </>
      )}

      {localInfo && (
        <p className="text-sm text-muted-foreground">
          {t.storageLocalInfo
            .replace('{{count}}', String(localInfo.count))
            .replace('{{size}}', formatBytes(localInfo.bytes))}
        </p>
      )}

      {unusedInfo && (
        <div className="flex flex-col gap-2">
          <p className="text-sm text-muted-foreground">
            {t.storageCleanupInfo
              .replace('{{count}}', String(unusedInfo.unused))
              .replace('{{size}}', formatBytes(unusedInfo.unusedBytes))
              .replace('{{used}}', String(unusedInfo.used))}
          </p>
          <div>
            <Button
              type="button"
              variant="outline"
              onClick={cleanup}
              disabled={cleaning || !canEdit || unusedInfo.unused === 0}
            >
              {cleaning ? <Loader2 className="size-4 animate-spin" /> : <HardDrive className="size-4" />}
              {cleaning && cleanupProgress
                ? `${t.storageCleanupButton} ${cleanupProgress.done}/${cleanupProgress.total}`
                : t.storageCleanupButton}
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
