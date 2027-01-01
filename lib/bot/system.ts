import type { Section } from '@/lib/bot/sections'
import { btn, chunk, cut, esc, home, lines, link, uah, when, type Screen } from '@/lib/bot/ui'
import { APP_VERSION } from '@/lib/app-version'
import { CRON_JOBS } from '@/lib/cron/registry'
import { pool } from '@/lib/db'
import { getAdminDictionary } from '@/lib/i18n/admin/dictionaries'
import { getPublicSiteUrl } from '@/lib/seo'

const cronNames = getAdminDictionary('uk').cron as unknown as Record<string, string>

async function state(): Promise<Screen> {
  const [{ rows: [n] }, { rows: failed }, { rows: pages }, site] = await Promise.all([
    pool.query<{ online: number; errors: number; letters: number; bans: number; size: string }>(
      `SELECT (SELECT COUNT(DISTINCT session_id)::int FROM analytics_events WHERE NOT is_bot AND created_at > NOW() - INTERVAL '5 minutes') AS online,
              (SELECT COUNT(*)::int FROM error_logs WHERE NOT resolved AND last_seen > NOW() - INTERVAL '24 hours') AS errors,
              (SELECT COUNT(*)::int FROM notification_outbox WHERE status = 'failed' AND updated_at > NOW() - INTERVAL '7 days') AS letters,
              (SELECT COUNT(*)::int FROM ip_bans WHERE banned_until IS NULL OR banned_until > NOW()) AS bans,
              pg_size_pretty(pg_database_size(current_database())) AS size`,
    ),
    pool.query<{ id: string; last_run_at: Date; last_error: string | null }>(
      `SELECT id, last_run_at, last_error FROM cron_jobs WHERE enabled AND last_status = 'error' ORDER BY last_run_at DESC LIMIT 5`,
    ),
    pool.query<{ path: string; n: number }>(
      `SELECT path, COUNT(DISTINCT session_id)::int AS n FROM analytics_events
        WHERE type = 'pageview' AND NOT is_bot AND path IS NOT NULL AND created_at > NOW() - INTERVAL '5 minutes'
        GROUP BY path ORDER BY n DESC, path LIMIT 5`,
    ),
    getPublicSiteUrl(),
  ])
  const nameOf = (id: string) => cronNames[CRON_JOBS.find((j) => j.id === id)?.nameKey ?? ''] ?? id
  return {
    text: lines(
      `🛠 <b>Стан магазину</b> · версія ${esc(APP_VERSION)}`,
      '',
      `👥 Зараз на сайті: <b>${n.online}</b>`,
      ...pages.map((p) => `   ${p.n} · ${esc(cut(p.path, 80))}`),
      `${n.errors > 0 ? '🔴' : '🟢'} Помилок за добу: ${n.errors}`,
      `${n.letters > 0 ? '🟠' : '🟢'} Не доставлено сповіщень за тиждень: ${n.letters}`,
      `${failed.length > 0 ? '🔴' : '🟢'} Фонові завдання: ${failed.length > 0 ? 'є збої' : 'працюють'}`,
      ...failed.map((j) => `   ▪️ ${esc(nameOf(j.id))}, ${when(j.last_run_at)}: ${esc(cut(j.last_error ?? '', 150))}`),
      `🛡 Заблоковано адрес: ${n.bans}`,
      `🗄 База даних: ${esc(n.size)}`,
    ),
    rows: [
      [btn('🔄 Оновити', 'sy'), ...(n.errors > 0 ? [btn('🔴 Помилки', 'se')] : [])],
      ...(site.startsWith('https://') ? [[link('🔗 Адмін-центр', `${site}/admin`)]] : []),
      [home],
    ],
  }
}

async function errors(): Promise<Screen> {
  const { rows } = await pool.query<{ tag: string; message: string; occurrences: number; last_seen: Date }>(
    `SELECT tag, message, occurrences, last_seen FROM error_logs WHERE NOT resolved ORDER BY last_seen DESC LIMIT 8`,
  )
  return {
    text: lines('🔴 <b>Останні помилки</b>', '', ...rows.map((e) => `<b>${esc(e.tag)}</b> · ${when(e.last_seen)}${e.occurrences > 1 ? ` · ×${e.occurrences}` : ''}\n${esc(cut(e.message, 250))}\n`), rows.length === 0 && 'Помилок немає.'),
    rows: [[btn('‹ Стан', 'sy'), home]],
  }
}

type Customer = { name: string; phone: string | null; n: number; sum: string; last: Date }

/** Buyers of the last 90 days who spent the most. */
async function best(): Promise<Screen> {
  const { rows } = await pool.query<Customer>(
    `SELECT MAX(customer_name) AS name, customer_phone AS phone, COUNT(*)::int AS n, SUM(total) AS sum, MAX(created_at) AS last
       FROM orders WHERE status NOT IN ('cancelled', 'pending_payment') AND customer_phone <> '' AND created_at > NOW() - INTERVAL '90 days'
      GROUP BY customer_phone ORDER BY SUM(total) DESC LIMIT 10`,
  )
  return {
    text: lines('👤 <b>Найкращі покупці за 90 днів</b>', '', rows.length === 0 && 'Покупців ще не було.', ...rows.map((c, i) => `${i + 1}. ${esc(cut(c.name ?? '—', 50))} · ${esc(c.phone ?? '')}\n   ${c.n} зам. на ${uah(Math.round(Number(c.sum)))}, останнє ${when(c.last).slice(0, 5)}`)),
    rows: [...chunk(rows.slice(0, 6).map((c, i) => btn(`${i + 1}. Замовлення`, 'cf', c.phone ?? '')), 3), [home]],
  }
}

export const SYSTEM: Section = {
  buttons: {
    sy: { need: 'owner', run: state },
    se: { need: 'owner', run: errors },
    cu: { need: 'customers', run: best },
  },
}
