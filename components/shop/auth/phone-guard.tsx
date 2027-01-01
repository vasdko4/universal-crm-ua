'use client'

import { useEffect, useState } from 'react'
import { needsPhone } from '@/app/actions/shop-auth'
import { PhoneRequiredDialog } from '@/components/shop/auth/phone-required-dialog'
import { useSession } from '@/lib/auth-client'

/**
 * Asks a customer who came through Google for the phone, right after the first
 * sign-in. Decided in the browser: a CDN may keep the page made for one
 * customer, and this window cannot be closed, so everybody would be locked out.
 */
export function PhoneGuard() {
  const userId = useSession().data?.user.id
  const [asked, setAsked] = useState<string | null>(null)
  useEffect(() => {
    if (!userId) return
    let current = true
    needsPhone()
      .then((ask) => current && setAsked(ask ? userId : null))
      // No answer: the next page asks again.
      .catch(() => {})
    return () => {
      current = false
    }
  }, [userId])
  return asked !== null && asked === userId && <PhoneRequiredDialog />
}
