'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowLeft, Check, Send, Trash2 } from 'lucide-react'
import { closeChat, deleteChat, replyInChat } from '@/app/actions/chat'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { toast } from '@/lib/admin-toast'
import { MAX_STAFF_TEXT, type ChatMessage, type ChatThread } from '@/lib/chat/types'
import { useAdminI18n } from '@/lib/i18n/admin/context'
import { cn } from '@/lib/utils'

const POLL = 5_000

export function ChatManager({ initial }: { initial: ChatThread[] }) {
  const { dict, locale, canWrite } = useAdminI18n()
  const t = dict.chat
  const canEdit = canWrite('chat')
  const [threads, setThreads] = useState(initial)
  const [selected, setSelected] = useState<number | null>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const list = useRef<HTMLDivElement>(null)
  const current = useRef<number | null>(null)

  const load = useCallback(async () => {
    const id = current.current
    try {
      const res = await fetch(`/api/admin/chat${id ? `?thread=${id}` : ''}`, { cache: 'no-store' })
      if (!res.ok) return
      const { data } = (await res.json()) as { data: { threads: ChatThread[]; messages: ChatMessage[] } }
      if (id !== current.current) return
      setThreads(data.threads)
      // The same list keeps its identity, so reading older messages is not interrupted.
      setMessages((old) => (old.length === data.messages.length && old.at(-1)?.id === data.messages.at(-1)?.id ? old : data.messages))
    } catch {
      /* offline: the next round tries again */
    }
  }, [])

  useEffect(() => {
    const timer = setInterval(() => {
      if (!document.hidden) void load()
    }, POLL)
    return () => clearInterval(timer)
  }, [load])

  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight })
  }, [messages])

  function select(id: number | null) {
    current.current = id
    setSelected(id)
    setMessages([])
    setText('')
    void load()
  }

  async function run(work: () => Promise<unknown>) {
    setBusy(true)
    try {
      await work()
      await load()
      return true
    } catch {
      toast.error(dict.common.actionFailed)
      return false
    } finally {
      setBusy(false)
    }
  }

  async function send(e: React.FormEvent) {
    e.preventDefault()
    if (!selected || !text.trim() || busy) return
    const sent = await run(async () => {
      if (!(await replyInChat(selected, text))) throw new Error('not saved')
    })
    if (sent) setText('')
  }

  const thread = threads.find((x) => x.id === selected)
  const when = (iso: string) =>
    new Date(iso).toLocaleString(locale === 'ru' ? 'ru-RU' : 'uk-UA', { timeZone: 'Europe/Kyiv', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">{t.title}</h1>
        <p className="text-sm text-muted-foreground">{t.subtitle}</p>
      </header>

      <div className="grid h-[calc(100dvh-14rem)] min-h-96 overflow-hidden rounded-xl border border-border bg-card lg:grid-cols-[320px_1fr]">
        <ul className={cn('divide-y divide-border overflow-y-auto border-border lg:border-r', selected && 'hidden lg:block')}>
          {threads.length === 0 && <li className="p-6 text-center text-sm text-muted-foreground">{t.empty}</li>}
          {threads.map((x) => (
            <li key={x.id}>
              <button
                type="button"
                onClick={() => select(x.id)}
                className={cn('flex w-full flex-col gap-1 p-4 text-left transition-colors hover:bg-muted/50', x.id === selected && 'bg-muted')}
              >
                <span className="flex w-full items-center gap-2">
                  {x.online && <span role="img" aria-label={t.online} title={t.online} className="size-2 shrink-0 rounded-full bg-success" />}
                  <span className="truncate font-medium text-foreground">{x.name ?? `${t.visitor} ${x.id}`}</span>
                  {x.unread > 0 && (
                    <span className="ml-auto rounded-full bg-primary px-2 py-0.5 text-xs font-medium text-primary-foreground">{x.unread}</span>
                  )}
                </span>
                <span className="w-full truncate text-sm text-muted-foreground">{x.last}</span>
                <span className="text-xs text-muted-foreground">
                  {when(x.updatedAt)}
                  {x.closed && ` · ${t.closed}`}
                </span>
              </button>
            </li>
          ))}
        </ul>

        {thread ? (
          <section className="flex min-h-0 flex-col">
            <div className="flex items-center gap-2 border-b border-border p-3">
              <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => select(null)} aria-label={t.back}>
                <ArrowLeft className="size-4" />
              </Button>
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-foreground">{thread.name ?? `${t.visitor} ${thread.id}`}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {[thread.online ? t.online : t.offline, thread.contact].filter(Boolean).join(' · ')}
                  {thread.page && (
                    <>
                      {' · '}
                      <a href={thread.page} target="_blank" rel="noreferrer" className="underline">
                        {thread.page}
                      </a>
                    </>
                  )}
                </p>
              </div>
              {canEdit && !thread.closed && (
                <Button variant="outline" size="sm" disabled={busy} onClick={() => run(() => closeChat(thread.id))}>
                  <Check className="size-4" /> {t.finish}
                </Button>
              )}
              {canEdit && (
                <Button variant="ghost" size="icon" disabled={busy} onClick={() => setDeleting(true)} aria-label={t.remove}>
                  <Trash2 className="size-4" />
                </Button>
              )}
            </div>
            <div ref={list} role="log" className="flex flex-1 flex-col gap-3 overflow-y-auto p-4">
              {messages.map((m) => (
                <div key={m.id} className={cn('flex max-w-[80%] flex-col gap-1', m.author === 'staff' ? 'items-end self-end' : 'items-start self-start')}>
                  <p
                    className={cn(
                      'whitespace-pre-line rounded-2xl px-3 py-2 text-sm [overflow-wrap:anywhere]',
                      m.author === 'staff' ? 'bg-primary text-primary-foreground' : 'bg-muted text-foreground',
                    )}
                  >
                    {m.body}
                  </p>
                  <span className="text-xs text-muted-foreground">{[m.staffName, when(m.createdAt)].filter(Boolean).join(' · ')}</span>
                </div>
              ))}
            </div>
            {canEdit && (
              <form onSubmit={send} className="flex items-end gap-2 border-t border-border p-3">
                <Textarea
                  value={text}
                  rows={2}
                  maxLength={MAX_STAFF_TEXT}
                  aria-label={t.reply}
                  placeholder={t.reply}
                  onChange={(e) => setText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                      e.preventDefault()
                      e.currentTarget.form?.requestSubmit()
                    }
                  }}
                  className="min-h-11 resize-none"
                />
                <Button type="submit" size="icon" className="size-11 shrink-0" disabled={busy || !text.trim()} aria-label={t.send}>
                  <Send className="size-4" />
                </Button>
              </form>
            )}
          </section>
        ) : (
          <p className="hidden items-center justify-center p-6 text-sm text-muted-foreground lg:flex">{t.choose}</p>
        )}
      </div>

      <AlertDialog open={deleting} onOpenChange={setDeleting}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t.removeTitle}</AlertDialogTitle>
            <AlertDialogDescription>{t.removeText}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{dict.common.cancel}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                const id = selected
                if (!id) return
                void run(() => deleteChat(id)).then((done) => done && select(null))
              }}
            >
              {t.remove}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
