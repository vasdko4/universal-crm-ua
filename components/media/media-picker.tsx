'use client'

import { useRef, useState } from 'react'
import Image from 'next/image'
import { isProxiedMedia } from '@/lib/shop/own-image-url'
import { toast } from 'sonner'
import { Images, Loader2, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useAdminI18n } from '@/lib/i18n/admin/context'
import { getMedia } from '@/app/actions/media'
import type { MediaItem } from '@/lib/media'

/** "From library" button + picker dialog; calls onPick with the photo URL. */
export function MediaPickerButton({ onPick }: { onPick: (url: string) => void }) {
  const { dict } = useAdminI18n()
  const t = dict.media
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState<MediaItem[]>([])
  const [hasMore, setHasMore] = useState(false)
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(false)

  // Only the latest search may show its results.
  const seq = useRef(0)

  function load(q: string) {
    const current = ++seq.current
    setLoading(true)
    getMedia(q)
      .then((page) => {
        if (seq.current !== current) return
        setItems(page.items)
        setHasMore(page.hasMore)
      })
      .catch(() => toast.error(dict.common.actionFailed))
      .finally(() => {
        if (seq.current === current) setLoading(false)
      })
  }

  return (
    <>
      <Button type="button" variant="outline" size="sm" onClick={() => { setOpen(true); load(search) }}>
        <Images className="size-4" />
        {t.pickFromLibrary}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto max-w-3xl">
          <DialogHeader>
            <DialogTitle>{t.pickTitle}</DialogTitle>
          </DialogHeader>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => { setSearch(e.target.value); load(e.target.value) }}
              aria-label={t.searchPlaceholder} placeholder={t.searchPlaceholder}
              className="pl-9"
            />
          </div>
          {loading ? (
            <div className="flex justify-center py-10">
              <Loader2 className="size-6 animate-spin text-muted-foreground" />
            </div>
          ) : items.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">{t.pickEmpty}</p>
          ) : (
            <div className="grid max-h-[60vh] grid-cols-3 gap-3 overflow-y-auto sm:grid-cols-4">
              {items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="relative aspect-square overflow-hidden rounded-lg border border-border bg-muted transition hover:ring-2 hover:ring-primary"
                  onClick={() => {
                    onPick(item.url)
                    setOpen(false)
                  }}
                  title={item.altUk || item.altRu || item.url}
                >
                  <Image src={item.url} alt={item.altUk || item.altRu} fill className="object-cover" sizes="200px" unoptimized={isProxiedMedia(item.url)} />
                </button>
              ))}
            </div>
          )}
          {hasMore && !loading && <p className="text-xs text-muted-foreground">{t.pickMoreHint}</p>}
        </DialogContent>
      </Dialog>
    </>
  )
}
