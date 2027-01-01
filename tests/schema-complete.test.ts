import { execFile } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { promisify } from 'node:util'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { Client } from 'pg'

// schema.sql alone must give the same schema as schema.sql + migrate.sql.
// Skipped when no Postgres answers, like the other *-live tests.
const ADMIN_URL = process.env.TEST_DATABASE_URL ?? 'postgresql://postgres:postgres@localhost:5432/postgres'
const NAMES = ['only', 'both'].map((n) => `schema_${n}_${process.pid}_${Date.now()}`)
const sql = (file: string) => readFileSync(resolve(__dirname, '..', 'db', file), 'utf8')

async function on<T>(database: string | null, run: (c: Client) => Promise<T>): Promise<T> {
  const url = new URL(ADMIN_URL)
  if (database) url.pathname = `/${database}`
  const client = new Client({ connectionString: url.toString(), connectionTimeoutMillis: 2000 })
  await client.connect()
  try {
    return await run(client)
  } finally {
    await client.end()
  }
}

const available = await on(null, (c) => c.query('SELECT 1')).then(
  () => true,
  () => false,
)

async function snapshot(c: Client): Promise<string[]> {
  const { rows } = await c.query<{ line: string }>(`
    SELECT format('column %s.%s %s null=%s default=%s', table_name, column_name,
                  format_type(a.atttypid, a.atttypmod), is_nullable, column_default) AS line
      FROM information_schema.columns
      JOIN pg_attribute a ON a.attrelid = format('public.%I', table_name)::regclass AND a.attname = column_name
     WHERE table_schema = 'public'
    UNION ALL SELECT indexdef FROM pg_indexes WHERE schemaname = 'public'
    UNION ALL SELECT format('constraint %s %s', conrelid::regclass, pg_get_constraintdef(oid))
      FROM pg_constraint WHERE connamespace = 'public'::regnamespace
    ORDER BY 1`)
  return rows.map((r) => r.line)
}

describe.skipIf(!available)('db/schema.sql is complete', () => {
  beforeAll(async () => {
    for (const name of NAMES) {
      await on(null, (c) => c.query(`CREATE DATABASE ${name}`))
      await on(name, (c) => c.query(sql('schema.sql')))
    }
    await on(NAMES[1], (c) => c.query(sql('migrate.sql')))
  }, 60_000)
  afterAll(async () => {
    for (const name of NAMES) await on(null, (c) => c.query(`DROP DATABASE IF EXISTS ${name}`))
  })

  it('migrate.sql adds nothing to a fresh schema', async () => {
    const [only, both] = await Promise.all(NAMES.map((n) => on(n, snapshot)))
    expect(only.length).toBeGreaterThan(300)
    expect(only).toEqual(both)
  })

  it('both files can be applied again, even over duplicate rows', async () => {
    await on(NAMES[0], async (c) => {
      await c.query('DROP INDEX idx_categories_slug')
      await c.query(`INSERT INTO categories (name_uk, name_ru, slug) VALUES ('a', 'a', 'dup'), ('b', 'b', 'dup')`)
      await c.query(sql('schema.sql'))
      await c.query(sql('migrate.sql'))
      const { rows } = await c.query(`SELECT slug FROM categories ORDER BY id`)
      expect(rows.map((r) => r.slug)).toEqual(['dup', 'dup-2'])
    })
  })

  // Runs on every container start, before the server: a failure here is a shop that answers 502.
  it('updates an install that lacks every column added later', async () => {
    const [only] = NAMES
    const before = await on(only, snapshot)
    const added = [...sql('migrate.sql').matchAll(/ALTER TABLE (?:IF EXISTS )?(?:ONLY )?([\w."]+)([^;]*);/gi)].flatMap(([, table, body]) =>
      [...body.matchAll(/ADD COLUMN IF NOT EXISTS ("?\w+"?)/gi)].map(([, column]) => ({ table, column })),
    )
    expect(added).toContainEqual({ table: 'chat_operators', column: 'user_id' })
    await on(only, async (c) => {
      for (const { table, column } of added) await c.query(`ALTER TABLE ${table} DROP COLUMN IF EXISTS ${column} CASCADE`)
    })
    const url = new URL(ADMIN_URL)
    url.pathname = `/${only}`
    await promisify(execFile)(process.execPath, [resolve(__dirname, '../scripts/db-setup.mjs')], { env: { ...process.env, DATABASE_URL: url.toString() } })
    expect(await on(only, snapshot)).toEqual(before)
  })
})
