'use client'

import { useRef } from 'react'
import { Loader2, Trash2, Upload } from 'lucide-react'
import { deleteDesignFont } from '@/app/actions/design'
import { Button } from '@/components/ui/button'
import { toast } from '@/lib/admin-toast'
import type { OwnFont } from '@/lib/design/fonts'
import { useAdminTransition } from '@/lib/hooks/use-admin-transition'
import { useAdminI18n } from '@/lib/i18n/admin/context'

/** Uploaded fonts; they stand in the font lists of the theme. */
export function FontsBox({ fonts, disabled, onFonts }: { fonts: OwnFont[]; disabled: boolean; onFonts: (fonts: OwnFont[]) => void }) {
  const { dict } = useAdminI18n()
  const t = dict.design
  const [busy, run] = useAdminTransition()
  const fileRef = useRef<HTMLInputElement>(null)

  const upload = (file: File | undefined) => {
    if (!file) return
    run(async () => {
      const body = new FormData()
      body.append('file', file)
      const res = await fetch('/api/admin/design-font', { method: 'POST', body })
      const data = (await res.json().catch(() => ({}))) as { error?: string; fonts?: OwnFont[] }
      if (fileRef.current) fileRef.current.value = ''
      if (!data.fonts) return void toast.error(data.error ?? t.saveFailed)
      onFonts(data.fonts)
    })
  }

  return (
    <div className="flex flex-col gap-2 border-t border-border pt-4">
      {fonts.length > 0 && <style>{fonts.map((f) => `@font-face{font-family:'sample-${f.id}';src:url(/api/design-font/${f.id})}`).join('')}</style>}
      <h4 className="text-sm font-medium text-foreground">{t.fonts}</h4>
      <p className="text-xs leading-snug text-muted-foreground">{t.fontsHint}</p>
      {fonts.map((font) => (
        <div key={font.id} className="flex items-center gap-2 rounded-md border border-border px-2.5 py-1.5">
          <span className="min-w-0 flex-1">
            <span className="block truncate text-xs text-muted-foreground">{font.name}</span>
            <span className="block truncate text-lg leading-snug text-foreground" style={{ fontFamily: `'sample-${font.id}'` }}>{t.fontSample}</span>
          </span>
          <Button
            type="button" variant="ghost" size="icon" className="size-8" disabled={disabled || busy} aria-label={`${t.fontDelete}: ${font.name}`}
            onClick={() => window.confirm(`${t.fontDelete}: ${font.name}?`) && run(async () => onFonts(await deleteDesignFont(font.id)))}
          ><Trash2 className="size-4" /></Button>
        </div>
      ))}
      <input ref={fileRef} type="file" accept=".woff2,.woff,.ttf,.otf" className="hidden" onChange={(e) => upload(e.target.files?.[0])} />
      <Button type="button" variant="outline" size="sm" disabled={disabled || busy} onClick={() => fileRef.current?.click()}>
        {busy ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />} {t.fontAdd}
      </Button>
    </div>
  )
}
