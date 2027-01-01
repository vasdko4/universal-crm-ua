import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { vi } from 'vitest'
import { Client } from 'pg'

/**
 * Throwaway Postgres database for tests that need real SQL: TEST_DATABASE_URL
 * or postgres:postgres on localhost:5432. When no server answers `available`
 * is false and the suite skips itself.
 */
const ADMIN_URL = process.env.TEST_DATABASE_URL ?? 'postgresql://postgres:postgres@localhost:5432/postgres'

async function onServer(sql: string) {
  const client = new Client({ connectionString: ADMIN_URL, connectionTimeoutMillis: 2000 })
  await client.connect()
  try {
    await client.query(sql)
  } finally {
    await client.end()
  }
}

export async function liveDatabase(prefix: string) {
  const name = `${prefix}_${process.pid}_${Date.now()}`
  const available = await onServer('SELECT 1').then(
    () => true,
    () => false,
  )
  let pool: typeof import('@/lib/db').pool | undefined

  async function createEmpty() {
    await onServer(`CREATE DATABASE ${name}`)
    const url = new URL(ADMIN_URL)
    url.pathname = `/${name}`
    return url.toString()
  }

  return {
    available,
    /** Creates the database without a schema and returns its URL. */
    createEmpty,
    /** Creates the database, points DATABASE_URL at it and loads the schema. */
    async create() {
      vi.stubEnv('DATABASE_URL', await createEmpty())
      ;({ pool } = await import('@/lib/db'))
      // Imported by the test before this line, lib/db would work with the
      // database of .env.local, and the test would wipe its real orders.
      const { rows } = await pool.query('SELECT current_database() AS db')
      if (rows[0].db !== name) throw new Error(`lib/db was loaded too early and uses the database ${rows[0].db}: import it inside the tests`)
      for (const file of ['db/schema.sql', 'db/migrate.sql']) {
        await pool.query(readFileSync(resolve(import.meta.dirname, '../..', file), 'utf8'))
      }
      return pool
    },
    async drop() {
      await pool?.end()
      await onServer(`DROP DATABASE IF EXISTS ${name} WITH (FORCE)`)
      vi.unstubAllEnvs()
    },
  }
}
