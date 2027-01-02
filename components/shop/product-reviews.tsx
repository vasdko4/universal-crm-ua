'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import { BadgeCheck, ImagePlus, Star, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { submitReview } from '@/app/actions/shop'
import { useI18n } from '@/lib/i18n/client'
import { actionFailed } from '@/lib/shop/action-failed'
import { isProxiedMedia } from '@/lib/shop/own-image-url'
import { cn } from '@/lib/utils'

type Review = {
  id: number
  authorName: string
  rating: number
  body: string
  pros: string | null
  cons: string | null
  adminReply: string | null
  images: string[]
  isVerifiedPurchase: boolean
  createdAt: Date | string | null
}

const MAX_PHOTOS = 4
const MAX_PHOTO_BYTES = 8 * 1024 * 1024

type Picked = { file: File; preview: string }

/** One request per photo, so a bad one does not take the others down. Returns how many were saved. */
async function uploadPhotos(reviewId: number, key: string, photos: Picked[]): Promise<number> {
  let saved = 0
  for (const { file } of photos) {
    const body = new FormData()
    body.set('file', file)
    const res = await fetch(`/api/reviews/${reviewId}/photos`, { method: 'POST', headers: { 'x-review-key': key }, body }).catch(() => null)
    if (res?.ok) saved++
  }
  return saved
}

function Stars({ value, size = 'size-4' }: { value: number; size?: string }) {
  return (
    <div className="flex">
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          className={cn(size, n <= value ? 'fill-warning text-warning' : 'text-muted-foreground')}
        />
      ))}
    </div>
  )
}

export function ProductReviews({
  productId,
  reviews,
  total = reviews.length,
  orderKey,
}: {
  productId: number
  /** From the review-request letter: the form is open and the review is marked as a real purchase. */
  orderKey?: string
  reviews: Review[]
  /** All approved reviews; the list holds only the newest. */
  total?: number
}) {
  const { dict } = useI18n()
  const tp = dict.product
  const [open, setOpen] = useState(Boolean(orderKey))
  const [rating, setRating] = useState(5)
  const [name, setName] = useState('')
  const [body, setBody] = useState('')
  const [pros, setPros] = useState('')
  const [cons, setCons] = useState('')
  const [busy, setBusy] = useState(false)
  const [photos, setPhotos] = useState<Picked[]>([])
  const [shown, setShown] = useState<string | null>(null)
  const [viewing, setViewing] = useState(false)

  useEffect(() => () => photos.forEach((p) => URL.revokeObjectURL(p.preview)), [photos])

  function pickPhotos(files: FileList | null) {
    const fit = [...(files ?? [])].filter((f) => f.type.startsWith('image/') && f.size <= MAX_PHOTO_BYTES)
    if (fit.length < (files?.length ?? 0) || photos.length + fit.length > MAX_PHOTOS) toast.error(tp.reviewPhotosHint)
    const next = [...photos.map((p) => p.file), ...fit].slice(0, MAX_PHOTOS)
    setPhotos(next.map((file) => ({ file, preview: URL.createObjectURL(file) })))
  }

  function removePhoto(index: number) {
    setPhotos(photos.filter((_, i) => i !== index).map(({ file }) => ({ file, preview: URL.createObjectURL(file) })))
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    const res = await submitReview({ productId, rating, body, pros, cons, authorName: name, orderKey }).catch(actionFailed)
    if (res.success) {
      const saved = 'id' in res && res.id && res.uploadKey ? await uploadPhotos(res.id, res.uploadKey, photos) : 0
      setBusy(false)
      if (saved < photos.length) toast.warning(tp.reviewPhotosFailed)
      else toast.success(tp.reviewSent)
      setPhotos([])
      setBody('')
      setPros('')
      setCons('')
      setName('')
      setRating(5)
      setOpen(false)
    } else {
      setBusy(false)
      toast.error(res.error ?? tp.error)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-xl font-semibold text-foreground">{tp.reviews} ({total})</h3>
        <Button variant="outline" onClick={() => setOpen((v) => !v)}>
          {open ? tp.cancel : tp.writeReview}
        </Button>
      </div>

      {open && (
        <form onSubmit={submit} className="space-y-4 rounded-xl border border-border bg-card p-5">
          <div className="flex flex-col gap-2">
            <Label>{tp.rating}</Label>
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} type="button" onClick={() => setRating(n)} aria-label={`${n}/5`}>
                  <Star className={cn('size-7', n <= rating ? 'fill-warning text-warning' : 'text-muted-foreground')} />
                </button>
              ))}
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="rev-name">{tp.yourName}</Label>
            <Input id="rev-name" value={name} onChange={(e) => setName(e.target.value)} placeholder={tp.yourNamePlaceholder} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="rev-pros">{tp.pros}</Label>
              <Input id="rev-pros" value={pros} onChange={(e) => setPros(e.target.value)} />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="rev-cons">{tp.cons}</Label>
              <Input id="rev-cons" value={cons} onChange={(e) => setCons(e.target.value)} />
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="rev-body">{tp.comment} *</Label>
            <Textarea id="rev-body" value={body} onChange={(e) => setBody(e.target.value)} required rows={4} />
          </div>
          <div className="space-y-2">
            <div className="flex flex-wrap gap-2">
              {photos.map((p, i) => (
                <div key={p.preview} className="relative size-20 overflow-hidden rounded-lg border border-border bg-white">
                  <div
                    role="img"
                    aria-label={p.file.name}
                    className="size-full bg-contain bg-center bg-no-repeat"
                    style={{ backgroundImage: `url("${p.preview}")` }}
                  />
                  <button
                    type="button"
                    onClick={() => removePhoto(i)}
                    aria-label={tp.removePhoto}
                    className="absolute right-0 top-0 flex size-7 items-center justify-center rounded-bl-lg bg-black/60 text-white"
                  >
                    <X className="size-4" />
                  </button>
                </div>
              ))}
              {photos.length < MAX_PHOTOS && (
                <label className="flex size-20 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-border text-center text-xs text-muted-foreground focus-within:ring-2 focus-within:ring-ring hover:bg-muted">
                  <ImagePlus className="size-5" />
                  {tp.reviewPhotos}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    multiple
                    className="sr-only"
                    onChange={(e) => {
                      pickPhotos(e.target.files)
                      e.target.value = ''
                    }}
                  />
                </label>
              )}
            </div>
            <p className="text-xs text-muted-foreground">{tp.reviewPhotosHint}</p>
          </div>
          <Button type="submit" disabled={busy}>
            {busy ? tp.sending : tp.submitReview}
          </Button>
        </form>
      )}

      {reviews.length === 0 ? (
        <p className="text-muted-foreground">{tp.noReviewsYet}</p>
      ) : (
        <div className="space-y-4">
          {reviews.map((r) => (
            <div key={r.id} className="rounded-xl border border-border bg-card p-5">
              <div className="flex items-center justify-between gap-3">
                <span className="flex flex-wrap items-center gap-x-2 font-medium text-foreground">
                  {r.authorName}
                  {r.isVerifiedPurchase && (
                    <span className="flex items-center gap-1 text-xs font-normal text-success">
                      <BadgeCheck className="size-3.5" /> {tp.verifiedPurchase}
                    </span>
                  )}
                </span>
                <Stars value={r.rating} />
              </div>
              <p className="mt-2 text-sm leading-relaxed text-foreground">{r.body}</p>
              {r.pros && <p className="mt-2 text-sm text-success">+ {r.pros}</p>}
              {r.cons && <p className="text-sm text-destructive">− {r.cons}</p>}
              {r.images.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {r.images.map((src) => (
                    <button
                      key={src}
                      type="button"
                      onClick={() => {
                        setShown(src)
                        setViewing(true)
                      }}
                      aria-label={tp.enlargePhoto}
                      className="size-20 overflow-hidden rounded-lg border border-border bg-white"
                    >
                      <Image src={src} alt={tp.reviewPhotoAlt} unoptimized={isProxiedMedia(src)} width={160} height={160} className="size-full object-contain" />
                    </button>
                  ))}
                </div>
              )}
              {r.adminReply && (
                <div className="mt-3 rounded-lg bg-muted p-3 text-sm">
                  <span className="font-medium text-foreground">{tp.storeReply}</span>{' '}
                  <span className="text-muted-foreground">{r.adminReply}</span>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <Dialog open={viewing} onOpenChange={setViewing}>
        <DialogContent className="tpl-pop max-w-3xl">
          <DialogTitle className="sr-only">{tp.reviewPhotoAlt}</DialogTitle>
          {shown && <Image src={shown} alt={tp.reviewPhotoAlt} unoptimized={isProxiedMedia(shown)} width={1200} height={1200} className="max-h-[80vh] w-full bg-white object-contain" />}
        </DialogContent>
      </Dialog>
    </div>
  )
}
