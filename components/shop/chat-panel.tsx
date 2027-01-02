'use client'

import { readStored, writeStored } from '@/lib/browser-storage'
import { useCallback, useEffect, useRef, useState } from 'react'
import * as DialogPrimitive from '@radix-ui/react-dialog'
import { Send, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { MAX_CHAT_TEXT, type ChatMessage, type PublicChat } from '@/lib/chat/types'
import { useI18n } from '@/lib/i18n/client'
import { cn } from '@/lib/utils'

const OPEN_POLL = 4_000
const BACKGROUND_POLL = 20_000
/** Set once this browser has a conversation: others never ask the server. */
const STARTED_KEY = 'chat:read'

const readId = () => Number(readStored(STARTED_KEY) ?? 0)
const hasChat = () => readStored(STARTED_KEY) != null
const saveRead = (id: number) => writeStored(STARTED_KEY, String(id))

/**
 * The conversation of this visitor. Asks for new messages while the page is
 * visible: often with the window open, rarely with it closed (for the badge).
 */
export function ChatPanel({
  chat,
  open,
  onOpenChange,
  onUnread,
}: {
  chat: PublicChat
  open: boolean
  onOpenChange: (open: boolean) => void
  onUnread: (count: number) => void
}) {
  const { dict, locale } = useI18n()
  const t = dict.chat
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [started, setStarted] = useState(false)
  const [text, setText] = useState('')
  const [name, setName] = useState('')
  const [contact, setContact] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const last = useRef(0)
  const list = useRef<HTMLDivElement>(null)

  const add = useCallback((fresh: ChatMessage[]) => {
    if (fresh.length === 0) return
    last.current = Math.max(last.current, fresh[fresh.length - 1].id)
    setMessages((old) => [...old, ...fresh.filter((m) => !old.some((o) => o.id === m.id))].sort((a, b) => a.id - b.id))
  }, [])

  useEffect(() => {
    let stopped = false
    async function poll() {
      if (document.hidden || !hasChat()) return
      try {
        const res = await fetch(`/api/chat?after=${last.current}`, { cache: 'no-store' })
        const body = (await res.json()) as { data?: ChatMessage[] | null }
        if (stopped || !res.ok) return
        setStarted(Boolean(body.data))
        if (!body.data) return
        add(body.data)
      } catch {
        /* offline: the next round tries again */
      }
    }
    void poll()
    const timer = setInterval(poll, open ? OPEN_POLL : BACKGROUND_POLL)
    return () => {
      stopped = true
      clearInterval(timer)
    }
  }, [open, add])

  useEffect(() => {
    if (messages.length === 0) return
    if (open) {
      saveRead(messages[messages.length - 1].id)
      onUnread(0)
    } else {
      onUnread(messages.filter((m) => m.author === 'staff' && m.id > readId()).length)
    }
  }, [messages, open, onUnread])

  useEffect(() => {
    if (open) list.current?.scrollTo({ top: list.current.scrollHeight })
  }, [messages, open])

  async function send(e: React.FormEvent) {
    e.preventDefault()
    const body = text.trim()
    if (!body || busy) return
    setBusy(true)
    setError('')
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: body, name, contact, locale, page: window.location.pathname }),
      })
      const answer = (await res.json()) as { data?: ChatMessage; error?: string }
      if (res.ok && answer.data) {
        if (!hasChat()) saveRead(0)
        setStarted(true)
        add([answer.data])
        setText('')
      } else {
        if (answer.error === 'no_contact') setStarted(false)
        setError(res.status === 429 ? t.tooFast : answer.error === 'no_contact' ? t.needContact : t.failed)
      }
    } catch {
      setError(t.failed)
    } finally {
      setBusy(false)
    }
  }

  const time = (iso: string) => new Date(iso).toLocaleTimeString(locale === 'ru' ? 'ru-RU' : 'uk-UA', { hour: '2-digit', minute: '2-digit' })

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange} modal={false}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Content
          // The shop stays usable next to the conversation.
          onInteractOutside={(e) => e.preventDefault()}
          aria-describedby={undefined}
          className="tpl-pop fixed inset-x-0 bottom-0 z-[60] flex h-[min(34rem,85dvh)] flex-col overflow-hidden rounded-t-2xl border border-border bg-background text-foreground shadow-2xl sm:inset-x-auto sm:bottom-5 sm:right-5 sm:w-96 sm:rounded-2xl"
        >
          <div className="flex items-center justify-between gap-3 bg-primary px-4 py-3 text-primary-foreground">
            <DialogPrimitive.Title className="font-semibold">{t.title}</DialogPrimitive.Title>
            <DialogPrimitive.Close aria-label={t.close} className="-mr-2 flex size-10 items-center justify-center rounded-full hover:bg-black/10">
              <X className="size-5" />
            </DialogPrimitive.Close>
          </div>

          <div ref={list} role="log" aria-live="polite" className="flex flex-1 flex-col gap-3 overflow-y-auto p-4">
            <p className="max-w-[85%] self-start whitespace-pre-line rounded-2xl rounded-tl-sm bg-muted px-3 py-2 text-sm">{chat.greeting}</p>
            {chat.offline && (
              <p className="max-w-[85%] self-start whitespace-pre-line rounded-2xl rounded-tl-sm bg-muted px-3 py-2 text-sm">{chat.offline}</p>
            )}
            {messages.map((m) => (
              <div key={m.id} className={cn('flex max-w-[85%] flex-col gap-1', m.author === 'visitor' ? 'items-end self-end' : 'items-start self-start')}>
                {m.staffName && <span className="px-1 text-xs text-muted-foreground">{m.staffName}</span>}
                <p
                  className={cn(
                    'whitespace-pre-line rounded-2xl px-3 py-2 text-sm [overflow-wrap:anywhere]',
                    m.author === 'visitor' ? 'rounded-br-sm bg-primary text-primary-foreground' : 'rounded-tl-sm bg-muted',
                  )}
                >
                  {m.body}
                </p>
                <span className="px-1 text-[11px] text-muted-foreground">{time(m.createdAt)}</span>
              </div>
            ))}
          </div>

          <form onSubmit={send} className="space-y-2 border-t border-border p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
            {!started && (
              <div className="grid grid-cols-2 gap-2">
                <Input value={name} maxLength={80} autoComplete="name" aria-label={t.name} placeholder={t.name} onChange={(e) => setName(e.target.value)} />
                <Input
                  value={contact}
                  maxLength={120}
                  required={chat.contactRequired}
                  aria-label={t.contact}
                  placeholder={chat.contactRequired ? `${t.contact} *` : t.contact}
                  onChange={(e) => setContact(e.target.value)}
                />
              </div>
            )}
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
            <div className="flex items-end gap-2">
              <textarea
                value={text}
                rows={2}
                maxLength={MAX_CHAT_TEXT}
                aria-label={t.message}
                placeholder={t.message}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault()
                    e.currentTarget.form?.requestSubmit()
                  }
                }}
                className="min-h-11 flex-1 resize-none rounded-lg border border-input bg-background px-3 py-2 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm"
              />
              <Button type="submit" size="icon" className="size-11 shrink-0" disabled={busy || !text.trim()} aria-label={t.send}>
                <Send className="size-5" />
              </Button>
            </div>
          </form>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}
