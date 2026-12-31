'use client'

import { useState } from 'react'
import { Loader2, Phone } from 'lucide-react'
import { saveCustomerPhone } from '@/app/actions/shop-auth'
import { formatUaPhoneInput, normalizeUaPhone } from '@/lib/shop/phone'
import { useI18n } from '@/lib/i18n/client'
import { accountError } from '@/lib/i18n/account-errors'
import { actionFailed } from '@/lib/shop/action-failed'
import { signOut } from '@/lib/auth-client'
import { localizedPath } from '@/lib/i18n/config'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'

// Blocking dialog shown to customers without a phone number (e.g. after a
// Google sign-up). The customer must either save a phone number or sign out.
export function PhoneRequiredDialog() {
  const { dict, locale } = useI18n()
  const t = dict.auth
  const [phone, setPhone] = useState('+380')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    const norm = normalizeUaPhone(phone)
    if (!norm) return setError(t.invalidPhoneFormat)
    setLoading(true)
    const res = await saveCustomerPhone(norm).catch(actionFailed)
    setLoading(false)
    if (!res.success) return setError(accountError(res.error, locale) ?? t.phoneSaveError)
    setDone(true)
    // Refresh so server components pick up the saved phone.
    window.location.reload()
  }

  async function onExit() {
    await signOut().catch(() => undefined)
    window.location.href = localizedPath('/', locale)
  }

  return (
    <Dialog open={!done}>
      <DialogContent
        className="tpl-pop sm:max-w-md [&>button]:hidden"
        onInteractOutside={(e) => e.preventDefault()}
        onEscapeKeyDown={(e) => e.preventDefault()}
      >
        <DialogHeader>
          <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-primary/10">
            <Phone className="size-6 text-primary" />
          </div>
          <DialogTitle className="text-center">{t.phoneRequiredTitle}</DialogTitle>
          <DialogDescription className="text-center">{t.phoneRequiredDescription}</DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="required-phone">{t.phoneLabel}</Label>
            <Input
              id="required-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(formatUaPhoneInput(e.target.value))}
              placeholder="+380 67 123 45 67"
              required
              autoComplete="tel"
              autoFocus
            />
          </div>
          {error && (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          )}
          <Button type="submit" size="lg" disabled={loading} className="w-full">
            {loading && <Loader2 className="size-4 animate-spin" />}
            {t.phoneSave}
          </Button>
          <Button type="button" variant="ghost" size="lg" onClick={onExit} className="w-full">
            {t.phoneExit}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}
