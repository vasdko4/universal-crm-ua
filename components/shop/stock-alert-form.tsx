'use client'

import { useState } from 'react'
import { BellRing, Check } from 'lucide-react'
import { requestStockAlert } from '@/app/actions/reminders'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useI18n } from '@/lib/i18n/client'
import { actionFailed } from '@/lib/shop/action-failed'

/** Asks for an address when the product (or the chosen size) is sold out. */
export function StockAlertForm({ productId, variantId }: { productId: number; variantId?: number | null }) {
  const tp = useI18n().dict.product
  const [email, setEmail] = useState('')
  const [state, setState] = useState<'idle' | 'busy' | 'done'>('idle')
  const [error, setError] = useState('')

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setState('busy')
    setError('')
    const res = await requestStockAlert({ productId, variantId, email }).catch(actionFailed)
    setState(res.success ? 'done' : 'idle')
    if (!res.success) setError(res.error ?? tp.error)
  }

  if (state === 'done') {
    return (
      <p role="status" className="flex items-center justify-center gap-2 text-sm font-medium text-success">
        <Check className="size-4 shrink-0" /> {tp.stockAlertDone}
      </p>
    )
  }
  return (
    <form onSubmit={submit} className="space-y-2 text-left">
      <label htmlFor="stock-alert-email" className="flex items-center gap-2 text-sm font-medium text-foreground">
        <BellRing className="size-4 shrink-0 text-primary" /> {tp.stockAlertTitle}
      </label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          id="stock-alert-email"
          type="email"
          required
          maxLength={255}
          autoComplete="email"
          placeholder="name@gmail.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-describedby={error ? 'stock-alert-error' : undefined}
          className="h-11 bg-background"
        />
        <Button type="submit" size="lg" className="tpl-cta h-11 shrink-0" disabled={state === 'busy'}>
          {state === 'busy' ? tp.sending : tp.stockAlertButton}
        </Button>
      </div>
      {error && <p id="stock-alert-error" role="alert" className="text-sm text-destructive">{error}</p>}
    </form>
  )
}
