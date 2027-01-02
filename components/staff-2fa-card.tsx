'use client'

import { copyText } from '@/lib/copy-text'
import { useState } from 'react'
import { useAdminTransition } from '@/lib/hooks/use-admin-transition'
import { toast } from '@/lib/admin-toast'
import {
  beginStaffTwoFactor,
  confirmStaffTwoFactor,
  disableStaffTwoFactor,
  regenerateRecoveryCodes,
  setStaffTwoFactorRequired,
} from '@/app/actions/staff-2fa'
import { Switch } from '@/components/ui/switch'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAdminI18n } from '@/lib/i18n/admin/context'

export function StaffTwoFactorCard({
  enabled,
  recoveryLeft,
  required,
  isOwner,
}: {
  enabled: boolean
  recoveryLeft: number
  required: boolean
  isOwner: boolean
}) {
  const { dict } = useAdminI18n()
  const t = dict.twoFactor
  const [pending, start] = useAdminTransition()
  const [secret, setSecret] = useState<string | null>(null)
  const [otpauth, setOtpauth] = useState<string | null>(null)
  // SECURITY: the QR is rendered locally only. An earlier version used the
  // api.qrserver.com hosted renderer as the first paint — the otpauth URI
  // embeds the raw TOTP secret, so the browser leaked it to a third party
  // (and their logs) before the local render replaced the image.
  const [qrCache, setQrCache] = useState<{ otpauth: string; url: string } | null>(null)
  const [qrFailed, setQrFailed] = useState(false)
  const qr = otpauth && qrCache?.otpauth === otpauth ? qrCache.url : null
  const [code, setCode] = useState('')
  const [on, setOn] = useState(enabled)
  const [left, setLeft] = useState(recoveryLeft)
  const [codes, setCodes] = useState<string[] | null>(null)
  const [must, setMust] = useState(required)
  // An enrolled user may type a recovery code instead of the 6 digits.
  const codeReady = secret ? /^\d{6}$/.test(code) : code.replace(/[\s-]/g, '').length >= 6

  function showCodes(list: string[] | undefined) {
    setCodes(list ?? null)
    setLeft(list?.length ?? 0)
  }

  function regenerate() {
    start(async () => {
      const res = await regenerateRecoveryCodes(code)
      if (!res.ok) {
        toast.error(res.error)
        return
      }
      showCodes(res.recoveryCodes)
      setCode('')
    })
  }

  function toggleRequired(next: boolean) {
    start(async () => {
      const res = await setStaffTwoFactorRequired(next)
      if (!res.ok) {
        toast.error(res.error)
        return
      }
      setMust(next)
      toast.success(t.requireSaved)
    })
  }

  async function copyCodes() {
    try {
      await copyText((codes ?? []).join('\n'))
      toast.success(t.recoveryCopied)
    } catch {
      // Clipboard blocked: the codes are on screen anyway.
    }
  }

  function startEnroll() {
    start(async () => {
      const res = await beginStaffTwoFactor()
      if (!res.ok) {
        toast.error(res.error)
        return
      }
      setSecret(res.secret)
      setOtpauth(res.otpauth)
      // The QR is generated here, in the event handler, not in an effect:
      // the otpauth URI only ever becomes non-null at this point.
      setQrFailed(false)
      try {
        const mod = await import('qrcode')
        const url = await mod.toDataURL(res.otpauth, {
          width: 220,
          margin: 1,
          color: { dark: '#111111', light: '#ffffff' },
        })
        setQrCache({ otpauth: res.otpauth, url })
      } catch {
        // No hosted fallback on purpose (see SECURITY note above) — the
        // manual secret below is the fallback.
        setQrFailed(true)
      }
    })
  }

  function confirm() {
    start(async () => {
      const res = await confirmStaffTwoFactor(code)
      if (!res.ok) {
        toast.error(res.error)
        return
      }
      toast.success(t.enabledToast)
      setOn(true)
      showCodes(res.recoveryCodes)
      setSecret(null)
      setOtpauth(null)
      setQrCache(null)
      setCode('')
    })
  }

  function disable() {
    start(async () => {
      const res = await disableStaffTwoFactor(code)
      if (!res.ok) {
        toast.error(res.error)
        return
      }
      toast.success(t.disabledToast)
      setOn(false)
      setCode('')
      showCodes(undefined)
    })
  }

  return (
    <div className="rounded-xl border border-border bg-card p-4">
      {must && !on && (
        <p className="mb-3 rounded-lg bg-destructive/10 p-3 text-sm text-destructive" role="alert">
          {t.mustEnroll}
        </p>
      )}
      <p className="text-sm font-medium text-foreground">{t.title}</p>
      <p className="mt-1 text-xs text-muted-foreground">{on ? t.enabledHint : t.disabledHint}</p>
      {secret && otpauth && (
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-start">
          <div className="flex size-[180px] shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-white p-2">
            {qr ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={qr} alt="2FA QR" width={180} height={180} className="size-full object-contain" />
            ) : qrFailed ? (
              <span className="px-2 text-center text-xs text-muted-foreground">{t.qrManualFallback}</span>
            ) : (
              <span className="text-xs text-muted-foreground">QR…</span>
            )}
          </div>
          <div className="min-w-0 space-y-2">
            <p className="text-xs text-muted-foreground">{t.scanHint}</p>
            <p className="break-all font-mono text-xs text-foreground">{secret}</p>
            <a className="text-xs text-primary underline" href={otpauth}>
              {t.openInApp}
            </a>
          </div>
        </div>
      )}
      <div className="mt-3 flex flex-wrap items-end gap-2">
        {!on && !secret && (
          <Button size="sm" onClick={startEnroll} disabled={pending}>
            {t.enable}
          </Button>
        )}
        {(secret || on) && (
          <>
            <Input
              className={secret ? 'w-28' : 'w-full sm:w-52'}
              value={code}
              onChange={(e) => setCode(e.target.value.slice(0, 11))}
              placeholder={secret ? '000000' : t.codePlaceholder}
              aria-label={secret ? t.title : t.codePlaceholder}
              autoComplete="one-time-code"
              maxLength={secret ? 6 : 11}
            />
            {secret ? (
              <Button size="sm" onClick={confirm} disabled={pending || !codeReady}>
                {t.confirm}
              </Button>
            ) : (
              <>
                <Button size="sm" variant="outline" onClick={regenerate} disabled={pending || !codeReady}>
                  {t.recoveryRegenerate}
                </Button>
                <Button size="sm" variant="outline" onClick={disable} disabled={pending || !codeReady}>
                  {t.disable}
                </Button>
              </>
            )}
          </>
        )}
      </div>
      {on && !codes && (
        <p className="mt-3 text-xs text-muted-foreground">{t.recoveryLeft.replace('{{count}}', String(left))}</p>
      )}
      {codes && (
        <div className="mt-4 rounded-lg border border-border p-3">
          <p className="text-sm font-medium text-foreground">{t.recoveryTitle}</p>
          <p className="mt-1 text-xs text-muted-foreground">{t.recoveryHint}</p>
          <ul className="my-3 grid grid-cols-2 gap-2 font-mono text-sm text-foreground">
            {codes.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
          <Button size="sm" variant="outline" onClick={copyCodes}>
            {t.recoveryCopy}
          </Button>
        </div>
      )}
      {isOwner && (
        <div className="mt-4 flex items-center justify-between gap-4 border-t border-border pt-4">
          <div>
            <p className="text-sm font-medium text-foreground">{t.requireTitle}</p>
            <p className="text-xs text-muted-foreground">{t.requireHint}</p>
          </div>
          <Switch checked={must} disabled={pending} onCheckedChange={toggleRequired} aria-label={t.requireTitle} />
        </div>
      )}
    </div>
  )
}
