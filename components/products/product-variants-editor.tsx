'use client'

import { useState } from 'react'
import { Plus, Trash2, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type { ProductOption, VariantOptions } from '@/lib/db/schema'
import { ImageUploader } from '@/components/products/image-uploader'
import type { VariantInput } from '@/app/actions/products'
import { useAdminI18n } from '@/lib/i18n/admin/context'
import { generateVariants, sameOptions } from '@/lib/products/variant-matrix'

type Matrix = { options: ProductOption[]; variants: VariantInput[] }

type Props = {
  options: ProductOption[]
  variants: VariantInput[]
  currency: string
  /** An updater: a photo upload ends after other fields were edited. */
  onChange: (update: (prev: Matrix) => Matrix) => void
}

function labelFor(options: VariantOptions): string {
  return Object.entries(options)
    .map(([k, v]) => `${k}: ${v}`)
    .join(' / ')
}

/** Keeps the text as typed: rebuilt from the values it lost every comma and space. */
function OptionValuesInput({
  id,
  values,
  placeholder,
  onChange,
}: {
  id: string
  values: string[]
  placeholder: string
  onChange: (raw: string) => void
}) {
  const [draft, setDraft] = useState<string | null>(null)
  return (
    <Input
      id={id}
      value={draft ?? values.join(', ')}
      onChange={(e) => {
        setDraft(e.target.value)
        onChange(e.target.value)
      }}
      onBlur={() => setDraft(null)}
      // Enter would submit the whole product form.
      onKeyDown={(e) => {
        if (e.key === 'Enter') e.preventDefault()
      }}
      placeholder={placeholder}
    />
  )
}

export function ProductVariantsEditor({ options, variants, currency, onChange }: Props) {
  const { dict } = useAdminI18n()
  const t = dict.productVariants
  const [newOptionName, setNewOptionName] = useState('')
  const [newOptionType, setNewOptionType] = useState<'text' | 'color'>('text')

  function updateOptions(next: ProductOption[]) {
    onChange((prev) => ({ ...prev, options: next }))
  }

  function addOption() {
    const name = newOptionName.trim()
    if (!name || options.some((o) => o.name.toLowerCase() === name.toLowerCase())) return
    updateOptions([...options, { name, type: newOptionType, values: [], swatches: {} }])
    setNewOptionName('')
    setNewOptionType('text')
  }

  function removeOption(idx: number) {
    updateOptions(options.filter((_, i) => i !== idx))
  }

  function setOptionValues(idx: number, raw: string) {
    const values = [...new Set(raw.split(',').map((v) => v.trim()).filter(Boolean))]
    const next = options.map((o, i) => (i === idx ? { ...o, values } : o))
    updateOptions(next)
  }

  function setSwatch(idx: number, value: string, hex: string) {
    const next = options.map((o, i) =>
      i === idx ? { ...o, swatches: { ...(o.swatches ?? {}), [value]: hex } } : o,
    )
    updateOptions(next)
  }

  function generateMatrix() {
    onChange((prev) => ({ ...prev, variants: generateVariants(prev.options, prev.variants) }))
  }

  function updateVariant(target: VariantOptions, patch: Partial<VariantInput>) {
    onChange((prev) => ({
      ...prev,
      variants: prev.variants.map((v) => (sameOptions(v.options, target) ? { ...v, ...patch } : v)),
    }))
  }

  function removeVariant(target: VariantOptions) {
    onChange((prev) => ({
      ...prev,
      variants: prev.variants.filter((v) => !sameOptions(v.options, target)),
    }))
  }

  const hasAxes = options.some((o) => o.name.trim() && o.values.length > 0)

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">{t.axesTitle}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <p className="text-sm text-muted-foreground">{t.axesHint}</p>

          {options.map((opt, i) => (
            <div key={i} className="flex flex-col gap-3 rounded-lg border border-border p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium">
                  {opt.name}
                  <span className="ml-2 text-xs text-muted-foreground">
                    {opt.type === 'color' ? t.typeColor : t.typeText}
                  </span>
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-8 text-destructive hover:text-destructive"
                  aria-label={`${t.removeAxisAria} ${opt.name}`}
                  onClick={() => removeOption(i)}
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor={`opt-values-${i}`}>{t.valuesLabel}</Label>
                <OptionValuesInput
                  id={`opt-values-${i}`}
                  values={opt.values}
                  onChange={(raw) => setOptionValues(i, raw)}
                  placeholder={opt.type === 'color' ? t.colorPlaceholder : t.textPlaceholder}
                />
              </div>
              {opt.type === 'color' && opt.values.length > 0 && (
                <div className="flex flex-wrap gap-3">
                  {opt.values.map((value) => (
                    <div key={value} className="flex items-center gap-2">
                      <input
                        type="color"
                        value={opt.swatches?.[value] ?? '#cccccc'}
                        onChange={(e) => setSwatch(i, value, e.target.value)}
                        className="size-8 cursor-pointer rounded border border-border bg-transparent"
                        aria-label={`${t.colorForAria} ${value}`}
                      />
                      <span className="text-xs text-muted-foreground">{value}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}

          <div className="flex flex-wrap items-end gap-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="new-opt-name">{t.newAxisLabel}</Label>
              <Input
                id="new-opt-name"
                value={newOptionName}
                onChange={(e) => setNewOptionName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                    e.preventDefault()
                    addOption()
                  }
                }}
                placeholder={t.newAxisPlaceholder}
                className="w-40"
              />
            </div>
            <Select value={newOptionType} onValueChange={(v) => setNewOptionType(v as 'text' | 'color')}>
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="text">{t.selectText}</SelectItem>
                <SelectItem value="color">{t.selectColor}</SelectItem>
              </SelectContent>
            </Select>
            <Button type="button" variant="outline" onClick={addOption}>
              <Plus className="size-4" />
              {t.addAxis}
            </Button>
          </div>

          {hasAxes && (
            <Button type="button" variant="secondary" className="w-fit" onClick={generateMatrix}>
              <RefreshCw className="size-4" />
              {t.generateMatrix}
            </Button>
          )}
        </CardContent>
      </Card>

      {variants.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              {t.combinationsTitle} ({variants.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {variants.map((v, i) => (
              <div
                key={i}
                className="grid grid-cols-1 gap-2 rounded-lg border border-border p-3 md:grid-cols-[1.3fr_repeat(4,1fr)] md:items-end"
              >
                <div className="flex flex-col gap-1">
                  <Label className="text-xs">{t.combinationLabel}</Label>
                  <span className="flex items-center gap-1 text-sm font-medium">
                    {labelFor(v.options)}
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-7 text-destructive hover:text-destructive"
                      aria-label={`${t.removeCombinationAria} ${labelFor(v.options)}`}
                      onClick={() => removeVariant(v.options)}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </span>
                </div>
                <div className="flex flex-col gap-1">
                  <Label htmlFor={`v-price-${i}`} className="text-xs">
                    {t.priceLabel} ({currency})
                  </Label>
                  <Input
                    id={`v-price-${i}`}
                    inputMode="decimal"
                    type="number"
                    min="0"
                    step="0.01"
                    value={v.price}
                    onChange={(e) => updateVariant(v.options, { price: e.target.value })}
                    placeholder="0"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <Label htmlFor={`v-old-${i}`} className="text-xs">
                    {t.oldPriceLabel}
                  </Label>
                  <Input
                    id={`v-old-${i}`}
                    inputMode="decimal"
                    value={v.oldPrice ?? ''}
                    onChange={(e) => updateVariant(v.options, { oldPrice: e.target.value })}
                    placeholder="—"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <Label htmlFor={`v-qty-${i}`} className="text-xs">
                    {t.quantityLabel}
                  </Label>
                  <Input
                    id={`v-qty-${i}`}
                    inputMode="numeric"
                    value={String(v.quantity)}
                    onChange={(e) =>
                      updateVariant(v.options, { quantity: Math.max(0, Math.trunc(Number(e.target.value) || 0)) })
                    }
                    placeholder="0"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <Label htmlFor={`v-sku-${i}`} className="text-xs">
                    {t.skuLabel}
                  </Label>
                  <Input
                    id={`v-sku-${i}`}
                    value={v.sku ?? ''}
                    onChange={(e) => updateVariant(v.options, { sku: e.target.value })}
                    placeholder="—"
                  />
                </div>
                <div className="flex flex-col gap-1 md:col-span-5">
                  <Label className="text-xs">{t.variantImageLabel}</Label>
                  <ImageUploader
                    size="sm"
                    value={v.image ?? null}
                    onChange={(url) => updateVariant(v.options, { image: url ?? '' })}
                  />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
