import { escapeHtml } from '@/lib/text'

export type Button = { text: string; data: string } | { text: string; url: string }
/** What the bot shows: pressing a button replaces the message it stands under. */
export type Screen = { text: string; rows?: Button[][]; /** Replying to this message answers that conversation. */ thread?: number }
/** A question; the reply to it goes to INPUTS[action]. */
export type Ask = { ask: string; action: string; hint?: string }
/** A short note over the chat; `next` is the screen after it. `alert` must be closed by hand. */
export type Toast = { toast: string; alert?: boolean; next?: Screen }
export type Answer = Screen | Ask | Toast

/** Telegram refuses buttons with longer data. */
const DATA_MAX = 64
const TEXT_MAX = 4000

export const esc = escapeHtml
export const cut = (s: string, max: number) => (s.length > max ? `${s.slice(0, max - 1).trimEnd()}…` : s)

export function btn(text: string, ...data: (string | number)[]): Button {
  return { text: cut(text, 60), data: data.join(':').slice(0, DATA_MAX) }
}
export const link = (text: string, url: string): Button => ({ text, url })

export const chunk = <T>(list: T[], size: number): T[][] =>
  Array.from({ length: Math.ceil(list.length / size) }, (_, i) => list.slice(i * size, i * size + size))

/** Lines are dropped whole, so a tag is never cut in two. */
export function lines(...parts: (string | false | null | undefined)[]): string {
  let room = TEXT_MAX
  const out: string[] = []
  for (const part of parts) {
    if (typeof part !== 'string') continue
    room -= part.length + 1
    if (room < 0) break
    out.push(part)
  }
  return out.join('\n')
}

/** ‹ 2/5 › under a list; empty when everything fits. */
export function pager(page: number, pages: number, ...data: (string | number)[]): Button[][] {
  if (pages <= 1) return []
  return [[
    btn('‹', ...data, Math.max(1, page - 1)),
    btn(`${page} / ${pages}`, ...data, page),
    btn('›', ...data, Math.min(pages, page + 1)),
  ]]
}

export const home = btn('☰ Меню', 'home')

export function keyboard(rows: Button[][] = []) {
  return { inline_keyboard: rows.filter((r) => r.length > 0).map((r) => r.map((b) => ('url' in b ? b : { text: b.text, callback_data: b.data }))) }
}

export const uah = (n: number | string) => `${Number(n).toLocaleString('uk-UA', { maximumFractionDigits: 2 }).replace(/\u00a0/g, ' ')} ₴`

const KYIV = 'Europe/Kyiv'
export const when = (at: Date | string | null) =>
  at ? new Date(at).toLocaleString('uk-UA', { timeZone: KYIV, day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—'
/** YYYY-MM-DD in Kyiv. */
export const kyivDay = (at = new Date()) => at.toLocaleDateString('en-CA', { timeZone: KYIV })
export const kyivClock = (at = new Date()) => Number(at.toLocaleTimeString('en-GB', { timeZone: KYIV, hour: '2-digit', hourCycle: 'h23' }).slice(0, 2))

/** A positive database id, or 0. */
export const idOf = (raw: string | undefined) => (raw && /^[1-9]\d{0,9}$/.test(raw) && Number(raw) <= 2147483647 ? Number(raw) : 0)
