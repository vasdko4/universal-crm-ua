/**
 * Nightly PostgreSQL backup → local disk.
 *
 * The dump is a gzipped NDJSON stream, encrypted with AES-256-GCM
 * (3.4.109, lib/shop/backup-crypto.ts): one JSON object per line.
 *   {"_manifest":true,"dumpedAt":"...","retentionDays":10,"tables":[{"name":"orders","rows":12}]}
 *   {"t":"orders","r":{...row...}}
 *
 * Data-only dump (schema lives in db/migrate.sql). The whole dump runs inside
 * a single REPEATABLE READ transaction so the snapshot is consistent.
 * Rows are streamed to disk in bounded batches (10k) through a gzip stream —
 * no table is ever fully buffered in memory (audit A17). Batches come from
 * a server-side cursor (audit F1, 3.4.95) — one scan+sort per table, not
 * LIMIT/OFFSET re-scans that grow quadratically with row count.
 *
 * Storage: local directory (BACKUP_DIR env, default /app/data/backups).
 * In docker-compose.yml this path is a named volume (techno_store_backups)
 * so dumps survive container recreates. Retention: files older than
 * BACKUP_RETENTION_DAYS (default 10) are deleted, matched by filename date
 * (both `.jsonl.gz` and `.jsonl.gz.enc` during the transition).
 * New backups are `YYYY-MM-DD-HHmmss.jsonl.gz.enc` (gzip, then AES-256-GCM;
 * header first, GCM tag last). The writer FAILS CLOSED without
 * BACKUP_ENCRYPTION_KEY — it never writes an unencrypted backup.
 * Restore: scripts/db-restore-backup.mjs <local .jsonl.gz.enc file>;
 * legacy plaintext `.jsonl.gz` backups still restore unchanged.
 */
import { createGzip } from 'node:zlib'
import { chmod, mkdir, readdir, rename, stat, unlink } from 'node:fs/promises'
import { createWriteStream } from 'node:fs'
import { join, basename } from 'node:path'
import { once } from 'node:events'
import { Transform } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import type { PoolClient } from 'pg'
import { pool } from '@/lib/db'
import { APP_VERSION } from '@/lib/app-version'
import { reportError } from '@/lib/server-errors'
import {
  BACKUP_ENCRYPTED_SUFFIX,
  BACKUP_PLAINTEXT_SUFFIX,
  BackupEncryptStream,
  currentBackupKey,
} from '@/lib/shop/backup-crypto'

export const BACKUP_DIR = process.env.BACKUP_DIR || '/app/data/backups'
export const BACKUP_RETENTION_DAYS = 10
/** Safety valve: refuse to dump more rows than this (checked up front). */
const MAX_DUMP_ROWS = 2_000_000
/** Safety valve: abort the dump if the compressed output exceeds this. */
const MAX_DUMP_BYTES = 512 * 1024 * 1024
/** Rows fetched per FETCH while streaming a table. */
const BATCH_SIZE = 10_000

export interface BackupSequence {
  table: string
  column: string
  sequence: string
  lastValue: number
  isCalled: boolean
}

export interface BackupManifest {
  _manifest: true
  dumpedAt: string
  retentionDays: number
  tables: { name: string; rows: number }[]
  /** App version that produced the dump (package.json at build time). */
  appVersion?: string
  /** sha256 of db/migrate.sql that produced the target schema, if known. */
  schemaSha?: string | null
  /** Sequence positions at dump time, for setval on restore. */
  sequences?: BackupSequence[]
}

export interface BackupSummary {
  pathname: string
  tables: number
  rows: number
  bytes: number
  dumpedAt: string
  pruned: number
  pruneErrors: number
}

/** Filenames look like 2026-10-01-003015.jsonl.gz.enc (seconds included
 *  so two runs started in the same minute never share a filename — defense
 *  in depth next to the route-level single-flight lock). Since 3.4.109
 *  backups are encrypted (AES-256-GCM); pre-3.4.109 plaintext files kept
 *  the `.jsonl.gz` suffix and still restore. */
export function backupFilenameFor(date: Date): string {
  const p = (n: number) => String(n).padStart(2, '0')
  const stamp = `${date.getUTCFullYear()}-${p(date.getUTCMonth() + 1)}-${p(date.getUTCDate())}-${p(date.getUTCHours())}${p(date.getUTCMinutes())}${p(date.getUTCSeconds())}`
  return `${stamp}${BACKUP_ENCRYPTED_SUFFIX}`
}

function parseBackupDate(filename: string): Date | null {
  // Seconds are optional: backups written before 3.4.93 used HHmm.
  // Matches both suffixes: plaintext `.jsonl.gz` (pre-3.4.109) and
  // encrypted `.jsonl.gz.enc` — prune must catch stale files of either kind.
  const m = basename(filename).match(/(\d{4})-(\d{2})-(\d{2})-(\d{2})(\d{2})(\d{2})?\.jsonl\.gz(\.enc)?$/)
  if (!m) return null
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +(m[6] ?? 0)))
  return Number.isNaN(d.getTime()) ? null : d
}

/** Pure: which backup filenames are older than retentionDays relative to `now`. */
export function backupsToDelete(filenames: string[], now: Date, retentionDays: number): string[] {
  const cutoff = now.getTime() - retentionDays * 24 * 60 * 60 * 1000
  return filenames.filter((f) => {
    const d = parseBackupDate(f)
    return d !== null && d.getTime() < cutoff
  })
}

async function listBackupFilenames(): Promise<string[]> {
  try {
    const entries = await readdir(BACKUP_DIR)
    return entries.filter((e) => e.endsWith(BACKUP_PLAINTEXT_SUFFIX) || e.endsWith(BACKUP_ENCRYPTED_SUFFIX))
  } catch {
    return []
  }
}

export type BackupFile = { name: string; bytes: number; createdAt: string }

/** Local backups, newest first, for the admin cron page. */
export async function listBackups(): Promise<BackupFile[]> {
  const files = await Promise.all(
    (await listBackupFilenames()).map(async (name) => {
      const date = parseBackupDate(name)
      // The nightly prune may remove a file between readdir and stat.
      const info = await stat(join(BACKUP_DIR, name)).catch(() => null)
      return date && info ? [{ name, bytes: info.size, createdAt: date.toISOString() }] : []
    }),
  )
  return files.flat().sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export async function pruneOldBackups(
  now = new Date(),
  retentionDays = BACKUP_RETENTION_DAYS,
): Promise<{ pruned: number; failed: number }> {
  const filenames = await listBackupFilenames()
  const stale = backupsToDelete(filenames, now, retentionDays)
  const results = await Promise.allSettled(stale.map((f) => unlink(join(BACKUP_DIR, f))))
  let pruned = 0
  const failures: { file: string; reason: unknown }[] = []
  results.forEach((r, i) => {
    if (r.status === 'fulfilled') {
      pruned++
    } else {
      failures.push({ file: stale[i], reason: r.reason })
      console.error(`[db-backup] failed to prune ${stale[i]}:`, r.reason)
    }
  })
  if (failures.length > 0) {
    // A persistently failing unlink lets stale files accumulate toward disk
    // exhaustion with no signal — page the admin (audit A19).
    await reportError(
      'cron.db-backup-prune',
      new Error(`Failed to prune ${failures.length} of ${stale.length} stale backups: ${failures.map((f) => f.file).join(', ')}`),
      { alertAdmin: true },
    )
  }
  return { pruned, failed: failures.length }
}

function quoteIdent(name: string): string {
  return `"${name.replace(/"/g, '""')}"`
}

/** Counts bytes passing through (encrypted bytes, after gzip + encrypt); aborts the pipeline past the cap. */
class ByteCounter extends Transform {
  bytes = 0
  constructor(private readonly maxBytes: number) {
    super()
  }
  _transform(chunk: Buffer, _encoding: string, callback: (err?: Error | null) => void): void {
    this.bytes += chunk.length
    if (this.bytes > this.maxBytes) {
      callback(new Error(`Backup aborted: dump exceeds ${MAX_DUMP_BYTES} bytes compressed`))
      return
    }
    this.push(chunk)
    callback()
  }
}

/**
 * Dumps every public table as gzipped NDJSON to the local backup dir,
 * then prunes backups older than the retention window.
 * Runs inside one REPEATABLE READ transaction for a consistent snapshot.
 * The file is written to a .tmp sibling and atomically renamed (audit A20),
 * so a crash mid-write never leaves a truncated backup listed as valid.
 */
export async function runDatabaseBackup(now = new Date()): Promise<BackupSummary> {
  // 3.4.109: backups are encrypted (AES-256-GCM, lib/shop/backup-crypto).
  // Fail closed: without BACKUP_ENCRYPTION_KEY there is no backup at all —
  // a silent plaintext fallback would repeat the exact failure mode
  // encryption exists to fix. Resolved before mkdir/pool so nothing is
  // written and no DB work happens.
  const { key: backupKey, keyId: backupKeyId } = currentBackupKey()

  await mkdir(BACKUP_DIR, { recursive: true })

  const filename = backupFilenameFor(now)
  const pathname = join(BACKUP_DIR, filename)
  const tmpPathname = `${pathname}.tmp`

  const client = await pool.connect()
  let stopWriting: (() => Promise<void>) | null = null
  try {
    await client.query('BEGIN')
    await client.query('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ')

    const { rows: tableRows } = await client.query<{ tablename: string }>(
      `SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename`,
    )
    const tables = tableRows.map((r) => r.tablename)

    // Row-cap pre-check (audit A17): COUNT(*) per table inside the same
    // snapshot, before fetching or writing anything.
    const manifestTables: { name: string; rows: number }[] = []
    let totalRows = 0
    for (const table of tables) {
      const { rows } = await client.query<{ c: number }>(`SELECT COUNT(*)::int AS c FROM ${quoteIdent(table)}`)
      const count = rows[0]?.c ?? 0
      totalRows += count
      if (totalRows > MAX_DUMP_ROWS) {
        throw new Error(`Backup aborted: dump exceeds ${MAX_DUMP_ROWS.toLocaleString('en-US')} rows`)
      }
      manifestTables.push({ name: table, rows: count })
    }

    // Sequence positions + schema version for the manifest (audit A18).
    // The restorer replays them with setval so a fresh-DB restore can take
    // new rows; old backups without these fields still restore (the
    // restorer falls back to MAX(id)).
    const sequences = await collectSequences(client)
    let schemaSha: string | null = null
    try {
      const { rows } = await client.query<{ migrate_sql_sha256: string }>(
        `SELECT migrate_sql_sha256 FROM public.schema_migrations WHERE id = 1`,
      )
      schemaSha = rows[0]?.migrate_sql_sha256 ?? null
    } catch {
      // Table may not exist yet on a fresh install — not fatal.
      schemaSha = null
    }

    const dumpedAt = now.toISOString()
    const manifest: BackupManifest = {
      _manifest: true,
      dumpedAt,
      retentionDays: BACKUP_RETENTION_DAYS,
      tables: manifestTables,
      appVersion: APP_VERSION,
      schemaSha,
      sequences,
    }

    // Stream: manifest + NDJSON rows → gzip → AES-256-GCM encrypt → byte
    // cap → tmp file. The encrypt Transform writes the plaintext header
    // first and appends the GCM tag last (lib/shop/backup-crypto).
    // Audit P2 (3.4.108): backups hold the whole database — the tmp file
    // is created 0600 so no other local user can read it while it streams.
    const fileStream = createWriteStream(tmpPathname, { mode: 0o600 })
    const gzip = createGzip({ level: 6 })
    const encrypt = new BackupEncryptStream(backupKey, backupKeyId)
    const counter = new ByteCounter(MAX_DUMP_BYTES)
    let streamError: Error | null = null
    const done = pipeline(gzip, encrypt, counter, fileStream).catch((e: Error) => {
      streamError = e
      throw e
    })
    // A full disk can fail the file while a table is being read, when nobody
    // awaits it: that would be an unhandled rejection.
    const settled = done.catch(() => {})
    stopWriting = () => {
      gzip.destroy()
      return settled
    }
    const writeChunk = async (chunk: string): Promise<void> => {
      if (streamError) throw streamError
      if (!gzip.write(chunk)) {
        await Promise.race([once(gzip, 'drain'), done])
      }
    }

    await writeChunk(`${JSON.stringify(manifest)}\n`)
    for (const table of tables) {
      // Server-side cursor (audit F1, 3.4.95): one scan+sort per table with
      // incremental FETCH — unlike LIMIT/OFFSET pagination, each batch does
      // not re-scan the rows already read. The cursor lives on this
      // transaction's client, so it sees the same REPEATABLE READ snapshot.
      // (WHERE ctid > $last would not help: no index on ctid, the planner
      // would still seq-scan + sort per batch.)
      await client.query(`DECLARE backup_cur CURSOR FOR SELECT * FROM ${quoteIdent(table)} ORDER BY ctid`)
      try {
        for (;;) {
          if (streamError) throw streamError
          const { rows } = await client.query<Record<string, unknown>>(
            `FETCH ${BATCH_SIZE} FROM backup_cur`,
          )
          if (rows.length === 0) break
          for (const row of rows) {
            await writeChunk(`${JSON.stringify({ t: table, r: row })}\n`)
          }
          if (rows.length < BATCH_SIZE) break
        }
      } finally {
        try {
          await client.query('CLOSE backup_cur')
        } catch {
          /* transaction is rolling back anyway; cursor dies with it */
        }
      }
    }
    gzip.end()
    await done

    await client.query('COMMIT')
    await rename(tmpPathname, pathname)
    // The mode above only applies when the tmp file is created fresh: a
    // leftover tmp from a crashed run keeps its old permissions. chmod the
    // final file so backups are always 0600 regardless of umask/leftovers.
    // (The manifest lives inside the encrypted stream, so it is covered
    // too. 0600 stays as defense-in-depth — encryption does not replace it.)
    await chmod(pathname, 0o600)

    const { pruned, failed: pruneErrors } = await pruneOldBackups(now, BACKUP_RETENTION_DAYS)
    return { pathname, tables: tables.length, rows: totalRows, bytes: counter.bytes, dumpedAt, pruned, pruneErrors }
  } catch (e) {
    try {
      await client.query('ROLLBACK')
    } catch {
      /* connection already closed */
    }
    await stopWriting?.()
    try {
      await unlink(tmpPathname)
    } catch {
      /* tmp file was never created */
    }
    throw e
  } finally {
    client.release()
  }
}

/** Serial columns (nextval defaults) with their current sequence positions. */
async function collectSequences(client: PoolClient): Promise<BackupSequence[]> {
  const { rows: cols } = await client.query<{ table_name: string; column_name: string }>(
    `SELECT table_name, column_name FROM information_schema.columns
      WHERE table_schema = 'public' AND column_default LIKE 'nextval(%'
      ORDER BY table_name, column_name`,
  )
  const out: BackupSequence[] = []
  for (const col of cols) {
    const { rows: seqRows } = await client.query<{ seq: string | null }>(
      'SELECT pg_get_serial_sequence($1, $2) AS seq',
      [col.table_name, col.column_name],
    )
    const seq = seqRows[0]?.seq
    if (!seq) continue
    const quoted = seq
      .split('.')
      .map((part) => quoteIdent(part))
      .join('.')
    const { rows: valRows } = await client.query<{ last_value: string; is_called: boolean }>(
      `SELECT last_value, is_called FROM ${quoted}`,
    )
    const val = valRows[0]
    if (!val) continue
    out.push({
      table: col.table_name,
      column: col.column_name,
      sequence: seq,
      lastValue: Number(val.last_value),
      isCalled: val.is_called,
    })
  }
  return out
}
