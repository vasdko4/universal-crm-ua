'use client'

import { useAdminI18n } from '@/lib/i18n/admin/context'

/** What the server reads as "erase the stored secret"; an empty field keeps it. */
export const CLEAR_SECRET = '__CLEAR__'

/** Under a secret field: erases the stored value on the next save. */
export function SecretClear({
  value,
  onChange,
  disabled,
}: {
  value: string
  onChange: (value: string) => void
  disabled?: boolean
}) {
  const { dict } = useAdminI18n()
  const marked = value === CLEAR_SECRET
  if (value && !marked) return null
  return (
    <p className="text-xs text-muted-foreground">
      {marked && <span className="text-destructive">{dict.common.secretWillClear} </span>}
      <button
        type="button"
        className="underline underline-offset-2 hover:text-foreground disabled:opacity-50"
        disabled={disabled}
        onClick={() => onChange(marked ? '' : CLEAR_SECRET)}
      >
        {marked ? dict.common.secretKeep : dict.common.secretClear}
      </button>
    </p>
  )
}
