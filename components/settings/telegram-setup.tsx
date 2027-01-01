'use client'

import { useEffect, useState } from 'react'
import { CheckCircle2, Loader2, Plug, Send, TriangleAlert, Users } from 'lucide-react'
import { linkMyBot } from '@/app/actions/chat'
import { connectTelegramBot, getTelegramSetup, sendTestTelegram, type TelegramSetup as Setup } from '@/app/actions/notifications'
import { TelegramLink } from '@/components/telegram-link'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { toast } from '@/lib/admin-toast'
import { useAdminI18n } from '@/lib/i18n/admin/context'
import { SecretClear } from './secret-clear'
import type { SectionProps } from './settings-types'

type Chat = 'main' | 'group'

/** The bot of the shop: its token, then one link instead of looking for a Chat ID. */
export function TelegramSetup({ data, setData, t }: SectionProps) {
  const { dict, canWrite } = useAdminI18n()
  const canEdit = canWrite('settings')
  const n = data.notifications
  const set = (patch: Partial<typeof n>) => setData((d) => ({ ...d, notifications: { ...d.notifications, ...patch } }))
  const [setup, setSetup] = useState<Setup | null>(null)
  const [token, setToken] = useState('')
  const [changing, setChanging] = useState(false)
  const [link, setLink] = useState<{ kind: Chat; code: string } | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let stopped = false
    getTelegramSetup().then((s) => !stopped && setSetup(s), () => !stopped && toast.error(dict.common.actionFailed))
    return () => {
      stopped = true
    }
  }, [dict])

  async function run(work: () => Promise<void>) {
    setBusy(true)
    try {
      await work()
    } catch {
      toast.error(dict.common.actionFailed)
    } finally {
      setBusy(false)
    }
  }

  const connect = (fresh?: string) =>
    run(async () => {
      const res = await connectTelegramBot(fresh)
      if (!res.success) return void toast.error(res.error)
      if (fresh) {
        // The server has switched them on with the new token; a later save must not undo it.
        set({ telegramEnabled: true })
        setToken('')
        setChanging(false)
      }
      setSetup(await getTelegramSetup())
    })

  const begin = (kind: Chat) => run(async () => setLink({ kind, code: await linkMyBot(kind) }))

  const linked = () =>
    run(async () => {
      setLink(null)
      const next = await getTelegramSetup()
      setSetup(next)
      if (!next.main?.name) return void toast.error(dict.common.actionFailed)
      set({ telegramEnabled: true })
      toast.success(t.tgDone)
    })

  const bot = setup?.bot
  const main = setup?.main
  const askToken = bot && (changing || bot.state === 'no_token' || bot.state === 'bad_token')

  return (
    <div className="flex flex-col gap-4 rounded-lg border border-border p-4">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-foreground">{t.telegramTitle}</p>
          <p className="text-xs text-muted-foreground">{t.telegramDesc}</p>
        </div>
        <Switch aria-label={t.telegramTitle} checked={n.telegramEnabled} disabled={!canEdit} onCheckedChange={(v) => set({ telegramEnabled: v })} />
      </div>

      {!bot && <Loader2 className="size-4 animate-spin text-muted-foreground" />}

      {bot && bot.state !== 'no_token' && (
        <p className="flex items-start gap-2 text-sm text-foreground">
          {bot.state === 'on' ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" /> : <TriangleAlert className="mt-0.5 size-4 shrink-0 text-warning" />}
          <span>
            {bot.username && <strong>@{bot.username}: </strong>}
            {bot.state === 'on' ? t.tgBotOn : bot.state === 'bad_token' ? t.tgBadToken : t.chatBot[bot.state].replace('{host}', bot.foreignHost ?? '')}
            {bot.lastError && <span className="block text-xs text-muted-foreground">{bot.lastError}</span>}
          </span>
        </p>
      )}

      {askToken && (
        <form
          className="flex flex-col gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            void connect(token)
          }}
        >
          <Label htmlFor="telegram-token">{t.telegramTokenLabel}</Label>
          <Input
            id="telegram-token"
            type="password"
            name="telegram-bot-token"
            autoComplete="new-password"
            data-1p-ignore
            data-lpignore="true"
            data-bwignore
            data-form-type="other"
            value={token}
            placeholder="123456789:AAF..."
            disabled={!canEdit}
            onChange={(e) => setToken(e.target.value)}
          />
          <p className="text-xs text-muted-foreground">
            {t.tgTokenSteps}{' '}
            <a href="https://t.me/BotFather" target="_blank" rel="noreferrer" className="text-primary underline underline-offset-2">@BotFather</a>
          </p>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" size="sm" disabled={busy || !canEdit || !token.trim()}>
              {busy ? <Loader2 className="size-4 animate-spin" /> : <Plug className="size-4" />} {t.tgConnect}
            </Button>
            {changing && <Button type="button" size="sm" variant="ghost" onClick={() => setChanging(false)}>{dict.common.cancel}</Button>}
          </div>
        </form>
      )}

      {bot?.state === 'off' && !askToken && (
        <Button type="button" size="sm" className="self-start" disabled={busy || !canEdit} onClick={() => connect()}>
          {busy ? <Loader2 className="size-4 animate-spin" /> : <Plug className="size-4" />} {t.tgConnect}
        </Button>
      )}

      {bot && bot.state !== 'no_token' && !askToken && (
        <div className="flex flex-col gap-3 border-t border-border pt-4">
          <div>
            <p className="text-sm font-medium text-foreground">{t.tgWhere}</p>
            <p className="text-sm text-foreground" data-testid="telegram-main">
              {main?.name ? <strong>{main.group ? `${t.tgGroup}: ${main.name}` : main.name}</strong> : main ? t.tgUnreachable : t.tgNobody}
            </p>
          </div>
          {bot.state === 'on' && !link && (
            <div className="flex flex-wrap gap-2">
              <Button type="button" size="sm" variant={main?.name ? 'outline' : 'default'} disabled={busy || !canEdit} onClick={() => begin('main')}>
                <Send className="size-4" /> {dict.staffBot.link}
              </Button>
              <Button type="button" size="sm" variant="outline" disabled={busy || !canEdit} onClick={() => begin('group')}>
                <Users className="size-4" /> {t.tgLinkGroup}
              </Button>
            </div>
          )}
          {bot.username && link && (
            <>
              <TelegramLink username={bot.username} code={link.code} group={link.kind === 'group'} onDone={linked} onExpire={() => setLink(null)} />
              <Button type="button" size="sm" variant="ghost" className="self-start" onClick={() => setLink(null)}>{dict.common.cancel}</Button>
            </>
          )}
          {main && !link && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="self-start"
              disabled={busy || !canEdit}
              onClick={() =>
                run(async () => {
                  const res = await sendTestTelegram()
                  if (res.success) toast.success(t.toastTelegramSent)
                  else toast.error(res.error ?? t.toastTelegramError)
                })
              }
            >
              <Send className="size-4" /> {t.testButton}
            </Button>
          )}
          <details className="text-sm">
            <summary className="cursor-pointer text-xs text-muted-foreground">{t.tgManual}</summary>
            <div className="flex flex-col gap-3 pt-3">
              <div className="flex flex-col gap-2">
                <Label htmlFor="telegram-chat-id">{t.telegramChatIdLabel}</Label>
                <Input
                  id="telegram-chat-id"
                  value={n.telegramChatId}
                  placeholder={t.telegramChatIdPlaceholder}
                  disabled={!canEdit}
                  onChange={(e) => set({ telegramChatId: e.target.value })}
                />
                <p className="text-xs text-muted-foreground">{t.telegramChatIdHint}</p>
                <SecretClear value={n.telegramChatId} onChange={(telegramChatId) => set({ telegramChatId })} disabled={!canEdit} />
              </div>
              <div className="flex flex-col items-start gap-2">
                <Button type="button" size="sm" variant="outline" disabled={!canEdit} onClick={() => setChanging(true)}>{t.tgChangeToken}</Button>
                <div>
                  <p className="text-xs text-muted-foreground">{t.telegramTokenLabel}:</p>
                  <SecretClear value={n.telegramBotToken} onChange={(telegramBotToken) => set({ telegramBotToken })} disabled={!canEdit} />
                </div>
              </div>
            </div>
          </details>
        </div>
      )}
    </div>
  )
}
