'use client'

import { useEffect, useRef } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { toast } from '@/lib/admin-toast'
import { useAdminI18n } from '@/lib/i18n/admin/context'
import { beep } from '@/lib/beep'

/** A sound and a message when a visitor writes while the admin is open on another page. */
export function ChatAlert() {
  const router = useRouter()
  const { dict } = useAdminI18n()
  const onChatPage = usePathname() === '/admin/chat'
  const last = useRef(0)

  useEffect(() => {
    let cancelled = false
    async function check() {
      try {
        const res = await fetch('/api/admin/chat?count', { cache: 'no-store' })
        if (!res.ok || cancelled) return
        const { unread } = ((await res.json()) as { data: { unread: number } }).data
        if (unread > last.current) {
          beep()
          if (!onChatPage) {
            toast.success(dict.chat.newMessage, {
              action: { label: dict.chat.open, onClick: () => router.push('/admin/chat') },
            })
          }
        }
        last.current = unread
      } catch {
        /* transient poll failure: try again next tick */
      }
    }
    void check()
    const timer = setInterval(check, 20_000)
    return () => {
      cancelled = true
      clearInterval(timer)
    }
  }, [dict, onChatPage, router])

  return null
}
