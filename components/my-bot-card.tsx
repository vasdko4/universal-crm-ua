'use client'

import { useEffect, useState } from 'react'
import { CheckCircle2, Loader2, Send } from 'lucide-react'
import { getMyBot, linkMyBot, unlinkMyBot, type MyBot } from '@/app/actions/chat'
import { Button } from '@/components/ui/button'
import { toast } from '@/lib/admin-toast'
import { useAdminI18n } from '@/lib/i18n/admin/context'

/** Links the signed-in staff member's own Telegram to the bot of the shop (lib/bot). */
export function MyBotCard() {
  const { dict } = useAdminI18n()
  const t = dict.staffBot
  const [state, setState] = useState<MyBot | null>(null)
  const [code, setCode] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let stopped = false
    getMyBot().then((s) => !stopped && setState(s), () => !stopped && toast.error(dict.common.actionFailed))
    return () => {
      stopped = true
    }
  }, [dict])

  async function run(work: () => Promise<string | null>) {
    setBusy(true)
    try {
      setCode(await work())
      setState(await getMyBot())
    } catch {
      toast.error(dict.common.actionFailed)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4">
      <div>
        <p className="text-sm font-medium text-foreground">{t.title}</p>
        <p className="text-xs text-muted-foreground">{t.desc}</p>
      </div>
      {!state && <Loader2 className="size-4 animate-spin text-muted-foreground" />}
      {state && !state.ready && <p className="text-sm text-foreground">{t.notReady}</p>}
      {state?.linked && (
        <p className="flex items-center gap-2 text-sm text-foreground">
          <CheckCircle2 className="size-4 shrink-0 text-success" /> {t.linked} {state.telegramName}
        </p>
      )}
      {state?.ready && code && !state.linked && <p className="text-sm text-foreground">{t.linkHint}</p>}
      {state?.ready && (
        <div className="flex flex-wrap gap-2">
          {state.linked || code ? (
            <Button asChild size="sm">
              <a href={`https://t.me/${state.username}${state.linked ? '' : `?start=${code}`}`} target="_blank" rel="noreferrer">
                <Send className="size-4" /> {t.open}
              </a>
            </Button>
          ) : (
            <Button type="button" size="sm" disabled={busy} onClick={() => run(linkMyBot)}>
              <Send className="size-4" /> {t.link}
            </Button>
          )}
          {code && !state.linked && (
            <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => run(async () => code)}>{t.refresh}</Button>
          )}
        </div>
      )}
      {state?.linked && (
        <Button type="button" size="sm" variant="outline" className="self-start" disabled={busy} onClick={() => run(async () => unlinkMyBot().then(() => null))}>{t.unlink}</Button>
      )}
    </section>
  )
}
