'use client'

import { useId } from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAdminI18n } from '@/lib/i18n/admin/context'

export type DeliveryPriceForm = { price: string; freeFrom: string }

/** What the buyer pays for this delivery method; both empty = by the carrier's tariff. */
export function DeliveryPriceFields({
  value,
  onChange,
  disabled,
  hint,
}: {
  value: DeliveryPriceForm
  onChange: (next: DeliveryPriceForm) => void
  disabled?: boolean
  /** What an empty price means, when no carrier has a tariff. */
  hint?: string
}) {
  const id = useId()
  const t = useAdminI18n().dict.delivery
  const field = (key: keyof DeliveryPriceForm, label: string) => (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={`${id}-${key}`}>{label}</Label>
      <Input
        id={`${id}-${key}`}
        inputMode="decimal"
        value={value[key]}
        onChange={(e) => onChange({ ...value, [key]: e.target.value })}
        disabled={disabled}
      />
    </div>
  )
  return (
    <div className="flex flex-col gap-2">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {field('price', t.priceLabel)}
        {field('freeFrom', t.freeFromLabel)}
      </div>
      <p className="text-xs text-muted-foreground">{hint ?? t.priceHint}</p>
    </div>
  )
}
