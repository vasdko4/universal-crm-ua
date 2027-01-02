#!/usr/bin/env node
/**
 * Restores a nightly backup produced by the /api/cron/db-backup endpoint
 * (encrypted .jsonl.gz.enc in Vercel Blob under db-backups/, or a local
 * .jsonl.gz.enc file; legacy plaintext .jsonl.gz files still restore).
 *
 * The dump is DATA ONLY — the schema must already exist (db/migrate.sql).
 * Strategy: TRUNCATE every dumped table (CASCADE), then re-INSERT rows with
 * parameterized queries inside one transaction. The dump is streamed
 * through gunzip line by line (never fully buffered) — at most one bounded
 * INSERT chunk is held in memory at a time.
 *
 * Usage:
 *   node --env-file=.env.local scripts/db-restore-backup.mjs db-backups/2026-10-01-003000.jsonl.gz.enc
 *   node --env-file=.env.local scripts/db-restore-backup.mjs ./backup.jsonl.gz.enc
 *   node --env-file=.env.local scripts/db-restore-backup.mjs ./backup.jsonl.gz   # legacy plaintext, still works
 *   node --env-file=.env.local scripts/db-restore-backup.mjs --latest   # newest in BACKUP_DIR, else in Blob
 *
 * Env: DATABASE_URL, BLOB_READ_WRITE_TOKEN (only for Blob sources),
 *   BACKUP_ENCRYPTION_KEY (+ BACKUP_ENCRYPTION_KEY_<keyId> for retained old
 *   keys) — only for .jsonl.gz.enc restores; the key comes from env only,
 *   never from a CLI argument. Legacy plaintext backups need no key.
 * DANGER: this wipes current data in the target database. Double-check DATABASE_URL.
 */
import { Pool } from 'pg'
import { list } from '@vercel/blob'
import { createReadStream } from 'node:fs'
import { readFile, readdir } from 'node:fs/promises'
import { join, resolve, sep } from 'node:path'
import { Readable, Transform } from 'node:stream'
import { StringDecoder } from 'node:string_decoder'
import { createGunzip } from 'node:zlib'
import { createDecipheriv } from 'node:crypto'

const BACKUP_PREFIX = 'db-backups/'
// Same default as lib/shop/db-backup.ts.
const BACKUP_DIR = resolve(process.env.BACKUP_DIR || '/app/data/backups')

/** Path of the newest nightly backup on this server, if there is one. */
async function latestLocalBackup() {
  const names = await readdir(BACKUP_DIR).catch(() => [])
  const newest = names.filter((n) => /^\d{4}-.*\.jsonl\.gz(\.enc)?$/.test(n)).sort().at(-1)
  return newest ? join(BACKUP_DIR, newest) : null
}

let arg = process.argv[2]
if (!arg) {
  console.error('Usage: node --env-file=.env.local scripts/db-restore-backup.mjs <blob-pathname | local-file | --latest>')
  process.exit(1)
}

const connectionString = process.env.DATABASE_URL
if (!connectionString) {
  console.error('✗ DATABASE_URL is not set.')
  process.exit(1)
}

function revive(value) {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    if (value.type === 'Buffer' && Array.isArray(value.data)) return Buffer.from(value.data)
    const out = {}
    for (const [k, v] of Object.entries(value)) out[k] = revive(v)
    return out
  }
  if (Array.isArray(value)) return value.map(revive)
  return value
}

async function loadBackup() {
  if (arg === '--latest') arg = (await latestLocalBackup()) ?? arg
  // Audit F1 (3.4.96): '--latest' must pass this guard — the old guard
  // threw for it (`arg === '--latest' || ...`) before the listing branch
  // below could ever run. Note the trap: just deleting that disjunct is
  // not enough, '--latest' matches neither '.jsonl.gz' nor '/' either, so
  // the guard has to exempt it explicitly.
  if (arg !== '--latest' && !arg.endsWith('.jsonl.gz') && !arg.endsWith('.jsonl.gz.enc') && !arg.includes('/')) {
    throw new Error('Blob download by prefix listing is only supported with an exact pathname or --latest')
  }
  if (arg.startsWith(BACKUP_PREFIX) || arg === '--latest') {
    const token = process.env.BLOB_READ_WRITE_TOKEN
    if (!token) throw new Error('BLOB_READ_WRITE_TOKEN is not set')
    let pathname = arg
    if (arg === '--latest') {
      const page = await list({ prefix: BACKUP_PREFIX, token })
      const names = page.blobs.map((b) => b.pathname).sort()
      if (!names.length) throw new Error('No backups found in Blob')
      pathname = names[names.length - 1]
    }
    const page = await list({ prefix: pathname, token })
    const blob = page.blobs.find((b) => b.pathname === pathname)
    if (!blob) throw new Error(`Backup not found in Blob: ${pathname}`)
    return {
      label: pathname,
      // Audit F2 (3.4.96): a fresh stream per open, never the whole file —
      // the caller streams it through gunzip instead of buffering it.
      openStream: async () => {
        console.log(`Downloading ${pathname} …`)
        const res = await fetch(blob.url, { headers: { Authorization: `Bearer ${token}` } })
        if (!res.ok) throw new Error(`Blob download failed: HTTP ${res.status}`)
        return Readable.fromWeb(res.body)
      },
    }
  }
  // Refuse to read outside the working and the backup directory (path traversal via CLI arg).
  const resolved = resolve(arg)
  const cwd = resolve('.')
  if (resolved !== cwd && !resolved.startsWith(cwd + sep) && !resolved.startsWith(BACKUP_DIR + sep)) {
    throw new Error(`Refusing to read file outside the working directory: ${arg}`)
  }
  return {
    label: arg,
    openStream: () => {
      console.log(`Reading local file ${arg} …`)
      return createReadStream(resolved)
    },
  }
}

// Audit F2 (3.4.96): split a stream into lines incrementally — the previous
// gunzipSync + split + byTable Map held ~4-6x the decompressed dump size in
// heap at once. StringDecoder keeps multi-byte UTF-8 intact across chunk
// boundaries; empty lines are skipped like before.
async function* linesOf(stream) {
  const decoder = new StringDecoder('utf8')
  let buf = ''
  for await (const chunk of stream) {
    buf += decoder.write(chunk)
    let idx
    while ((idx = buf.indexOf('\n')) !== -1) {
      const raw = buf.slice(0, idx)
      buf = buf.slice(idx + 1)
      const line = raw.endsWith('\r') ? raw.slice(0, -1) : raw
      if (line.trim().length > 0) yield line
    }
  }
  buf += decoder.end()
  const tail = buf.endsWith('\r') ? buf.slice(0, -1) : buf
  if (tail.trim().length > 0) yield tail
}

function gunzippedLines(inputStream) {
  const gunzip = createGunzip()
  // pipe() does not forward source errors — without this a read failure
  // would hang the line iterator instead of failing the restore.
  inputStream.on('error', (e) => gunzip.destroy(e))
  inputStream.pipe(gunzip)
  return linesOf(gunzip)
}


// ── 3.4.109: encrypted backups (AES-256-GCM) ─────────────────────────
// Wire format is defined in lib/shop/backup-crypto.ts — keep these
// constants in sync with it. This script runs under plain `node` and
// cannot import that TS module, so the format is implemented here a
// second time; tests/db-backup-encryption.test.ts cross-checks the two
// by building encrypted dumps with the TS helper and restoring them
// with this script.
//   [8-byte magic "PFBKUP01"][2-byte header length][JSON header]
//   [ciphertext][16-byte GCM tag]
// JSON header: { v: 1, alg: "aes-256-gcm", keyId, nonce (base64) }.
// The key comes from env only — never from a CLI argument (it would land
// in shell history / process lists). Plaintext `.jsonl.gz` backups keep
// restoring exactly as before (no key needed).
const BACKUP_MAGIC = 'PFBKUP01'
const BACKUP_TAG_BYTES = 16
const BACKUP_NONCE_BYTES = 12
const BACKUP_KEY_BYTES = 32

// Without an explicit id the app stamps the month of the backup, so the one
// key it has fits every month: last month's backup must open in this one too.
function isCurrentBackupKeyId(keyId) {
  const explicit = process.env.BACKUP_ENCRYPTION_KEY_ID?.trim()
  return explicit ? keyId === explicit : /^\d{4}-\d{2}$/.test(keyId)
}

function decodeBackupKey(raw, envVar) {
  if (!raw || !raw.trim()) {
    throw new Error(`${envVar} is not set — cannot decrypt this backup. Generate one with: openssl rand -base64 32`)
  }
  const value = raw.trim()
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(value)) {
    throw new Error(`${envVar} is not valid base64 — expected the output of: openssl rand -base64 32`)
  }
  const key = Buffer.from(value, 'base64')
  if (key.length !== BACKUP_KEY_BYTES) {
    throw new Error(`${envVar} must decode to ${BACKUP_KEY_BYTES} bytes (generate with: openssl rand -base64 32), got ${key.length}.`)
  }
  return key
}

// Resolve the key for a backup stamped with `keyId`: a retained old key in
// BACKUP_ENCRYPTION_KEY_<keyId> wins; otherwise the current key in
// BACKUP_ENCRYPTION_KEY applies when `keyId` is the current key id.
// Unknown keyId → a clear error naming the keyId and the env var that
// should hold it (a GCM tag failure would only say "decrypt failed").
function resolveBackupKey(keyId) {
  if (!keyId || typeof keyId !== 'string') {
    throw new Error('Backup header has no keyId — the file is corrupt or not an encrypted backup.')
  }
  const retainedVar = `BACKUP_ENCRYPTION_KEY_${keyId}`
  const retained = process.env[retainedVar]
  if (retained) return decodeBackupKey(retained, retainedVar)
  if (isCurrentBackupKeyId(keyId)) {
    const current = process.env.BACKUP_ENCRYPTION_KEY
    if (current) return decodeBackupKey(current, 'BACKUP_ENCRYPTION_KEY')
  }
  throw new Error(
    `Unknown backup keyId "${keyId}": no key found. ` +
      `Set ${retainedVar} to the 32-byte base64 key that encrypted this backup ` +
      `(or BACKUP_ENCRYPTION_KEY if "${keyId}" is the current key id). ` +
      'Without that key the backup cannot be decrypted — see docs/db-backup.md, "If the key is lost".',
  )
}

// Decrypts ciphertext whose last 16 bytes are the GCM tag (the header is
// parsed separately and not fed in here). The tag is held back from the
// decipher until the stream ends, then verified: a wrong key or any
// tampered byte fails here (decipher.final() fails authentication),
 // never silently.
class BackupDecryptStream extends Transform {
  constructor(key, nonce) {
    super()
    this.decipher = createDecipheriv('aes-256-gcm', key, nonce)
    this.tail = Buffer.alloc(0)
  }
  _transform(chunk, _encoding, callback) {
    try {
      const data = Buffer.concat([this.tail, chunk])
      if (data.length <= BACKUP_TAG_BYTES) {
        this.tail = data
        callback()
        return
      }
      const cut = data.length - BACKUP_TAG_BYTES
      this.tail = data.subarray(cut)
      this.push(this.decipher.update(data.subarray(0, cut)))
      callback()
    } catch (e) {
      callback(e)
    }
  }
  _flush(callback) {
    try {
      if (this.tail.length !== BACKUP_TAG_BYTES) {
        throw new Error('Encrypted backup is truncated: the 16-byte GCM tag is missing.')
      }
      this.decipher.setAuthTag(this.tail)
      // Throws on a wrong key or any tampered byte — fail closed.
      this.push(this.decipher.final())
      callback()
    } catch (e) {
      callback(e)
    }
  }
}

// Read exactly `n` bytes from the head of a stream, returning the head plus
// a stream that replays any surplus and then continues the source. Used to
// peek the magic/header without losing bytes.
async function splitStream(stream, n) {
  const reader = stream[Symbol.asyncIterator]()
  let buf = Buffer.alloc(0)
  while (buf.length < n) {
    const { value, done } = await reader.next()
    if (done) break
    buf = Buffer.concat([buf, Buffer.from(value)])
  }
  const rest = Readable.from(
    (async function* () {
      if (buf.length > n) yield buf.subarray(n)
      for await (const chunk of reader) yield chunk
    })(),
  )
  return { head: buf.subarray(0, Math.min(n, buf.length)), rest }
}

function concatStream(head, rest) {
  return Readable.from(
    (async function* () {
      if (head.length > 0) yield head
      yield* rest
    })(),
  )
}

// Open the dump as plaintext lines — decrypting first when the file is an
// encrypted backup. Detection is by magic + extension: a mismatch errors
// out rather than guessing. The GCM tag is verified at the end of the
// stream, i.e. before the restore commits (the whole replay runs inside
// one transaction), so a tampered file rolls everything back.
async function* backupLines() {
  const raw = await openStream()
  const { head, rest } = await splitStream(raw, 10)
  const encrypted = head.length >= 8 && head.subarray(0, 8).toString('ascii') === BACKUP_MAGIC
  if (!encrypted) {
    if (label.endsWith('.jsonl.gz.enc')) {
      throw new Error(`Backup ${label} has a .jsonl.gz.enc name but no encrypted-backup magic — wrong file, or the header is corrupt.`)
    }
    yield* gunzippedLines(concatStream(head, rest))
    return
  }
  if (!label.endsWith('.jsonl.gz.enc')) {
    throw new Error(
      `Backup ${label} starts with the encrypted-backup magic but its name does not end in .jsonl.gz.enc — ` +
        'rename it to *.jsonl.gz.enc or pass the right file.',
    )
  }
  if (head.length < 10) {
    throw new Error(`Backup ${label} is truncated: the encrypted-backup header is incomplete.`)
  }
  const headerLen = head.readUInt16BE(8)
  const { head: headerBytes, rest: cipherStream } = await splitStream(rest, headerLen)
  if (headerBytes.length < headerLen) {
    throw new Error(`Backup ${label} is truncated: the encrypted-backup header is incomplete.`)
  }
  let header
  try {
    header = JSON.parse(headerBytes.toString('utf8'))
  } catch {
    throw new Error(`Backup ${label} has a corrupt encrypted-backup header (not valid JSON).`)
  }
  if (
    header?.v !== 1 ||
    header?.alg !== 'aes-256-gcm' ||
    typeof header?.keyId !== 'string' ||
    !header.keyId ||
    typeof header?.nonce !== 'string' ||
    !header.nonce
  ) {
    throw new Error(`Backup ${label} has an unsupported encrypted-backup header (expected { v: 1, alg: "aes-256-gcm", keyId, nonce }).`)
  }
  const nonce = Buffer.from(header.nonce, 'base64')
  if (nonce.length !== BACKUP_NONCE_BYTES) {
    throw new Error(`Backup ${label} has an invalid nonce in its header (expected ${BACKUP_NONCE_BYTES} bytes).`)
  }
  const key = resolveBackupKey(header.keyId)
  console.log(`Encrypted backup (keyId=${header.keyId}) — decrypting …`)
  const decrypt = new BackupDecryptStream(key, nonce)
  // pipe() does not forward source errors — without this a read failure
  // would hang the line iterator instead of failing the restore.
  cipherStream.on('error', (e) => decrypt.destroy(e))
  cipherStream.pipe(decrypt)
  yield* gunzippedLines(decrypt)
}

function quoteIdent(name) {
  return `"${name.replace(/"/g, '""')}"`
}

const { label, openStream } = await loadBackup()

// Audit F2 (3.4.96): the dump is streamed line by line through gunzip —
// never gunzipSync'd, never split into a lines array, never grouped into a
// byTable Map. At most one bounded INSERT chunk is buffered at a time.
// The manifest read happens before the transaction (and before the pool
// exists), so a failure here has nothing to roll back — but it must still
// fail gracefully: a wrong key or a tampered file surfaces as a stream
// error on this very first pull, and without this catch it would die as
// an uncaught stack dump instead of "✗ Restore failed".
let lines
let manifest
try {
  lines = backupLines()
  const first = await lines.next()
  if (first.done) throw new Error('Backup file is empty')
  manifest = JSON.parse(first.value)
  if (!manifest._manifest) throw new Error('First line is not a backup manifest — wrong file?')
} catch (e) {
  console.error('✗ Restore failed:', e.message)
  process.exit(1)
}
const manifestTables = Array.isArray(manifest.tables) ? manifest.tables : []
console.log(`Backup ${label}: dumpedAt=${manifest.dumpedAt}, tables=${manifestTables.length}`)

// Audit A18: the dump records the producing app version + schema sha in the
// manifest. A mismatch does not block the restore (restoring yesterday's
// backup after today's deploy is a legitimate disaster-recovery flow),
// but it warns loudly — schema drift is the main restore-time surprise.
let appVersion = null
try {
  const pkg = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'))
  appVersion = pkg.version ?? null
} catch {
  /* version check skipped */
}
if (appVersion && manifest.appVersion && manifest.appVersion !== appVersion) {
  console.error(
    `\n⚠ WARNING: backup was made by app version ${manifest.appVersion}, this checkout is ${appVersion}. ` +
      'The schema may have changed since the dump — apply db/migrate.sql first (Admin → Updates → «Перевірити версію БД»).\n',
  )
}

// `sslmode=require` means "encrypt" here, as in the app itself: without the flag `pg` also
// demands a certificate it knows, and a managed database refuses to take its own backup.
const pool = new Pool({
  connectionString: /[?&]sslmode=require(&|$)/.test(connectionString) ? `${connectionString}&uselibpqcompat=true` : connectionString,
})
const client = await pool.connect()
try {
  // Audit A18: compare the dump's schema sha against the target DB.
  if (manifest.schemaSha) {
    try {
      const { rows } = await client.query(
        'SELECT migrate_sql_sha256 FROM public.schema_migrations WHERE id = 1',
      )
      const current = rows[0]?.migrate_sql_sha256
      if (current && current !== manifest.schemaSha) {
        console.error(
          `\n⚠ WARNING: backup schema sha ${manifest.schemaSha} != target DB schema sha ${current}. ` +
            'Apply db/migrate.sql first if the restore fails or behaves oddly.\n',
        )
      }
    } catch {
      // schema_migrations missing — schema not applied yet; the doc already
      // says to apply db/migrate.sql first.
    }
  }
  // Audit A18 (3.4.103 live test): node-postgres serializes a JS array
  // parameter as a Postgres array literal ({"a","b"}), which is not valid
  // JSON — so INSERTing a json/jsonb column holding an array (or a plain
  // string scalar) failed with "invalid input syntax for type json" and
  // rolled back the whole restore. Look the json/jsonb columns up once
  // and JSON.stringify their values on INSERT; every other column type
  // keeps the driver's native handling (real Postgres array columns,
  // if any, must NOT be stringified). The dump itself is correct —
  // the rows are proper JSON in the .jsonl.gz file.
  const { rows: jsonColRows } = await client.query(
    `SELECT table_name, column_name FROM information_schema.columns
      WHERE table_schema = 'public' AND data_type IN ('json', 'jsonb')`,
  )
  const jsonCols = new Set(jsonColRows.map((r) => `${r.table_name}.${r.column_name}`))

  // Audit A18 (3.4.103 live test), second failure: products.search_vector
  // is a GENERATED ALWAYS column (tsvector, recomputed from name/sku/
  // description on write). Postgres rejects any explicit INSERT into it
  // ("cannot insert a non-DEFAULT value"), so generated columns must be
  // left out of the INSERT — the database recomputes them. Looked up
  // once, like the json columns above; old backups that still carry the
  // value restore fine because the column is dropped here, not in the dump.
  const { rows: genColRows } = await client.query(
    `SELECT table_name, column_name FROM information_schema.columns
      WHERE table_schema = 'public' AND is_generated = 'ALWAYS'`,
  )
  const generatedCols = new Set(genColRows.map((r) => `${r.table_name}.${r.column_name}`))

  await client.query('BEGIN')

  // Audit F2 (3.4.96): the TRUNCATE list comes from the manifest, not from
  // observed rows — a table with zero rows in the dump must still be
  // truncated (before this fix it silently survived the restore). The
  // manifest has carried {name, rows} per table since the backup format was
  // introduced; a manifest without a table list (older than any known dump)
  // falls back to a pre-scan of the stream for table names — TRUNCATE ...
  // CASCADE has to run before ANY insert, so the names must be known up
  // front and a lazy per-table TRUNCATE would risk cascade-wiping rows
  // inserted for an earlier table.
  let tableNames = manifestTables.map((t) => t?.name).filter((n) => typeof n === 'string' && n.length > 0)
  let rowLines = lines
  if (tableNames.length === 0) {
    const seen = new Set()
    for await (const line of lines) {
      const { t } = JSON.parse(line)
      if (typeof t === 'string' && t) seen.add(t)
    }
    tableNames = [...seen]
    rowLines = backupLines()
    const again = await rowLines.next() // skip the manifest line on the second pass
    if (again.done) throw new Error('Backup file is empty')
  }
  // The dump goes table by table in alphabetical order, so a child table can
  // come before its parent (product_variants before products). Foreign keys
  // are taken off for the load and put back, and so checked, before COMMIT.
  const { rows: foreignKeys } = await client.query(
    `SELECT c.relname AS table,
            format('DELETE FROM %s c WHERE c.%I IS NOT NULL AND NOT EXISTS (SELECT 1 FROM %s p WHERE p.%I = c.%I)',
                   conrelid::regclass, child.attname, confrelid::regclass, parent.attname, child.attname) AS orphans,
            format('ALTER TABLE %s DROP CONSTRAINT %I', conrelid::regclass, conname) AS drop,
            format('ALTER TABLE %s ADD CONSTRAINT %I %s', conrelid::regclass, conname, pg_get_constraintdef(k.oid)) AS add
       FROM pg_constraint k
       JOIN pg_class c ON c.oid = k.conrelid
       JOIN pg_attribute child ON child.attrelid = k.conrelid AND child.attnum = k.conkey[1]
       JOIN pg_attribute parent ON parent.attrelid = k.confrelid AND parent.attnum = k.confkey[1]
      WHERE contype = 'f' AND connamespace = 'public'::regnamespace`,
  )
  for (const fk of foreignKeys) await client.query(fk.drop)

  const truncated = new Set(tableNames)
  if (tableNames.length > 0) {
    console.log(`TRUNCATE ${tableNames.length} tables (CASCADE) …`)
    await client.query(`TRUNCATE ${tableNames.map(quoteIdent).join(', ')} CASCADE`)
  }

  // Stream rows: accumulate one bounded chunk per table and INSERT inside
  // the same single transaction; flush when the chunk is full, on table
  // change, or at end of stream. Rows for a table are contiguous in the
  // dump (the producer writes table by table), so at most one chunk is
  // ever buffered. Chunk size keeps the same 65k parameter bound as before.
  let total = 0
  const tableMeta = new Map() // name -> { cols, hasId, count }
  let currentTable = null
  let pending = []
  async function flushPending() {
    if (pending.length === 0) return
    const meta = tableMeta.get(currentTable)
    const cols = meta.cols
    const colList = cols.map(quoteIdent).join(', ')
    const values = []
    const placeholders = pending.map((row, ri) => {
      const rowValues = cols.map((c) => {
        const v = revive(row[c])
        // Audit A18: json/jsonb values must go in as JSON text — a raw JS
        // array/string parameter is serialized as a Postgres array literal
        // or bare text, which Postgres rejects as JSON input.
        if (v !== null && v !== undefined && jsonCols.has(`${currentTable}.${c}`)) return JSON.stringify(v)
        return v
      })
      values.push(...rowValues)
      const base = ri * cols.length
      return `(${cols.map((_, ci) => `$${base + ci + 1}`).join(', ')})`
    })
    await client.query(`INSERT INTO ${quoteIdent(currentTable)} (${colList}) VALUES ${placeholders.join(', ')}`, values)
    meta.count += pending.length
    total += pending.length
    pending = []
  }
  function logTable(name) {
    const meta = tableMeta.get(name)
    if (meta && meta.count > 0) console.log(`  ${name}: ${meta.count} rows`)
  }
  for await (const line of rowLines) {
    const { t, r } = JSON.parse(line)
    if (t !== currentTable) {
      await flushPending()
      if (currentTable !== null) logTable(currentTable)
      currentTable = t
      if (!tableMeta.has(t)) {
        // Audit A18: GENERATED ALWAYS columns (e.g. products.search_vector)
        // are recomputed by Postgres and cannot be INSERTed — drop them
        // from the column list; their values in the dump are ignored.
        const cols = Object.keys(r).filter((c) => !generatedCols.has(`${t}.${c}`))
        tableMeta.set(t, { cols, hasId: Object.prototype.hasOwnProperty.call(r, 'id'), count: 0 })
      }
    }
    const meta = tableMeta.get(t)
    if (!meta.hasId && Object.prototype.hasOwnProperty.call(r, 'id')) meta.hasId = true
    pending.push(r)
    const chunkSize = Math.max(1, Math.floor(60000 / meta.cols.length))
    if (pending.length >= chunkSize) await flushPending()
  }
  await flushPending()
  if (currentTable !== null) logTable(currentTable)
  // Audit A18: sequences. TRUNCATE without RESTART IDENTITY does not reset
  // them, and a fresh DB starts at 1 — but the re-INSERTed rows carry
  // explicit ids, so the first new auto-id INSERT would fail with a
  // duplicate key. Replay the positions recorded in the manifest; old
  // manifests without `sequences` fall back to MAX(id) per table.
  const manifestSequences = Array.isArray(manifest.sequences) ? manifest.sequences : []
  const seqByTable = new Map()
  for (const s of manifestSequences) {
    if (typeof s?.table !== 'string' || typeof s?.sequence !== 'string' || !s.sequence) continue
    if (typeof s?.lastValue !== 'number' || !Number.isFinite(s.lastValue)) continue
    if (!seqByTable.has(s.table)) seqByTable.set(s.table, [])
    seqByTable.get(s.table).push(s)
  }
  for (const table of truncated) {
    const recorded = seqByTable.get(table) ?? []
    if (recorded.length > 0) {
      for (const s of recorded) {
        await client.query('SELECT setval($1::regclass, $2, $3)', [s.sequence, s.lastValue, s.isCalled === true])
        console.log(`  ${table}.${s.column ?? 'id'}: sequence ${s.sequence} → ${s.lastValue} (called=${s.isCalled === true})`)
      }
      continue
    }
    // No recorded positions: only the legacy MAX(id) fallback remains, and
    // it needs to know whether the table has an `id` column — captured
    // from the first streamed row instead of a buffered rows[0].
    const meta = tableMeta.get(table)
    if (!meta || !meta.hasId) continue
    const { rows: seqRows } = await client.query('SELECT pg_get_serial_sequence($1, $2) AS seq', [table, 'id'])
    const seq = seqRows[0]?.seq
    if (!seq) continue
    await client.query(
      `SELECT setval(pg_get_serial_sequence($1, 'id'), COALESCE(MAX("id"), 1), MAX("id") IS NOT NULL) FROM ${quoteIdent(table)}`,
      [table],
    )
    console.log(`  ${table}.id: sequence ${seq} → MAX(id) (legacy manifest, no recorded positions)`)
  }
  // A table newer than the backup was not truncated: its rows may refer to rows
  // the backup does not have, and the key could not be put back.
  for (const fk of foreignKeys) {
    if (truncated.has(fk.table)) continue
    const { rowCount } = await client.query(fk.orphans)
    if (rowCount) console.log(`  ${fk.table}: ${rowCount} rows removed, they belong to rows missing from the backup`)
  }
  for (const fk of foreignKeys) await client.query(fk.add)
  await client.query('COMMIT')
  console.log(`✓ Restored ${total} rows into ${truncated.size} tables from ${label}`)
} catch (e) {
  await client.query('ROLLBACK')
  console.error('✗ Restore failed, rolled back:', e.message)
  process.exit(1)
} finally {
  client.release()
  await pool.end()
}
