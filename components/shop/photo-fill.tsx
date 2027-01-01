'use client'

import { createContext, useContext, useState, type ReactNode } from 'react'
import Image, { type ImageProps } from 'next/image'
import { LoadingImage } from '@/components/shop/loading-image'
import { framedPhotoUrl, type PhotoFrame } from '@/lib/shop/photo-frame'
import { cn } from '@/lib/utils'
import { isProxiedMedia } from '@/lib/shop/own-image-url'

const On = createContext(false)

/** Card layout "room": photos of interiors, so a white rest of the tile would look like a broken frame. */
export function PhotoFillProvider({ on, children }: { on: boolean; children: ReactNode }) {
  return <On.Provider value={on}>{children}</On.Provider>
}

/** How the photo sits in its tile; both are width to height. */
export function photoShape(photo: number, tile: number): 'near' | 'tall' | 'wide' {
  if (Math.abs(photo / tile - 1) < 0.06) return 'near'
  return photo < tile ? 'tall' : 'wide'
}

/**
 * The same photo, tiny and blurred, behind the whole one: the tile is full and nothing of the goods
 * is cut. A photo on white gives white around it. Used where the server cannot prepare the photo.
 */
function PhotoFill({ src }: { src: string | null | undefined }) {
  if (!src) return null
  return (
    <Image
      src={src} alt="" aria-hidden="true" fill sizes="32px" unoptimized={isProxiedMedia(src)} className="tpl-fill"
      onLoad={(e) => {
        const img = e.currentTarget
        img.dataset.shape = photoShape(img.naturalWidth / img.naturalHeight, img.clientWidth / img.clientHeight)
      }}
    />
  )
}

type Props = Omit<ImageProps, 'src' | 'onError' | 'onLoadingComplete'> & {
  src: string
  /** The photo itself when `src` is its small copy. */
  original?: string
  /** Shape of the tile in the card layout "room"; none for a picture that always fills its place. */
  frame?: PhotoFrame
  /** `sizes` in the card layout "room", when its tiles are wider. */
  roomSizes?: string
  spinner?: boolean
  onLoaded?: () => void
  onFailed?: () => void
}

/**
 * Photo of goods. In the card layout "room" it comes from /api/photo: a room fills the tile to its
 * edges, goods on white have a clear background. Elsewhere, or when that fails, the photo as it is.
 */
export function ShopPhoto({ src, original = src, frame, roomSizes, spinner, onLoaded, onFailed, className, alt, ...props }: Props) {
  const on = useContext(On)
  const [failed, setFailed] = useState<string | null>(null)
  const framed = on && frame ? framedPhotoUrl(original, frame) : null
  const ready = framed !== null && framed !== failed
  const show = {
    ...props,
    alt,
    src: ready ? framed : src,
    sizes: on && roomSizes ? roomSizes : props.sizes,
    unoptimized: ready ? false : props.unoptimized,
    className: cn(className, ready && 'tpl-framed'),
  }
  const fail = ready ? () => setFailed(framed) : onFailed
  return (
    <>
      {on && frame && !ready && <PhotoFill src={src} />}
      {spinner ? <LoadingImage {...show} onLoaded={onLoaded} onFailed={fail} /> : <Image {...show} alt={alt} onError={fail} />}
    </>
  )
}
