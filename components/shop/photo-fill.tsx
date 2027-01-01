'use client'

import { createContext, useContext, type ReactNode } from 'react'
import Image from 'next/image'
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
 * is cut. A photo on white gives white around it. Prints nothing in the other card layouts.
 */
export function PhotoFill({ src }: { src: string | null | undefined }) {
  const on = useContext(On)
  if (!on || !src) return null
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
