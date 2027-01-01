/**
 * Applies db/schema.sql, then db/migrate.sql, and (optionally) db/seed.sql to
 * the database pointed to by DATABASE_URL. No `psql` binary required — uses
 * the `pg` driver. Finally it stamps the migration-version marker
 * (schema_migrations id = 1) with the sha256 of db/migrate.sql, so the admin
 * "Check DB version" panel and the backup manifest see the database as up
 * to date.
 *
 * This runs on every container start (see the "app" service command in
 * docker-compose.yml), including the auto-update sidecar's "recreate
 * container from new image" flow — that flow only ever swaps the image, it
 * never runs SQL by itself. schema.sql is a `CREATE TABLE IF NOT EXISTS` /
 * `CREATE TABLE ... IF NOT EXISTS column` snapshot, so on an *existing*
 * install it is a no-op for any column added to an already-created table —
 * only migrate.sql's `ALTER TABLE ... ADD COLUMN IF NOT EXISTS` statements
 * actually add those columns to a live production database. Skipping it
 * silently leaves prod behind schema.sql/the app code until someone runs
 * migrate.sql by hand, which previously caused a production outage (missing
 * columns like `products.variants_enabled`, `orders.utm_source`) after an
 * unattended auto-update. migrate.sql is explicitly written to be safe to run
 * repeatedly, so this always runs, unconditionally.
 *
 * By default only schema.sql + migrate.sql are applied — the store is
 * configured through the web setup wizard on first visit
 * (http://localhost:3000). Pass --seed to also load the demo dataset
 * (products, categories, sample orders).
 *
 * Usage:
 *   node --env-file=.env.local scripts/db-setup.mjs          # schema + migrations
 *   node --env-file=.env.local scripts/db-setup.mjs --seed   # schema + migrations + demo data
 *   node --env-file=.env.local scripts/db-setup.mjs --reset  # drop public schema first
 */
import { createHash } from 'node:crypto'
import { Pool } from 'pg'
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { keepBuildFiles } from './keep-build-files.mjs'

function trimQueryJunk(url) {
  let end = url.length
  while (end > 0 && (url[end - 1] === '?' || url[end - 1] === '&')) end -= 1
  return url.slice(0, end)
}

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = join(__dirname, '..')

const args = process.argv.slice(2)
const withSeed = args.includes('--seed')
const reset = args.includes('--reset')

const rawConnectionString = process.env.DATABASE_URL
if (!rawConnectionString) {
  console.error('✗ DATABASE_URL is not set. Copy .env.example to .env.local first.')
  console.error('  Then run: node --env-file=.env.local scripts/db-setup.mjs')
  process.exit(1)
}

// Managed providers (Neon, Supabase, RDS, …) require SSL; local Postgres has none.
const requiresSsl =
  /[?&]sslmode=(require|verify-ca|verify-full)/.test(rawConnectionString) ||
  /\b(neon\.tech|supabase\.co|amazonaws\.com|render\.com|azure\.com|cockroachlabs\.cloud)\b/.test(
    rawConnectionString,
  )

// Strip libpq SSL params so pg does not emit its `sslmode` deprecation warning;
// SSL is passed explicitly via the `ssl` option instead.
const connectionString = trimQueryJunk(
  rawConnectionString
    .replace(/([?&])sslmode=[^&]*/gi, '$1')
    .replace(/([?&])channel_binding=[^&]*/gi, '$1')
    .replace(/\?&/g, '?')
    .replace(/&&+/g, '&'),
)

const pool = new Pool({
  connectionString,
  ssl: requiresSsl ? { rejectUnauthorized: false } : false, // nosemgrep: javascript.lang.security.audit.ssl-verify-disabled.bypass-tls-verification
})

async function run(label, sql) {
  process.stdout.write(`→ ${label}... `)
  await pool.query(sql)
  console.log('ok')
}

/**
 * sha256 of db/migrate.sql, exactly as lib/db/migrate-runner.ts
 * migrationSqlHash() computes it: that function hashes the *bundle*
 * (lib/db/migrate-bundle.ts), and the bundle is generated from
 * db/migrate.sql with CRLF → LF normalization
 * (scripts/sync-migrate-bundle.mjs). Hashing the raw file bytes would
 * write a non-matching hash on a CRLF checkout, and the admin panel
 * would keep reporting "migration available" forever.
 */
function migrationSqlHash() {
  const sql = readFileSync(join(root, 'db', 'migrate.sql'), 'utf8').replace(/\r\n/g, '\n')
  return createHash('sha256').update(sql, 'utf8').digest('hex')
}

async function stampMigrationMarker() {
  process.stdout.write('→ stamping migration marker... ')
  // Same statement as applyMigrations() in lib/db/migrate-runner.ts.
  // migrate.sql itself creates the table, so by this point it exists.
  await pool.query(
    `INSERT INTO public.schema_migrations (id, migrate_sql_sha256, applied_at)
     VALUES (1, $1, now())
     ON CONFLICT (id) DO UPDATE
     SET migrate_sql_sha256 = EXCLUDED.migrate_sql_sha256, applied_at = now()`,
    [migrationSqlHash()],
  )
  console.log('ok')
}

async function main() {
  try {
    if (reset) {
      await run('resetting public schema', 'DROP SCHEMA public CASCADE; CREATE SCHEMA public;')
    }
    const schema = readFileSync(join(root, 'db/schema.sql'), 'utf8')
    try {
      await run('applying schema.sql', schema)
    } catch (e) {
      // 42703 = no such column: schema.sql has an index on a column that an old
      // table gets only from migrate.sql. The whole file was rolled back, so
      // migrate first. Stopping here would keep the shop down after an update.
      if (e.code !== '42703') throw e
      console.log(`${e.message}, migrating first`)
      await run('applying migrate.sql', readFileSync(join(root, 'db/migrate.sql'), 'utf8'))
      await run('applying schema.sql', schema)
    }
    await run('applying migrate.sql', readFileSync(join(root, 'db/migrate.sql'), 'utf8'))
    if (withSeed) {
      await run('applying seed.sql', readFileSync(join(root, 'db/seed.sql'), 'utf8'))
      // seed.sql predates columns like products.slug; migrate.sql's
      // `UPDATE ... WHERE slug IS NULL` only ran on the empty table above.
      await run('re-applying migrate.sql after seed', readFileSync(join(root, 'db/migrate.sql'), 'utf8'))
    }
    // Stamp the migration-version marker (audit P2, 3.4.96): the admin
    // "Check DB version" panel — and the backup manifest — treat only a
    // matching schema_migrations.id = 1 row as "up to date". Only
    // applyMigrations() used to write it, so a normal db:setup install
    // permanently showed "migration available" — including on the VPS,
    // where this script runs on every container start. Must run after the
    // FINAL migrate.sql application, including the post-seed re-apply.
    await stampMigrationMarker()
    console.log('\n✓ Database ready.')
    if (withSeed) {
      console.log('  Demo catalog loaded (no login accounts).')
      console.log('  Create an admin via the wizard at http://localhost:3000')
      console.log('  CI: node scripts/e2e-bootstrap.mjs with E2E_ADMIN_EMAIL / E2E_ADMIN_PASSWORD')
    } else {
      console.log('  Schema applied. Open http://localhost:3000 to run the setup wizard.')
    }
  } catch (e) {
    console.error('\n✗ Failed:', e.message)
    process.exitCode = 1
  } finally {
    await pool.end()
  }
}

/** The container runs this script before the server, so older build files are returned here. */
function returnOldBuildFiles() {
  const current = join(root, '.next/static')
  // Only the Docker image: a checkout has no standalone server next to it.
  if (!existsSync(join(root, 'server.js')) || !existsSync(current)) return
  try {
    const n = keepBuildFiles(current, join(process.env.BACKUP_DIR || join(root, 'data/backups'), '.build-files'))
    console.log(`→ files of earlier versions kept: ${n}`)
  } catch (e) {
    // A full disk or a read-only volume is no reason to keep the shop down.
    console.error('→ files of earlier versions not kept:', e.message)
  }
}

returnOldBuildFiles()
void main()
