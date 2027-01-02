'use client'

import { useState } from 'react'
import { Store } from 'lucide-react'
import { cn } from '@/lib/utils'

/** A wider picture is a word, of which a square shows only a piece. */
const WIDEST = 1.5

type Props = {
  name: string
  faviconUrl: string | null
  logoUrl: string | null
  className?: string
  letterClassName?: string
}

/** The square sign of the shop (admin menu, search field of a phone): its favicon, a square logo, or the first letter of the name. */
export function StoreMark({ name, faviconUrl, logoUrl, className, letterClassName }: Props) {
  const pictures = [faviconUrl, logoUrl].filter((url): url is string => !!url?.trim())
  const [refused, setRefused] = useState<string[]>([])
  const src = pictures.find((url) => !refused.includes(url))
  const refuse = () => src && setRefused((list) => [...list, src])
  const check = (img: HTMLImageElement) => {
    const { naturalWidth: w, naturalHeight: h } = img
    if (w === 0 || Math.max(w / h, h / w) > WIDEST) refuse()
  }

  if (src) {
    return (
      <span className={cn('flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-md bg-white p-0.5', className)}>
        {/* eslint-disable-next-line @next/next/no-img-element -- admin logo may be off-allowlist */}
        <img
          key={src}
          // Loaded before the page came alive: no `load` event will follow.
          ref={(img) => {
            if (img?.complete) check(img)
          }}
          src={src}
          alt=""
          width={28}
          height={28}
          className="size-full object-contain"
          onLoad={(e) => check(e.currentTarget)}
          onError={refuse}
        />
      </span>
    )
  }
  const letter = /[\p{L}\p{N}]/u.exec(name)?.[0].toUpperCase()
  return (
    <span aria-hidden="true" className={cn('flex size-8 shrink-0 items-center justify-center rounded-md bg-sidebar-primary text-base font-bold text-sidebar', letterClassName)}>
      {letter ?? <Store className="size-5" />}
    </span>
  )
}
