'use client'

import { useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from '@/lib/admin-toast'
import { useAdminI18n } from '@/lib/i18n/admin/context'
import { activeOrdersState } from '@/app/actions/admin-search'

function beep() {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctx) return
    const ctx = new Ctx()
    const oscillator = ctx.createOscillator()
    const gain = ctx.createGain()
    oscillator.type = 'sine'
    oscillator.frequency.value = 880
    gain.gain.setValueAtTime(0.15, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6)
    oscillator.connect(gain).connect(ctx.destination)
    oscillator.start()
    oscillator.stop(ctx.currentTime + 0.6)
    oscillator.onended = () => void ctx.close()
  } catch {
    /* audio blocked until the admin interacts with the page */
  }
}

/**
 * Polls for new orders while the admin is open; on a new order plays a
 * short sound and shows a toast linking to the orders list.
 */
export function NewOrderAlert() {
  const router = useRouter()
  const { dict } = useAdminI18n()
  const last = useRef<{ count: number; newestId: number } | null>(null)

  useEffect(() => {
    let cancelled = false
    async function check() {
      try {
        const now = await activeOrdersState()
        if (cancelled) return
        if (last.current && (now.count > last.current.count || now.newestId > last.current.newestId)) {
          beep()
          toast.success(dict.orders.newOrderToast, {
            action: {
              label: dict.dashboard.allOrders,
              onClick: () => router.push('/admin/orders'),
            },
          })
          router.refresh()
        }
        last.current = now
      } catch {
        /* transient poll failure: try again next tick */
      }
    }
    void check()
    const interval = setInterval(check, 30_000)
    return () => {
      cancelled = true
      clearInterval(interval)
    }
  }, [dict, router])

  return null
}
