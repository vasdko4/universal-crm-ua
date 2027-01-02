'use client'

import { createContext, useContext, useState, type ReactNode, type SyntheticEvent } from 'react'
import Image, { type ImageProps } from 'next/image'
import { LoadingImage } from '@/components/shop/loading-image'
import { framedPhotoUrl, type PhotoFrame } from '@/lib/shop/photo-frame'
import { onWhiteSheet } from '@/lib/shop/white-sheet'
import { cn } from '@/lib/utils'

/** room: the server fits photos to their tiles. blur: a whole photo without empty margins on its blurred copy. plain: as it is. */
type Mode = 'room' | 'blur' | 'plain'
const PhotoMode = createContext<Mode>('plain')

export function PhotoFillProvider({ mode, children }: { mode: Mode; children: ReactNode }) {
  return <PhotoMode.Provider value={mode}>{children}</PhotoMode.Provider>
}

/** How the photo sits in its tile; both are width to height. */
export function photoShape(photo: number, tile: number): 'near' | 'tall' | 'wide' {
  if (Math.abs(photo / tile - 1) < 0.06) return 'near'
  return photo < tile ? 'tall' : 'wide'
}

const SIDE = 32

function hasWhiteSheet(img: HTMLImageElement): boolean {
  try {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = SIDE
    const c = canvas.getContext('2d', { willReadFrequently: true })
    if (!c) return false
    c.drawImage(img, 0, 0, SIDE, SIDE)
    return onWhiteSheet(c.getImageData(0, 0, SIDE, SIDE).data, SIDE, SIDE)
  } catch {
    // The browser does not let read pictures of other sites.
    return false
  }
}

type Loaded = { src: string; file: string; shape: ReturnType<typeof photoShape>; sheet: boolean }

type Props = Omit<ImageProps, 'src' | 'onError' | 'onLoad' | 'onLoadingComplete'> & {
  src: string
  /** The photo itself when `src` is its small copy. */
  original?: string
  /** Shape of the tile in the card layout "room"; none for a picture that always fills its place. */
  frame?: PhotoFrame
  /** `sizes` in the card layout "room", when its tiles are wider. */
  roomSizes?: string
  spinner?: boolean
  /** For the blurred copy of a photo that is not always seen. */
  fillClassName?: string
  onLoaded?: () => void
  onFailed?: () => void
}

/**
 * Photo of goods. In the card layout "room" it comes from /api/photo: a room fills the tile to its
 * edges, goods on white have a clear background. In other templates it comes without its empty margins,
 * and the whole photo lies on a blurred copy of itself: the tile is full and nothing of the goods is cut.
 * A white sheet goes on in white: blurred goods looked like dirty stripes beside it.
 * The copy is the file the browser already has, so it costs no request.
 */
export function ShopPhoto({ src, original = src, frame, roomSizes, spinner, onLoaded, onFailed, fillClassName, className, alt, ...props }: Props) {
  const mode = useContext(PhotoMode)
  const [failed, setFailed] = useState<string | null>(null)
  const [loaded, setLoaded] = useState<Loaded | null>(null)
  const framed = mode !== 'plain' && frame ? framedPhotoUrl(original, mode === 'room' ? frame : 'whole') : null
  const ready = framed !== null && framed !== failed
  const fills = mode !== 'plain' && Boolean(frame) && !(mode === 'room' && ready)
  const shown = ready ? framed : src
  const under = fills && loaded?.src === shown ? loaded : null
  const show = {
    ...props,
    alt,
    src: shown,
    sizes: mode === 'room' && roomSizes ? roomSizes : props.sizes,
    unoptimized: ready ? false : props.unoptimized,
    className: cn(className, mode === 'room' && ready && 'tpl-framed', under?.sheet && 'tpl-sheet'),
    onLoad: (e: SyntheticEvent<HTMLImageElement>) => {
      const img = e.currentTarget
      if (!fills || !img.naturalHeight || !img.clientHeight || getComputedStyle(img).objectFit !== 'contain') return
      setLoaded({ src: shown, file: img.currentSrc, shape: photoShape(img.naturalWidth / img.naturalHeight, img.clientWidth / img.clientHeight), sheet: hasWhiteSheet(img) })
    },
  }
  const fail = ready ? () => setFailed(framed) : onFailed
  return (
    <>
      {under && !under.sheet && (
        // eslint-disable-next-line @next/next/no-img-element -- the very file next/image has just loaded
        <img src={under.file} alt="" aria-hidden="true" data-shape={under.shape} className={cn('tpl-fill absolute inset-0 size-full', fillClassName)} />
      )}
      {spinner ? <LoadingImage {...show} onLoaded={onLoaded} onFailed={fail} /> : <Image {...show} alt={alt} onError={fail} />}
    </>
  )
}
