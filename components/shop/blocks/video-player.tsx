'use client'

import { useState } from 'react'
import { Play } from 'lucide-react'
import { Photo } from '@/components/shop/blocks/parts'

/** YouTube is asked for nothing until the visitor presses play. */
export function VideoPlayer({ id, title, cover, label }: { id: string; title: string; cover: string; label: string }) {
  const [playing, setPlaying] = useState(false)
  if (playing) {
    return (
      <iframe
        src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`}
        title={title}
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
        allowFullScreen
        className="blk-video"
      />
    )
  }
  return (
    <button type="button" onClick={() => setPlaying(true)} aria-label={`${label}: ${title}`} className="blk-video group relative flex items-center justify-center overflow-hidden">
      {cover && <Photo src={cover} sizes="(max-width: 1280px) 100vw, 1200px" className="opacity-80" />}
      <span className="relative flex size-20 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-xl transition-transform group-hover:scale-110">
        <Play className="ml-1 size-8 fill-current" aria-hidden="true" />
      </span>
    </button>
  )
}
