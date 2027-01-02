'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { CheckCircle2, Loader2, Mail } from 'lucide-react'
import { authClient } from '@/lib/auth-client'
import { useI18n } from '@/lib/i18n/client'
import { authCallFailed } from '@/lib/shop/action-failed'
import { localizedPath } from '@/lib/i18n/config'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export function ForgotPasswordForm() {
  const { dict: t, locale } = useI18n()
  const router = useRouter()
  const [step, setStep] = useState<'email' | 'reset'>('email')
  const [email, setEmail] = useState('')
  const [otp, setOtp] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function requestCode(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)
    const { error } = await authClient.forgetPassword
      .emailOtp({ email: email.trim().toLowerCase() })
      .catch(authCallFailed)
    setLoading(false)
    if (error) {
      setError(error.status === 429 ? t.auth.tooManyAttempts : t.auth.couldNotSendCode)
      return
    }
    setInfo(t.auth.codeSent)
    setStep('reset')
  }

  async function resetPassword(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    if (otp.trim().length !== 6) return setError(t.auth.otpMustBe6Digits)
    if (password.length < 8) return setError(t.auth.passwordTooShort)
    setLoading(true)
    const { error } = await authClient.emailOtp
      .resetPassword({ email: email.trim().toLowerCase(), otp: otp.trim(), password })
      .catch(authCallFailed)
    setLoading(false)
    if (error) {
      if (error.status === 0) setError(t.account.genericError)
      else setError(error.status === 429 ? t.auth.tooManyAttempts : t.auth.invalidOrExpiredCode)
      return
    }
    router.push(localizedPath('/account/login', locale))
    router.refresh()
  }

  if (step === 'email') {
    return (
      <form onSubmit={requestCode} className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <Label htmlFor="email">{t.auth.emailLabel}</Label>
          <Input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
          />
        </div>
        {error && (
          <p className="text-sm text-destructive" role="alert">
            {error}
          </p>
        )}
        <Button type="submit" disabled={loading} size="lg" className="w-full">
          {loading ? <Loader2 className="size-4 animate-spin" /> : <Mail className="size-4" />}
          {t.auth.sendCodeButton}
        </Button>
      </form>
    )
  }

  return (
    <form onSubmit={resetPassword} className="flex flex-col gap-4">
      {info && (
        <div className="flex items-start gap-2 rounded-lg bg-primary/10 p-3 text-sm text-foreground">
          <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" />
          <span>{info}</span>
        </div>
      )}
      <div className="flex flex-col gap-2">
        <Label htmlFor="otp">{t.auth.otpLabel}</Label>
        <Input
          id="otp"
          inputMode="numeric"
          maxLength={6}
          value={otp}
          onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
          placeholder="000000"
          className="text-center text-lg tracking-[0.5em]"
          required
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="new-password">{t.auth.newPasswordLabel}</Label>
        <Input
          id="new-password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          minLength={8}
          autoComplete="new-password"
        />
      </div>
      {error && (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      )}
      <Button type="submit" disabled={loading} size="lg" className="w-full">
        {loading && <Loader2 className="size-4 animate-spin" />}
        {t.auth.resetPasswordButton}
      </Button>
      <button
        type="button"
        onClick={() => {
          setError(null)
          setStep('email')
        }}
        className="text-sm text-muted-foreground hover:text-primary hover:underline"
      >
        {t.auth.resendCodeButton}
      </button>
    </form>
  )
}
