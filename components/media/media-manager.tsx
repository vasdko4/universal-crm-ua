'use client'

import { copyText } from '@/lib/copy-text'
import { useRef, useState } from 'react'
import { useAdminTransition } from '@/lib/hooks/use-admin-transition'
import Image from 'next/image'
import { isProxiedMedia } from '@/lib/shop/own-image-url'
import { toast } from '@/lib/admin-toast'
import { Copy, Images, Loader2, Search, Trash2, Upload } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAdminI18n } from '@/lib/i18n/admin/context'
import { backfillMediaAction, deleteMedia, getMedia, updateMediaAlt } from '@/app/actions/media'
import type { MediaItem } from '@/lib/media'

export function MediaManager({ initial, initialHasMore }: { initial: MediaItem[]; initialHasMore: boolean }) {
  const { dict, canWrite } = useAdminI18n()
  const t = dict.media
  const canEdit = canWrite('products')
  const [items, setItems] = useState(initial)
  const [hasMore, setHasMore] = useState(initialHasMore)
  const [search, setSearch] = useState('')
  const [alts, setAlts] = useState<Record<number, { uk: string; ru: string }>>({})
  const [pending, startTransition] = useAdminTransition()
  const fileRef = useRef<HTMLInputElement>(null)

  // Only the latest search may show its results.
  const seq = useRef(0)

  async function reload(q: string) {
    const current = ++seq.current
    const page = await getMedia(q)
    if (seq.current !== current) return
    setItems(page.items)
    setHasMore(page.hasMore)
  }

  function refresh(q: string) {
    startTransition(() => reload(q))
  }

  function loadMore() {
    startTransition(async () => {
      const page = await getMedia(search, items.length)
      // An upload or delete in between shifts the pages.
      setItems((prev) => [...prev, ...page.items.filter((i) => !prev.some((p) => p.id === i.id))])
      setHasMore(page.hasMore)
    })
  }

  function upload(files: FileList | null) {
    const file = files?.[0]
    if (!file) return
    startTransition(async () => {
      const fd = new FormData()
      fd.append('file', file)
      // Picking the same file again must fire onChange.
      if (fileRef.current) fileRef.current.value = ''
      const res = await fetch('/api/admin/upload', { method: 'POST', body: fd })
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string }
        toast.error(data.error ?? dict.settings.uploadErrorDefault)
        return
      }
      await reload(search)
    })
  }

  function backfill() {
    startTransition(async () => {
      const res = await backfillMediaAction()
      toast.success(t.backfillDone.replace('{{count}}', String(res.added)))
      await reload(search)
    })
  }

  function saveAlt(item: MediaItem) {
    const alt = alts[item.id] ?? { uk: item.altUk, ru: item.altRu }
    startTransition(async () => {
      await updateMediaAlt(item.id, alt.uk, alt.ru)
      toast.success(t.altSaved)
      setItems((prev) =>
        prev.map((i) => (i.id === item.id ? { ...i, altUk: alt.uk, altRu: alt.ru } : i)),
      )
    })
  }

  function remove(item: MediaItem) {
    if (!window.confirm(t.deleteConfirm)) return
    startTransition(async () => {
      const res = await deleteMedia(item.id)
      if (!res.success) {
        toast.error(res.error ?? t.delete)
        return
      }
      toast.success(t.deleted)
      setItems((prev) => prev.filter((i) => i.id !== item.id))
    })
  }

  return (
    <div className="flex flex-col gap-4 p-4 md:p-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-semibold tracking-tight">
            <Images className="size-5" />
            {t.title}
          </h1>
          <p className="text-sm text-muted-foreground">{t.subtitle}</p>
        </div>
        {canEdit && (
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={backfill} disabled={pending}>
              {pending ? <Loader2 className="size-4 animate-spin" /> : null}
              {t.backfill}
            </Button>
            <Button onClick={() => fileRef.current?.click()} disabled={pending}>
              <Upload className="size-4" />
              {t.upload}
            </Button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => upload(e.target.files)}
            />
          </div>
        )}
      </header>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => {
            setSearch(e.target.value)
            refresh(e.target.value)
          }}
          aria-label={t.searchPlaceholder} placeholder={t.searchPlaceholder}
          className="pl-9"
        />
      </div>

      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t.empty}</p>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {items.map((item) => {
            const alt = alts[item.id] ?? { uk: item.altUk, ru: item.altRu }
            return (
              <div key={item.id} className="flex flex-col gap-2 rounded-xl border border-border bg-card p-3">
                <div className="relative aspect-square overflow-hidden rounded-lg bg-muted">
                  <Image src={item.url} alt={alt.uk || alt.ru} fill className="object-cover" sizes="300px" unoptimized={isProxiedMedia(item.url)} />
                </div>
                <p className="truncate text-xs text-muted-foreground" title={item.url}>
                  {item.url.split('/').pop()}
                </p>
                <div className="flex flex-col gap-1">
                  <Label className="text-xs">{t.altUk}</Label>
                  <Input
                    aria-label={t.altUk}
                    value={alt.uk}
                    disabled={!canEdit}
                    onChange={(e) => setAlts((p) => ({ ...p, [item.id]: { ...alt, uk: e.target.value } }))}
                  />
                  <Label className="text-xs">{t.altRu}</Label>
                  <Input
                    aria-label={t.altRu}
                    value={alt.ru}
                    disabled={!canEdit}
                    onChange={(e) => setAlts((p) => ({ ...p, [item.id]: { ...alt, ru: e.target.value } }))}
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  {canEdit && (
                    <Button size="sm" variant="outline" onClick={() => saveAlt(item)} disabled={pending}>
                      {t.saveAlt}
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      // Without HTTPS there is no clipboard at all, hence the async start.
                      void Promise.resolve()
                        .then(() => copyText(item.url))
                        .then(() => toast.success(t.urlCopied))
                        .catch(() => toast.error(dict.payments.copyFailedToast))
                    }}
                  >
                    <Copy className="size-4" />
                    {t.copyUrl}
                  </Button>
                  {canEdit && (
                    <Button size="sm" variant="ghost" className="text-destructive" onClick={() => remove(item)} disabled={pending}>
                      <Trash2 className="size-4" />
                      {t.delete}
                    </Button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
      {hasMore && (
        <Button variant="outline" className="self-center" onClick={loadMore} disabled={pending}>
          {t.loadMore}
        </Button>
      )}
    </div>
  )
}
