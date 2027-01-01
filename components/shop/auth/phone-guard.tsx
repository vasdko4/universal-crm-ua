'use client'

import { PhoneRequiredDialog } from '@/components/shop/auth/phone-required-dialog'
import { useSession } from '@/lib/auth-client'

/**
 * Asks a customer who came through Google for the phone, right after the first
 * sign-in; staff are never asked. Decided in the browser: a CDN may keep the
 * page made for one customer, and this window cannot be closed, so everybody
 * would be locked out.
 */
export function PhoneGuard() {
  const user = useSession().data?.user as { role?: string | null; phone?: string | null } | undefined
  return user?.role === 'customer' && !user.phone?.trim() && <PhoneRequiredDialog />
}
