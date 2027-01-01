'use client'

import { useState } from 'react'
import { unsubscribe } from '@/app/actions/reminders'
import { Button } from '@/components/ui/button'
import { useI18n } from '@/lib/i18n/client'

export function UnsubscribeForm({ email, linkKey }: { email: string; linkKey: string }) {
  const t = useI18n().dict.unsubscribe
  const [state, setState] = useState<'idle' | 'busy' | 'done' | 'failed'>('idle')

  async function confirm() {
    setState('busy')
    const res = await unsubscribe(email, linkKey).catch(() => ({ success: false }))
    setState(res.success ? 'done' : 'failed')
  }

  if (state === 'done') return <p role="status" className="mt-3 text-success">{t.done}</p>
  return (
    <>
      <p className="mt-3 break-words text-muted-foreground">
        {t.text} <strong className="text-foreground">{email}</strong>
      </p>
      <Button size="lg" className="tpl-cta mt-6" onClick={confirm} disabled={state === 'busy'}>{t.button}</Button>
      {state === 'failed' && <p role="alert" className="mt-3 text-sm text-destructive">{t.failed}</p>}
    </>
  )
}
