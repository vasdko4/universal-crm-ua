'use client'

import { useCallback, useTransition } from 'react'
import { unstable_isUnrecognizedActionError, unstable_rethrow } from 'next/navigation'
import { toast } from 'sonner'
import { useAdminI18n } from '@/lib/i18n/admin/context'

/**
 * useTransition for admin actions. React sends an error thrown inside a
 * transition to the nearest error boundary, so a lost connection replaced the
 * whole page, unsaved form included, with the error screen. Here it is a toast.
 */
export function useAdminTransition(): [boolean, (action: () => unknown) => void] {
  const [isPending, startTransition] = useTransition()
  const { dict } = useAdminI18n()
  const message = dict.common.actionFailed
  const run = useCallback(
    (action: () => unknown) => {
      startTransition(async () => {
        try {
          await action()
        } catch (e) {
          // Redirects and notFound() are thrown too and belong to Next.
          unstable_rethrow(e)
          // The store was updated: components/stale-version-notice.tsx says so.
          if (unstable_isUnrecognizedActionError(e)) return
          console.error('[admin-action]', e)
          toast.error(message)
        }
      })
    },
    [message],
  )
  return [isPending, run]
}
