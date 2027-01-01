'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { authClient } from '@/lib/auth-client'
import { authCallFailed } from '@/lib/shop/action-failed'
import { currentUserRequiresTwoFactor, verifyStaffTwoFactorLogin } from '@/app/actions/staff-2fa'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card } from '@/components/ui/card'
import { Store, Loader2 } from 'lucide-react'
import type { AdminDictionary } from '@/lib/i18n/admin/dictionaries'

export function SignInForm({
  storeName,
  copy,
  actionFailedText,
  initialNeedsOtp = false,
}: {
  storeName: string
  copy: AdminDictionary['signIn']
  actionFailedText: string
  initialNeedsOtp?: boolean
}) {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [needsOtp, setNeedsOtp] = useState(initialNeedsOtp)
  const [otp, setOtp] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)

    const { error } = await authClient.signIn.email({ email, password }).catch(authCallFailed)
    if (error) {
      setLoading(false)
      if (error.status === 0) setError(actionFailedText)
      else setError(error.status === 429 ? copy.tooMany : copy.invalid)
      return
    }
    // null: the answer was lost. The admin layout asks for the code anyway.
    const requires = await currentUserRequiresTwoFactor().catch(() => null)
    if (requires === null) {
      setLoading(false)
      setError(actionFailedText)
      return
    }
    if (requires) {
      setNeedsOtp(true)
      setLoading(false)
      return
    }
    setLoading(false)
    router.push('/admin')
    router.refresh()
  }

  const handleOtp = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)
    const res = await verifyStaffTwoFactorLogin(otp).catch(() => ({ ok: false as const, error: actionFailedText }))
    setLoading(false)
    if (!res.ok) {
      setError(res.error ?? copy.invalid)
      return
    }
    router.push('/admin')
    router.refresh()
  }

  return (
    <main className="flex min-h-svh items-center justify-center bg-muted/40 px-4">
      <Card className="w-full max-w-sm p-6">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-3 flex size-12 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Store className="size-6" />
          </div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground text-balance">
            {storeName}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground text-pretty">{copy.subtitle}</p>
        </div>

        {needsOtp ? (
        <form onSubmit={handleOtp} className="flex flex-col gap-4">
          <p className="text-sm font-medium text-foreground">{copy.twoFactorTitle}</p>
          <p className="text-xs text-muted-foreground">{copy.twoFactorHint}</p>
          <Input
            value={otp}
            onChange={(e) => setOtp(e.target.value.slice(0, 11))}
            autoComplete="one-time-code"
            aria-label={copy.twoFactorTitle}
            maxLength={11}
            required
          />
          {error && (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          )}
          <Button type="submit" disabled={loading} className="w-full">
            {loading && <Loader2 className="size-4 animate-spin" />}
            {copy.twoFactorSubmit}
          </Button>
        </form>
        ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="password">{copy.password}</Label>
            <Input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
              autoComplete="current-password"
            />
          </div>

          {error && (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          )}

          <Button type="submit" disabled={loading} className="w-full">
            {loading && <Loader2 className="size-4 animate-spin" />}
            {copy.submit}
          </Button>
        </form>
        )}
      </Card>
    </main>
  )
}
