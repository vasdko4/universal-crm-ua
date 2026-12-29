'use client'

import { useRef, useState, useCallback, useMemo } from 'react'
import Image from 'next/image'
import { Upload, X, Loader2, ImageIcon, Star, ArrowLeft, ArrowRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useAdminI18n } from '@/lib/i18n/admin/context'
import { isProxiedMedia } from '@/lib/shop/own-image-url'
import { isOwnBlobUrl } from '@/lib/api/blob-url'
import { MediaPickerButton } from '@/components/media/media-picker'

async function uploadToBlob(file: File, fallbackError: string): Promise<string> {
  const fd = new FormData()
  fd.append('file', file)
  const res = await fetch('/api/admin/upload', { method: 'POST', body: fd })
  const data = (await res.json()) as { url?: string; error?: string }
  if (!res.ok || !data.url) throw new Error(data.error || fallbackError)
  return data.url
}

// Best-effort remove from Blob storage. Never blocks the UI on failure.
function deleteFromBlob(url: string) {
  if (!isOwnBlobUrl(url)) return
  void fetch('/api/admin/upload', {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url }),
  }).catch(() => {})
}

/* ------------------------------------------------------------------ */
/* Single image (main photo / variant photo)                          */
/* ------------------------------------------------------------------ */

export function ImageUploader({
  value,
  onChange,
  className,
  size = 'md',
}: {
  value: string | null | undefined
  onChange: (url: string | null) => void
  className?: string
  size?: 'sm' | 'md'
}) {
  const { dict } = useAdminI18n()
  const t = dict.productForm
  const inputRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleFiles = useCallback(
    async (files: FileList | null) => {
      const file = files?.[0]
      if (!file) return
      setBusy(true)
      setError(null)
      try {
        const url = await uploadToBlob(file, t.toastSaveError)
        if (value) deleteFromBlob(value)
        onChange(url)
      } catch (e) {
        setError(e instanceof Error ? e.message : t.toastSaveError)
      } finally {
        setBusy(false)
      }
    },
    [onChange, value, t],
  )

  const box = size === 'sm' ? 'size-16' : 'size-28'

  return (
    <div className={cn('flex items-start gap-3', className)}>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => handleFiles(e.target.files)}
      />
      {value ? (
        <div className={cn('group relative overflow-hidden rounded-lg border border-border bg-muted', box)}>
          <Image src={value || '/placeholder.svg'} alt={t.photoAlt} fill sizes="112px" unoptimized={isProxiedMedia(value)} className="object-cover" />
          <button
            type="button"
            onClick={() => {
              deleteFromBlob(value)
              onChange(null)
            }}
            aria-label={t.deletePhotoAria}
            className="absolute right-1 top-1 rounded-md bg-background/80 p-1 text-destructive opacity-0 shadow-sm transition-opacity hover:bg-background group-hover:opacity-100"
          >
            <X className="size-3.5" />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={busy}
          className={cn(
            'flex flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-border text-muted-foreground transition-colors hover:border-primary hover:text-primary disabled:opacity-50',
            box,
          )}
        >
          {busy ? <Loader2 className="size-5 animate-spin" /> : <ImageIcon className="size-5" />}
          <span className="text-[10px]">{busy ? t.uploading : t.photo}</span>
        </button>
      )}
      <div className="flex flex-col gap-1">
        {value && (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={busy}
            className="inline-flex w-fit items-center gap-1.5 rounded-md border border-border px-2.5 py-1 text-xs font-medium text-foreground transition-colors hover:bg-muted disabled:opacity-50"
          >
            {busy ? <Loader2 className="size-3 animate-spin" /> : <Upload className="size-3" />}
            {t.replace}
          </button>
        )}
        <MediaPickerButton onPick={(url) => onChange(url)} />
        {error && <span className="text-xs text-destructive">{error}</span>}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Multiple images (product gallery)                                  */
/* ------------------------------------------------------------------ */

/**
 * Pure reorder helper for the gallery drag-and-drop: moves the item at
 * `from` to position `to`, shifting the rest. Out-of-range or no-op moves
 * return the array unchanged.
 */
export function reorderItems<T>(items: T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= items.length || to >= items.length) return items
  const next = [...items]
  const [item] = next.splice(from, 1)
  next.splice(to, 0, item)
  return next
}

export function ImageGalleryUploader({
  value,
  onChange,
}: {
  value: string[]
  onChange: (urls: string[]) => void
}) {
  const { dict } = useAdminI18n()
  const t = dict.productForm
  const inputRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const images = useMemo(() => value ?? [], [value])
  // HTML5 drag-and-drop reorder. dragIndex = item being dragged,
  // dropIndex = item currently hovered as the drop target.
  const [dragIndex, setDragIndex] = useState<number | null>(null)
  const [dropIndex, setDropIndex] = useState<number | null>(null)

  const handleFiles = useCallback(
    async (files: FileList | null) => {
      if (!files || files.length === 0) return
      setBusy(true)
      setError(null)
      try {
        const uploaded: string[] = []
        for (const file of Array.from(files)) {
          uploaded.push(await uploadToBlob(file, t.toastSaveError))
        }
        onChange([...images, ...uploaded])
      } catch (e) {
        setError(e instanceof Error ? e.message : t.toastSaveError)
      } finally {
        setBusy(false)
        if (inputRef.current) inputRef.current.value = ''
      }
    },
    [images, onChange, t],
  )

  function removeAt(index: number) {
    const url = images[index]
    if (url) deleteFromBlob(url)
    onChange(images.filter((_, i) => i !== index))
  }

  function move(index: number, dir: -1 | 1) {
    const next = [...images]
    const target = index + dir
    if (target < 0 || target >= next.length) return
    ;[next[index], next[target]] = [next[target], next[index]]
    onChange(next)
  }

  function moveTo(from: number, to: number) {
    const next = reorderItems(images, from, to)
    if (next !== images) onChange(next)
  }

  return (
    <div className="space-y-2">
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => handleFiles(e.target.files)}
      />
      <div className="flex flex-wrap gap-3">
        {images.map((url, i) => (
          <div
            key={url}
            draggable
            onDragStart={(e) => {
              e.dataTransfer.effectAllowed = 'move'
              // Required for Firefox to start the drag.
              e.dataTransfer.setData('text/plain', String(i))
              setDragIndex(i)
            }}
            onDragOver={(e) => {
              e.preventDefault()
              e.dataTransfer.dropEffect = 'move'
              if (dragIndex !== null && i !== dragIndex) setDropIndex(i)
            }}
            onDragLeave={() => setDropIndex((d) => (d === i ? null : d))}
            onDrop={(e) => {
              e.preventDefault()
              if (dragIndex !== null) moveTo(dragIndex, i)
              setDragIndex(null)
              setDropIndex(null)
            }}
            onDragEnd={() => {
              setDragIndex(null)
              setDropIndex(null)
            }}
            className={cn(
              'group relative size-24 cursor-grab overflow-hidden rounded-lg border border-border bg-muted active:cursor-grabbing',
              dragIndex === i && 'opacity-40',
              dropIndex === i && 'ring-2 ring-primary ring-offset-2',
            )}
          >
            <Image src={url || '/placeholder.svg'} alt={`${t.photoAlt} ${i + 1}`} fill sizes="96px" unoptimized={isProxiedMedia(url)} className="object-cover" />
            {i === 0 && (
              <span className="absolute left-1 top-1 inline-flex items-center gap-0.5 rounded bg-primary px-1.5 py-0.5 text-[10px] font-medium text-primary-foreground">
                <Star className="size-2.5 fill-current" />
                {t.mainBadge}
              </span>
            )}
            <button
              type="button"
              onClick={() => removeAt(i)}
              aria-label={t.deletePhotoAria}
              className="absolute right-1 top-1 rounded-md bg-background/80 p-1 text-destructive opacity-0 shadow-sm transition-opacity hover:bg-background group-hover:opacity-100"
            >
              <X className="size-3.5" />
            </button>
            <div className="absolute inset-x-0 bottom-0 flex justify-between bg-background/70 opacity-0 transition-opacity group-hover:opacity-100">
              <button
                type="button"
                onClick={() => move(i, -1)}
                disabled={i === 0}
                aria-label={t.moveLeftAria}
                className="p-1 text-foreground disabled:opacity-30"
              >
                <ArrowLeft className="size-3.5" />
              </button>
              <button
                type="button"
                onClick={() => move(i, 1)}
                disabled={i === images.length - 1}
                aria-label={t.moveRightAria}
                className="p-1 text-foreground disabled:opacity-30"
              >
                <ArrowRight className="size-3.5" />
              </button>
            </div>
          </div>
        ))}
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={busy}
          className="flex size-24 flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-border text-muted-foreground transition-colors hover:border-primary hover:text-primary disabled:opacity-50"
        >
          {busy ? <Loader2 className="size-5 animate-spin" /> : <Upload className="size-5" />}
          <span className="text-[10px]">{busy ? t.uploading : t.addPhoto}</span>
        </button>
      </div>
      <MediaPickerButton
        onPick={(url) => {
          if (!images.includes(url)) onChange([...images, url])
        }}
      />
      {error && <span className="text-xs text-destructive">{error}</span>}
      {images.length > 0 && (
        <p className="text-xs text-muted-foreground">{t.galleryOrderHint}</p>
      )}
    </div>
  )
}
