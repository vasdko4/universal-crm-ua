'use client'

import { useState } from 'react'
import Image from 'next/image'
import { isProxiedMedia } from '@/lib/shop/own-image-url'
import { toneOf, type LogoTone } from '@/lib/shop/tone'

const SIDE = 64

function readTone(img: HTMLImageElement): LogoTone {
  try {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = SIDE
    const c = canvas.getContext('2d', { willReadFrequently: true })
    if (!c) return null
    c.drawImage(img, 0, 0, SIDE, SIDE)
    return toneOf(c.getImageData(0, 0, SIDE, SIDE).data)
  } catch {
    // The browser does not let read pictures of other sites.
    return null
  }
}

/** The shop's logo. Dark paint on a dark header (or light on a light one) gets a plate, see `data-tone` in shop-styles.css. */
export function HeaderLogo({ src, alt }: { src: string; alt: string }) {
  const [tone, setTone] = useState<LogoTone>(null)
  return (
    // Not on the picture: next/image makes its text colour clear, and the plate is chosen by that colour.
    <span className="tpl-logo-plate flex min-w-0" data-tone={tone ?? undefined}>
      <Image
        src={src} alt={alt} unoptimized={isProxiedMedia(src)} width={180} height={44}
        onLoad={(e) => setTone(readTone(e.currentTarget))}
        className="h-9 w-auto object-contain lg:h-11"
      />
    </span>
  )
}
