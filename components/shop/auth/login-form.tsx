'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'
import { Loader2 } from 'lucide-react'
import { authClient } from '@/lib/auth-client'
import { useAuthDialog } from '@/components/shop/auth/auth-dialog'
import { useI18n } from '@/lib/i18n/client'
import { localizedPath } from '@/lib/i18n/config'
import { authCallFailed } from '@/lib/shop/action-failed'
import { afterLoginPath, googleLoginFailed } from '@/lib/shop/after-login'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export function LoginForm() {
  const { dict: t, locale } = useI18n()
  const pathname = usePathname()
  const search = useSearchParams().toString()
  const authDialog = useAuthDialog()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(googleLoginFailed(pathname, search) ? t.auth.googleFailed : null)
  const [loading, setLoading] = useState(false)

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)
    const { error } = await authClient.signIn
      .email({ email: email.trim().toLowerCase(), password })
      .catch(authCallFailed)
    setLoading(false)
    if (error) {
      // 429 = triggered the brute-force protection (5 attempts / 2 minutes).
      if (error.status === 0) setError(t.account.genericError)
      else setError(error.status === 429 ? t.auth.tooManyAttempts : t.auth.invalidCredentials)
      return
    }
    // Use a hard navigation instead of the client router: it guarantees the
    // fresh session cookie is sent with the request and avoids stale router
    // cache showing the logged-out UI after sign-in.
    window.location.assign(afterLoginPath(window.location.pathname, window.location.search, locale))
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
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
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="password">{t.auth.passwordLabel}</Label>
          <Link
            href={localizedPath('/account/forgot-password', locale)}
            onClick={() => authDialog?.closeDialog()}
            className="text-xs text-muted-foreground hover:text-primary hover:underline"
          >
            {t.auth.forgotPasswordLink}
          </Link>
        </div>
        <Input
          id="password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          autoComplete="current-password"
        />
      </div>
      {error && (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      )}
      <Button type="submit" disabled={loading} size="lg" className="w-full">
        {loading && <Loader2 className="size-4 animate-spin" />}
        {t.auth.loginButton}
      </Button>
    </form>
  )
}
