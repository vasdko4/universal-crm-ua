'use client'

import { copyText } from '@/lib/copy-text'
import { useCallback, useEffect, useState } from 'react'
import { CheckCircle2, Copy, Loader2, Plug, Plus, Trash2, TriangleAlert } from 'lucide-react'
import {
  addChatOperator,
  connectChatBot,
  getChatSetup,
  removeChatOperator,
  setChatOperatorActive,
  type ChatOperator,
} from '@/app/actions/chat'
import { MyBotCard } from '@/components/my-bot-card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { toast } from '@/lib/admin-toast'
import type { BotStatus } from '@/lib/chat/telegram'
import { useAdminI18n } from '@/lib/i18n/admin/context'
import type { ChatSettings } from '@/lib/store-settings-normalize'
import type { SectionProps } from './settings-types'

/** Live chat on the storefront, the operators and their Telegram. */
export function ChatSection({ data, setData, t }: SectionProps) {
  const { dict, canWrite } = useAdminI18n()
  const canEdit = canWrite('settings')
  const c = data.chat
  const set = (patch: Partial<ChatSettings>) => setData((d) => ({ ...d, chat: { ...d.chat, ...patch } }))

  const [bot, setBot] = useState<BotStatus | null>(null)
  const [operators, setOperators] = useState<ChatOperator[]>([])
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    const setup = await getChatSetup()
    setBot(setup.bot)
    setOperators(setup.operators)
  }, [])

  useEffect(() => {
    let stopped = false
    getChatSetup()
      .then((setup) => {
        if (stopped) return
        setBot(setup.bot)
        setOperators(setup.operators)
      })
      .catch(() => toast.error(dict.common.actionFailed))
    return () => {
      stopped = true
    }
  }, [dict])

  async function run(work: () => Promise<unknown>) {
    setBusy(true)
    try {
      await work()
      await load()
    } catch {
      toast.error(dict.common.actionFailed)
    } finally {
      setBusy(false)
    }
  }

  const link = (code: string) => `https://t.me/${bot?.username ?? ''}?start=${code}`
  const flags: { key: 'enabled' | 'byWorkingHours' | 'contactRequired'; title: string; desc: string }[] = [
    { key: 'enabled', title: t.chatEnabled, desc: t.chatEnabledDesc },
    { key: 'byWorkingHours', title: t.chatHours, desc: t.chatHoursDesc },
    { key: 'contactRequired', title: t.chatContact, desc: t.chatContactDesc },
  ]
  const texts: { key: 'greetingUk' | 'greetingRu' | 'offlineUk' | 'offlineRu'; label: string; placeholder: string }[] = [
    { key: 'greetingUk', label: t.chatGreetingUk, placeholder: 'Вітаємо! Напишіть, і ми допоможемо з вибором.' },
    { key: 'greetingRu', label: t.chatGreetingRu, placeholder: 'Здравствуйте! Напишите, и мы поможем с выбором.' },
    { key: 'offlineUk', label: t.chatOfflineUk, placeholder: 'Зараз ми не на зв’язку. Залиште повідомлення, і ми відповімо в робочий час.' },
    { key: 'offlineRu', label: t.chatOfflineRu, placeholder: 'Сейчас мы не на связи. Оставьте сообщение, и мы ответим в рабочее время.' },
  ]
  const status = bot && t.chatBot[bot.state].replace('{host}', bot.foreignHost ?? '')

  return (
    <div className="flex max-w-xl flex-col gap-6">
      {flags.map(({ key, title, desc }) => (
        <div key={key} className="flex items-center justify-between gap-4 rounded-lg border border-border p-4">
          <div>
            <p className="text-sm font-medium text-foreground">{title}</p>
            <p className="text-xs text-muted-foreground">{desc}</p>
          </div>
          <Switch aria-label={title} checked={c[key]} disabled={!canEdit} onCheckedChange={(v) => set({ [key]: v })} />
        </div>
      ))}

      {texts.map(({ key, label, placeholder }) => (
        <div key={key} className="flex flex-col gap-2">
          <Label htmlFor={`chat-${key}`}>{label}</Label>
          <Textarea id={`chat-${key}`} rows={2} maxLength={500} value={c[key]} placeholder={placeholder} disabled={!canEdit} onChange={(e) => set({ [key]: e.target.value })} />
        </div>
      ))}

      <section className="flex flex-col gap-3 rounded-lg border border-border p-4">
        <div>
          <p className="text-sm font-medium text-foreground">{t.chatTelegram}</p>
          <p className="text-xs text-muted-foreground">{t.chatTelegramDesc}</p>
        </div>
        {!bot ? (
          <Loader2 className="size-4 animate-spin text-muted-foreground" />
        ) : (
          <p className="flex items-start gap-2 text-sm text-foreground">
            {bot.state === 'on' ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" /> : <TriangleAlert className="mt-0.5 size-4 shrink-0 text-warning" />}
            <span>
              {bot.username && <strong>@{bot.username}: </strong>}
              {status}
              {bot.lastError && <span className="block text-xs text-muted-foreground">{bot.lastError}</span>}
            </span>
          </p>
        )}
        {bot?.state === 'off' && (
          <Button type="button" size="sm" className="self-start" disabled={busy || !canEdit} onClick={() => run(async () => {
            const res = await connectChatBot()
            if (res.state !== 'on') toast.error(res.lastError ?? dict.common.actionFailed)
          })}>
            <Plug className="size-4" /> {t.chatConnect}
          </Button>
        )}
      </section>

      {/* Another bot state means another answer about my link. */}
      <MyBotCard key={bot?.state} />

      <section className="flex flex-col gap-3 rounded-lg border border-border p-4">
        <div>
          <p className="text-sm font-medium text-foreground">{t.chatOperators}</p>
          <p className="text-xs text-muted-foreground">{t.chatOperatorsDesc}</p>
        </div>
        {operators.map((o) => (
          <div key={o.id} className="flex flex-col gap-2 rounded-lg bg-muted/50 p-3">
            <div className="flex items-center gap-3">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-foreground">{o.name}</p>
                <p className="truncate text-xs text-muted-foreground">{o.linked ? (o.telegramName || t.chatLinked) : t.chatNotLinked}{o.staff && ` · ${t.chatStaff}`}</p>
              </div>
              <Switch aria-label={`${t.chatOperatorActive}: ${o.name}`} checked={o.active} disabled={busy || !canEdit} onCheckedChange={(v) => run(() => setChatOperatorActive(o.id, v))} />
              <Button type="button" variant="ghost" size="icon" disabled={busy || !canEdit} onClick={() => run(() => removeChatOperator(o.id))} aria-label={`${t.chatOperatorRemove}: ${o.name}`}>
                <Trash2 className="size-4" />
              </Button>
            </div>
            {o.code && bot?.username && (
              <div className="flex items-center gap-2">
                <Input readOnly value={link(o.code)} aria-label={t.chatLinkLabel} className="h-9 text-xs" onFocus={(e) => e.target.select()} />
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label={t.chatCopy}
                  onClick={() => copyText(link(o.code!)).then(() => toast.success(t.chatCopied), () => toast.error(dict.common.actionFailed))}
                >
                  <Copy className="size-4" />
                </Button>
              </div>
            )}
          </div>
        ))}
        <div className="flex gap-2">
          <Input value={name} maxLength={80} placeholder={t.chatOperatorName} aria-label={t.chatOperatorName} disabled={!canEdit} onChange={(e) => setName(e.target.value)} />
          <Button
            type="button"
            variant="outline"
            disabled={busy || !canEdit || !name.trim()}
            onClick={() => run(async () => {
              await addChatOperator(name)
              setName('')
            })}
          >
            <Plus className="size-4" /> {t.chatOperatorAdd}
          </Button>
        </div>
      </section>
    </div>
  )
}
