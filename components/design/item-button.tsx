'use client'

import type { ReactNode } from 'react'

/** A button that may sit inside <summary>: the click must not fold the card. */
export function ItemButton({ label, disabled, onClick, children }: { label: string; disabled: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button" aria-label={label} title={label} disabled={disabled}
      className="flex size-7 items-center justify-center rounded text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-30"
      onClick={(e) => {
        e.preventDefault()
        onClick()
      }}
    >
      {children}
    </button>
  )
}
