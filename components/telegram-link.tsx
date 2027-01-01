'use client'

import { useEffect, useRef, useState } from 'react'
import { Loader2, Send } from 'lucide-react'
import { isMyLinkUsed } from '@/app/actions/chat'
import { Button } from '@/components/ui/button'
import { useAdminI18n } from '@/lib/i18n/admin/context'

const ASK_EVERY = 3000
/** The server takes the code for half an hour. */
const LIVES = 30 * 60_000

/** A link and a QR code to the bot; notices by itself that "Start" was pressed. */
export function TelegramLink({ username, code, group = false, onDone, onExpire }: {
  username: string
  code: string
  group?: boolean
  onDone: () => void
  onExpire: () => void
}) {
  const t = useAdminI18n().dict.staffBot
  const url = `https://t.me/${username}?${group ? 'startgroup' : 'start'}=${code}`
  const [qr, setQr] = useState<{ url: string; image: string } | null>(null)
  const end = useRef({ onDone, onExpire })
  useEffect(() => {
    end.current = { onDone, onExpire }
  })

  useEffect(() => {
    let stopped = false
    import('qrcode')
      .then((m) => m.toDataURL(url, { width: 180, margin: 1, color: { dark: '#111111', light: '#ffffff' } }))
      .then((image) => !stopped && setQr({ url, image }), () => undefined)
    return () => {
      stopped = true
    }
  }, [url])

  useEffect(() => {
    const until = Date.now() + LIVES
    let timer: ReturnType<typeof setTimeout>
    let stopped = false
    const ask = async () => {
      const used = !document.hidden && (await isMyLinkUsed().catch(() => false))
      if (stopped) return
      if (used) return end.current.onDone()
      if (Date.now() > until) return end.current.onExpire()
      timer = setTimeout(ask, ASK_EVERY)
    }
    timer = setTimeout(ask, ASK_EVERY)
    return () => {
      stopped = true
      clearTimeout(timer)
    }
  }, [code])

  return (
    <div className="flex flex-col gap-3 rounded-lg bg-muted/50 p-3" data-testid="telegram-link">
      <p className="text-sm text-foreground">{group ? t.groupHint : t.linkHint}</p>
      <div className="flex flex-wrap items-center gap-4">
        {qr?.url === url && (
          // eslint-disable-next-line @next/next/no-img-element -- a data: picture made here
          <img src={qr.image} alt={t.qr} width={120} height={120} className="hidden rounded-md sm:block" />
        )}
        <div className="flex flex-col items-start gap-3">
          <Button asChild size="sm">
            <a href={url} target="_blank" rel="noreferrer">
              <Send className="size-4" /> {t.open}
            </a>
          </Button>
          <p className="flex items-center gap-2 text-xs text-muted-foreground" role="status">
            <Loader2 className="size-3.5 animate-spin" /> {t.waiting}
          </p>
        </div>
      </div>
    </div>
  )
}
