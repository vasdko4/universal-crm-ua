'use client'

import { useEffect, useRef, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

const WAIT = 450

/** Free text with suggestions: addresses of Google or streets of the Nova Poshta directory. */
export function AddressInput({ id, value, onChange, onSettled, search, min, google, label, placeholder, invalid }: {
  id: string
  value: string
  onChange: (value: string) => void
  /** The line is ready: picked from the list, or the field was left. */
  onSettled?: (value: string) => void
  /** None: a plain field. */
  search?: (text: string) => Promise<string[]>
  /** Letters before the first search. */
  min: number
  google?: boolean
  label: string
  placeholder: string
  invalid?: boolean
}) {
  const [found, setFound] = useState<string[]>([])
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const [loading, setLoading] = useState(false)
  // Every letter would be a paid request, so it waits for a pause in the typing.
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const turn = useRef(0)
  useEffect(() => () => clearTimeout(timer.current), [])

  function type(text: string) {
    onChange(text)
    clearTimeout(timer.current)
    const mine = ++turn.current
    setActive(-1)
    setLoading(false)
    if (!search || text.trim().length < min) return setFound([])
    timer.current = setTimeout(async () => {
      setLoading(true)
      const items = await search(text).catch(() => [])
      if (mine !== turn.current) return
      setLoading(false)
      setFound(items)
      setOpen(true)
    }, WAIT)
  }

  function pick(text: string) {
    clearTimeout(timer.current)
    turn.current++
    onChange(text)
    setFound([])
    setOpen(false)
    setLoading(false)
    onSettled?.(text)
  }

  const shown = open && found.length > 0 && value.trim().length >= min
  return (
    <div className="relative">
      <Input
        id={id}
        value={value}
        onChange={(e) => type(e.target.value)}
        onFocus={() => setOpen(true)}
        onBlur={() => {
          setOpen(false)
          // An answer that comes now would open the list over the next field.
          clearTimeout(timer.current)
          turn.current++
          setLoading(false)
          if (value.trim()) onSettled?.(value)
        }}
        onKeyDown={(e) => {
          if (!shown) return
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault()
            const step = e.key === 'ArrowDown' ? 1 : -1
            setActive((a) => (a + step + found.length + (a < 0 && step < 0 ? 1 : 0)) % found.length)
          } else if (e.key === 'Enter' && active >= 0) {
            e.preventDefault()
            pick(found[active])
          } else if (e.key === 'Escape') setOpen(false)
        }}
        placeholder={placeholder}
        // The browser's own list would cover the suggestions.
        autoComplete={search ? 'off' : 'street-address'}
        maxLength={400}
        aria-invalid={invalid || undefined}
        {...(search && {
          role: 'combobox',
          'aria-expanded': shown,
          'aria-controls': `${id}-list`,
          'aria-autocomplete': 'list' as const,
          'aria-activedescendant': shown && active >= 0 ? `${id}-${active}` : undefined,
        })}
      />
      {loading && <Loader2 className="absolute right-3 top-1/2 size-4 -translate-y-1/2 animate-spin text-muted-foreground" />}
      {shown && (
        <div className="absolute z-20 mt-1 w-full overflow-hidden rounded-xl border border-border bg-popover shadow-lg">
          <ul id={`${id}-list`} role="listbox" aria-label={label} className="max-h-60 overflow-auto">
            {found.map((text, i) => (
              <li
                key={text}
                id={`${id}-${i}`}
                role="option"
                aria-selected={i === active}
                // Keeps the focus in the field, or the list closes before the press counts.
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => pick(text)}
                className={cn('cursor-pointer px-4 py-2.5 text-sm text-foreground hover:bg-accent', i === active && 'bg-accent')}
              >
                {text}
              </li>
            ))}
          </ul>
          {/* Google's rules: this text, these colours, next to the suggestions. */}
          {google && <p translate="no" className="border-t border-border bg-white px-4 py-1.5 text-right font-sans text-xs text-[#5E5E5E]">Google Maps</p>}
        </div>
      )}
    </div>
  )
}
