'use client'

import { useState } from 'react'
import { Mail } from 'lucide-react'
import { previewDesignLetter } from '@/app/actions/design'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import type { DesignConfig } from '@/lib/design/config'
import { useAdminTransition } from '@/lib/hooks/use-admin-transition'
import { useAdminI18n } from '@/lib/i18n/admin/context'

/** The letter as it would leave with this draft. */
export function LetterSample({ config }: { config: DesignConfig }) {
  const t = useAdminI18n().dict.design
  const [html, setHtml] = useState('')
  const [busy, run] = useAdminTransition()
  return (
    <>
      <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => run(async () => setHtml(await previewDesignLetter(config)))}><Mail className="size-4" /> {t.letterShow}</Button>
      <Dialog open={html !== ''} onOpenChange={(open) => !open && setHtml('')}>
        <DialogContent className="max-h-[90vh] overflow-y-auto max-w-2xl">
          <DialogHeader>
            <DialogTitle>{t.lettersTitle}</DialogTitle>
            <DialogDescription>{t.lettersHint}</DialogDescription>
          </DialogHeader>
          <iframe sandbox="" srcDoc={html} title={t.lettersTitle} className="h-[65vh] w-full rounded-lg border border-border bg-white" />
        </DialogContent>
      </Dialog>
    </>
  )
}
