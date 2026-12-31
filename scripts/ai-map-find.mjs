/**
 * Lookup over docs/ai-map/ (build it with `pnpm map`).
 *
 *   pnpm map:find settlePayment          function: signature, guards, tables, callers
 *   pnpm map:find lib/payments/settle.ts file: exports, imports, importers, tests
 *   pnpm map:find orders                 table: columns, relations, readers, writers
 *   pnpm map:find /api/track             route
 *   pnpm map:find CRON_SECRET            environment variable
 *
 * Exact matches win; otherwise the closest partial matches are listed.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'docs', 'ai-map')
const lines = (f) => readFileSync(join(DIR, f), 'utf8').trim().split('\n').map((l) => JSON.parse(l))
const q = process.argv.slice(2).join(' ').trim()
if (!q) {
  console.error('usage: pnpm map:find <function | file | table | /route | ENV_VAR>')
  process.exit(2)
}

const fns = lines('functions.jsonl')
const files = lines('files.jsonl')
const routes = lines('routes.jsonl')
const tables = JSON.parse(readFileSync(join(DIR, 'database.json'), 'utf8'))

const list = (label, items, max = 40) => {
  if (!items?.length) return
  console.log(`  ${label}:`)
  for (const i of items.slice(0, max)) console.log(`    ${i}`)
  if (items.length > max) console.log(`    … +${items.length - max}`)
}
const row = (label, v) => v && v.length !== 0 && console.log(`  ${label}: ${Array.isArray(v) ? v.join(', ') : v}`)

function showFn(f) {
  console.log(`\nFUNCTION ${f.name}  ${f.file}:${f.line}-${f.end}  [${f.module}, ${f.kind}${f.exported ? ', exported' : ''}]`)
  row('signature', f.sig)
  row('about', f.doc)
  row('guards', f.guards)
  row('reads', f.reads)
  row('writes', f.writes)
  row('env', f.env)
  list('calls', f.calls)
  list('called by', f.calledBy)
  row('tests', f.tests)
}
function showFile(f) {
  console.log(`\nFILE ${f.path}  [${f.module}${f.runtime ? ', ' + f.runtime : ''}, ${f.lines ?? 0} lines]`)
  row('about', f.doc)
  row('functions', f.functions)
  row('consts', f.consts)
  row('types', f.types)
  row('reads', f.reads)
  row('writes', f.writes)
  row('env', f.env)
  list('imports', f.imports)
  list('imported by', f.importedBy)
  row('tests', f.tests)
}
function showTable(n) {
  const t = tables[n]
  console.log(`\nTABLE ${n}  ${t.file}:${t.line}  [drizzle: ${t.drizzle ?? 'none, raw SQL'}]`)
  row('columns', t.columns.map((c) => `${c.name} ${c.type}${c.notNull ? '' : '?'}`))
  row('foreign keys', t.foreignKeys.map((r) => `${r.column} -> ${r.references}`))
  row('logical refs', t.logicalRefs.map((r) => `${r.column} -> ${r.references}`))
  row('indexes', t.indexes.map((i) => `${i.name}${i.unique ? ' UNIQUE' : ''} ${i.on}`))
  list('written by', t.writtenBy)
  list('read by', t.readBy)
}
function showRoute(r) {
  console.log(`\nROUTE ${r.method} ${r.url}  ${r.file}:${r.line}`)
  row('guards', r.guards)
  row('reads', r.reads)
  row('writes', r.writes)
}

const low = q.toLowerCase()
const exact = [
  ...fns.filter((f) => f.name === q || `${f.file}#${f.name}` === q).map((f) => () => showFn(f)),
  ...files.filter((f) => f.path === q).map((f) => () => showFile(f)),
  ...(Object.hasOwn(tables, q) ? [() => showTable(q)] : []),
  ...routes.filter((r) => r.url === q).map((r) => () => showRoute(r)),
]
const envUsers = files.filter((f) => f.env?.includes(q)).map((f) => f.path)
if (exact.length || envUsers.length) {
  exact.forEach((show) => show())
  if (envUsers.length) {
    console.log(`\nENV ${q}`)
    list('read in', envUsers)
  }
} else {
  const hits = [
    ...fns.filter((f) => f.name.toLowerCase().includes(low)).map((f) => `function ${f.name}  ${f.file}:${f.line}`),
    ...files.filter((f) => f.path.toLowerCase().includes(low)).map((f) => `file     ${f.path}`),
    ...Object.keys(tables).filter((t) => t.includes(low)).map((t) => `table    ${t}`),
    ...routes.filter((r) => r.url.toLowerCase().includes(low)).map((r) => `route    ${r.method} ${r.url}  ${r.file}`),
    ...fns.filter((f) => f.doc?.toLowerCase().includes(low)).map((f) => `about    ${f.name}  ${f.file}:${f.line}  ${f.doc}`),
  ]
  if (!hits.length) {
    console.error(`nothing found for "${q}"`)
    process.exit(1)
  }
  console.log(hits.slice(0, 60).join('\n'))
  if (hits.length > 60) console.log(`… +${hits.length - 60}`)
}
