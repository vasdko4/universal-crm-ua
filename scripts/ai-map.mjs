/**
 * AI project map: a searchable index of files, functions, tables, routes and
 * how they are connected. Built from the TypeScript AST and type checker, so
 * it never drifts from the code by hand-editing.
 *
 *   pnpm map                 regenerate docs/ai-map/
 *   pnpm map --check         exit 1 if docs/ai-map/ is out of date
 *   pnpm map:find <name>     look up a function, file, table, route or env var
 *
 * Nothing here imports or executes application code.
 */
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'
import { MODULES, moduleOf } from './ai-map-modules.mjs'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const OUT = join(ROOT, 'docs', 'ai-map')
const SCHEMA_FILE = 'lib/db/schema.ts'
const CHECK = process.argv.includes('--check')

const rel = (p) => relative(ROOT, p).replaceAll('\\', '/')
// Plain code-unit order: the generated files must not depend on the locale.
const byText = (a, b) => (a < b ? -1 : Number(a > b))
const uniq = (a) => [...new Set(a)].sort(byText)
const cut = (s, n) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s)
const flat = (s) => s.replace(/\s+/g, ' ').trim()

// ---------- file list ----------
// Prefer git from a system directory over whatever PATH puts first.
const GIT =
  ['/usr/bin/git', '/usr/local/bin/git', '/opt/homebrew/bin/git', String.raw`C:\Program Files\Git\cmd\git.exe`].find((p) => existsSync(p)) ?? 'git'
const tracked = execFileSync(GIT, ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { cwd: ROOT })
  .toString()
  .split('\0')
  .filter((f) => f && existsSync(join(ROOT, f)) && !f.startsWith('docs/ai-map/'))
  .sort(byText)
const BINARY = /\.(png|jpe?g|webp|svg|ico|gif|woff2?|xlsx)$/i
const CODE = /\.(ts|tsx|mts|mjs|js)$/
const codeFiles = tracked.filter((f) => CODE.test(f))
const isTest = (f) => f.startsWith('tests/') || f.startsWith('e2e/')

// ---------- database schema from SQL ----------
// A live database is schema.sql followed by migrate.sql (scripts/db-setup.mjs
// applies both), and several tables exist only in the second file.
function parseSchema() {
  const tables = {}
  const name = '(?:public\\.)?"?([a-z_]+)"?'
  const addColumn = (t, def, file) => {
    const m = /^"?([A-Za-z_]\w*)"?\s+(\S.*)$/s.exec(def)
    if (!m || /^(PRIMARY|UNIQUE|CONSTRAINT|CHECK|FOREIGN)$/i.test(m[1])) return
    const rest = flat(m[2])
    const type = /^(?:varchar|numeric)\([\d,\s]+\)|^[a-z]+/i.exec(rest)?.[0] ?? rest
    if (t.columns.some((c) => c.name === m[1])) return
    t.columns.push({ name: m[1], type, notNull: /NOT NULL|PRIMARY KEY/i.test(rest), ...(file === t.file ? {} : { from: file }) })
    const fk = /REFERENCES\s+(?:public\.)?"?(\w+)"?\s*\("?(\w+)"?\)(?:\s+ON DELETE (CASCADE|SET NULL|RESTRICT))?/i.exec(rest)
    if (fk) t.foreignKeys.push({ column: m[1], references: `${fk[1]}.${fk[2]}`, onDelete: fk[3] ?? null })
    if (/\bUNIQUE\b/i.test(rest)) t.indexes.push({ name: `${m[1]} (inline)`, unique: true, on: `(${m[1]})` })
  }
  for (const file of ['db/schema.sql', 'db/migrate.sql']) {
    // Comments may contain semicolons or apostrophes; blank them, keep offsets.
    const sql = readFileSync(join(ROOT, file), 'utf8').replace(/--[^\n]*/g, (c) => ' '.repeat(c.length))
    const lineAt = (i) => sql.slice(0, i).split('\n').length
    for (const m of sql.matchAll(new RegExp(`CREATE TABLE\\s+(?:IF NOT EXISTS\\s+)?${name}\\s*\\(\\n([\\s\\S]*?)\\n\\s*\\);`, 'gi'))) {
      const t = (tables[m[1]] ??= { file, line: lineAt(m.index), columns: [], foreignKeys: [], indexes: [] })
      for (const line of m[2].split('\n')) {
        const def = line.trim().replace(/,$/, '')
        if (def) addColumn(t, def, file)
      }
    }
    for (const m of sql.matchAll(new RegExp(`ALTER TABLE\\s+(?:IF EXISTS\\s+)?(?:ONLY\\s+)?${name}\\s+(ADD COLUMN[^;]+);`, 'gi'))) {
      if (!tables[m[1]]) continue
      for (const def of m[2].split(/ADD COLUMN\s+(?:IF NOT EXISTS\s+)?/i)) if (def.trim()) addColumn(tables[m[1]], def.trim().replace(/,$/, ''), file)
    }
    for (const m of sql.matchAll(new RegExp(`CREATE\\s+(UNIQUE\\s+)?INDEX\\s+(?:IF NOT EXISTS\\s+)?(\\w+)\\s+ON\\s+${name}\\s*([^;]+);`, 'gi'))) {
      const t = tables[m[3]]
      if (t && !t.indexes.some((i) => i.name === m[2])) t.indexes.push({ name: m[2], unique: Boolean(m[1]), on: flat(m[4]).replace(/^USING btree /i, '') })
    }
  }
  return tables
}
const tables = parseSchema()

// ---------- TypeScript program ----------
const cfg = ts.readConfigFile(join(ROOT, 'tsconfig.json'), ts.sys.readFile).config
const { options } = ts.convertCompilerOptionsFromJson(cfg.compilerOptions, ROOT)
const program = ts.createProgram(
  codeFiles.map((f) => join(ROOT, f)),
  { ...options, incremental: false, noEmit: true, allowJs: true, checkJs: false },
)
const checker = program.getTypeChecker()
const sources = new Map(codeFiles.map((f) => [f, program.getSourceFile(join(ROOT, f))]).filter(([, s]) => s))

const lineOf = (sf, pos) => sf.getLineAndCharacterOfPosition(pos).line + 1

function docOf(sf, node) {
  const ranges = ts.getLeadingCommentRanges(sf.text, node.getFullStart()) ?? []
  // Only the comment block touching the declaration documents it.
  const block = []
  let edge = node.getStart(sf)
  for (const r of [...ranges].reverse()) {
    if (sf.text.slice(r.end, edge).split('\n').length > 2) break
    block.unshift(sf.text.slice(r.pos, r.end))
    edge = r.pos
  }
  return cleanComment(block.join('\n'))
}
function cleanComment(raw) {
  const lines = raw.split('\n').map((l) => l.trim().replace(/^(?:\/\*\*?|\*\/|\*|\/\/+)/, ''))
  const joined = flat(lines.join(' '))
  const text = joined.endsWith('*/') ? joined.slice(0, -2).trimEnd() : joined
  if (/^(eslint|@ts-|[-=─]+$)/.test(text)) return ''
  const sentence = /^.{25,}?[.!?](?=\s|$)/.exec(text)?.[0] ?? text
  return cut(sentence, 200)
}

// ---------- pass 1: declarations ----------
const fns = [] // function records
const byNode = new Map() // declaration node -> record
const files = Object.create(null) // no prototype: keys come from source text
const drizzle = new Map() // variable name -> table name
for (const st of sources.get(SCHEMA_FILE).statements) {
  if (!ts.isVariableStatement(st)) continue
  for (const d of st.declarationList.declarations) {
    if (d.initializer && ts.isCallExpression(d.initializer) && d.initializer.expression.getText() === 'pgTable') {
      drizzle.set(d.name.text, d.initializer.arguments[0].text)
    }
  }
}

const isFn = (n) => n && (ts.isArrowFunction(n) || ts.isFunctionExpression(n))
/** Unwraps cache(fn), memo(fn), forwardRef(fn) so wrapped functions are indexed too. */
function innerFn(init) {
  if (!init) return null
  if (isFn(init)) return init
  if (ts.isAsExpression(init) || ts.isParenthesizedExpression(init)) return innerFn(init.expression)
  if (ts.isCallExpression(init)) return init.arguments.map(innerFn).find(Boolean) ?? null
  return null
}
const hasMod = (n, k) => Boolean(ts.canHaveModifiers(n) && ts.getModifiers(n)?.some((m) => m.kind === k))

function kindOf(name, file, node) {
  if (/^use[A-Z]/.test(name)) return 'hook'
  if (/\.tsx$/.test(file) && /^[A-Z]/.test(name)) return 'component'
  if (ts.isMethodDeclaration(node)) return 'method'
  if (/\/route\.ts$/.test(file) && /^(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)$/.test(name)) return 'route-handler'
  return 'function'
}

for (const [file, sf] of sources) {
  const directives = sf.statements
    .slice(0, 3)
    .filter((s) => ts.isExpressionStatement(s) && ts.isStringLiteral(s.expression))
    .map((s) => s.expression.text)
  const firstRange = (ts.getLeadingCommentRanges(sf.text, 0) ?? [])[0]
  const rec = (files[file] = {
    path: file,
    module: moduleOf(file),
    lines: sf.text.split('\n').length - (sf.text.endsWith('\n') ? 1 : 0),
    runtime: directives.includes('use client') ? 'client' : directives.includes('use server') ? 'server-action' : undefined,
    doc: firstRange ? cleanComment(sf.text.slice(firstRange.pos, firstRange.end)) : '',
    functions: [],
    consts: [],
    types: [],
    imports: new Set(),
    packages: new Set(),
    importedBy: [],
    tests: [],
    env: new Set(),
  })

  const exportedNames = new Set()
  for (const st of sf.statements) {
    if (ts.isExportDeclaration(st) && st.exportClause && ts.isNamedExports(st.exportClause)) {
      for (const e of st.exportClause.elements) exportedNames.add((e.propertyName ?? e.name).text)
    }
  }
  const add = (name, declNode, fnNode, outer, exported, isDefault) => {
    const ret = fnNode.type ? `: ${fnNode.type.getText(sf)}` : ''
    const r = {
      name,
      file,
      line: lineOf(sf, outer.getStart(sf)),
      end: lineOf(sf, fnNode.end),
      kind: kindOf(name, file, declNode),
      exported: exported || exportedNames.has(name.split('.')[0]),
      isDefault: isDefault || undefined,
      async: hasMod(fnNode, ts.SyntaxKind.AsyncKeyword) || undefined,
      sig: cut(flat(`(${fnNode.parameters.map((p) => p.getText(sf)).join(', ')})${ret}`), 260),
      doc: docOf(sf, outer),
      inner: [],
      calls: new Set(),
      calledBy: [],
      tests: [],
      reads: new Set(),
      writes: new Set(),
      guards: new Set(),
      env: new Set(),
    }
    r.id = `${file}#${name}`
    fns.push(r)
    rec.functions.push(name)
    byNode.set(declNode, r)
    byNode.set(fnNode, r)
    r.node = fnNode
  }

  // Test files are indexed as files only: their describe/it bodies are not API.
  if (isTest(file)) continue
  for (const st of sf.statements) {
    const exp = hasMod(st, ts.SyntaxKind.ExportKeyword)
    const def = hasMod(st, ts.SyntaxKind.DefaultKeyword)
    if (ts.isFunctionDeclaration(st) && st.body) add(st.name?.text ?? 'default', st, st, st, exp, def)
    else if (ts.isVariableStatement(st)) {
      for (const d of st.declarationList.declarations) {
        if (!ts.isIdentifier(d.name)) continue
        const f = innerFn(d.initializer)
        if (f) add(d.name.text, d, f, st, exp)
        else if (exp || exportedNames.has(d.name.text)) rec.consts.push(`${d.name.text}:${lineOf(sf, d.getStart(sf))}`)
      }
    } else if (ts.isClassDeclaration(st) && st.name) {
      if (exp) rec.consts.push(`class ${st.name.text}:${lineOf(sf, st.getStart(sf))}`)
      for (const m of st.members) {
        if (ts.isMethodDeclaration(m) && m.body) add(`${st.name.text}.${m.name.getText(sf)}`, m, m, m, exp)
      }
    } else if ((ts.isTypeAliasDeclaration(st) || ts.isInterfaceDeclaration(st) || ts.isEnumDeclaration(st)) && exp) {
      rec.types.push(`${st.name.text}:${lineOf(sf, st.getStart(sf))}`)
    } else if (ts.isExportAssignment(st)) {
      const f = innerFn(st.expression)
      if (f) add('default', st, f, st, true, true)
    }
  }
}

// ---------- pass 2: relations ----------
function resolve(sym) {
  if (!sym) return null
  const isAlias = (sym.flags & ts.SymbolFlags.Alias) !== 0
  const target = isAlias ? checker.getAliasedSymbol(sym) : sym
  const d = target?.valueDeclaration ?? target?.declarations?.[0]
  return d ?? null
}
/** `const { x } = await import('…')`: x is a local binding, follow it to the module export. */
function resolveBinding(decl) {
  if (!decl || !ts.isBindingElement(decl) || !ts.isObjectBindingPattern(decl.parent)) return decl
  const type = checker.getTypeAtLocation(decl.parent)
  const key = (decl.propertyName ?? decl.name).getText()
  return resolve(type.getProperty(key)) ?? decl
}
const tableNames = Object.keys(tables)
const SQL_WRITE = new RegExp(`\\b(?:INSERT INTO|UPDATE|DELETE FROM|TRUNCATE(?: TABLE)?)\\s+(?:ONLY\\s+)?(?:public\\.)?"?(${tableNames.join('|')})\\b"?`, 'gi')
const SQL_READ = new RegExp(`\\b(?:FROM|JOIN)\\s+(?:public\\.)?"?(${tableNames.join('|')})\\b"?`, 'gi')
function scanSql(text, hit) {
  // Cheap filter: prose such as "update orders" must not count as SQL.
  if (!/\b(SELECT|INSERT INTO|UPDATE|DELETE FROM|JOIN|TRUNCATE)\b/.test(text)) return
  for (const m of text.matchAll(SQL_WRITE)) hit('writes', m[1].toLowerCase())
  for (const m of text.replace(/DELETE\s+FROM/g, 'DELETE').matchAll(SQL_READ)) hit('reads', m[1].toLowerCase())
}
/** Classifies how a Drizzle table identifier is used, from its syntactic position. */
function drizzleUse(id) {
  let p = id.parent
  if (ts.isCallExpression(p) && ts.isPropertyAccessExpression(p.expression)) {
    const m = p.expression.name.text
    if (/^(insert|update|delete)$/.test(m)) return 'writes'
    if (/^(from|\w*[jJ]oin|\$count)$/.test(m)) return 'reads'
  }
  if (ts.isTemplateSpan(p)) {
    const t = p.parent
    const i = t.templateSpans.indexOf(p)
    const before = (i === 0 ? t.head : t.templateSpans[i - 1].literal).text
    if (/(INSERT INTO|UPDATE|DELETE FROM)\s*$/i.test(before)) return 'writes'
    if (/(FROM|JOIN)\s*$/i.test(before)) return 'reads'
  }
  return null
}

const GUARDS = new Set([
  'assertPermission', 'assertWritePermission', 'requirePermission', 'requireWritePermission', 'requireOwner', 'requireAdmin',
  'getAdminUser', 'getAdminUserWithPermission', 'getAdminUserWithWritePermission', 'getShopUser', 'staffTwoFactorSatisfied',
  'authorizeCronRequest', 'csrfCheck', 'isRateLimited', 'isRateLimitedHot', 'authorizeSetupToken', 'canAccessGuestOrder',
  'wayforpayVerifyCallback', 'liqpayVerifyCallback',
])

for (const [file, sf] of sources) {
  const frec = files[file]
  const addImport = (spec) => {
    const r = ts.resolveModuleName(spec, sf.fileName, program.getCompilerOptions(), ts.sys).resolvedModule
    const p = r && !r.isExternalLibraryImport ? rel(r.resolvedFileName) : null
    if (p && files[p]) frec.imports.add(p)
    else if (!spec.startsWith('.') && !spec.startsWith('@/')) {
      frec.packages.add(spec.split('/').slice(0, spec.startsWith('@') ? 2 : 1).join('/'))
    }
  }
  const visit = (node, owner) => {
    const own = byNode.get(node)
    if (own) owner = own
    else if (owner && (ts.isFunctionDeclaration(node) || (ts.isVariableDeclaration(node) && innerFn(node.initializer) && ts.isIdentifier(node.name) && isFn(node.initializer)))) {
      if (node.name) owner.inner.push(`${node.name.text}:${lineOf(sf, node.getStart(sf))}`)
    }

    if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier) addImport(node.moduleSpecifier.text)
    if (ts.isCallExpression(node) && node.arguments[0] && ts.isStringLiteralLike(node.arguments[0])) {
      if (node.expression.kind === ts.SyntaxKind.ImportKeyword) addImport(node.arguments[0].text)
      // Tests that assert on source text or mock a module still cover it.
      if (isTest(file)) {
        const t = node.arguments[0].text
        if (files[t]) frec.imports.add(t)
      }
    }

    if (ts.isPropertyAccessExpression(node) && node.expression.getText(sf) === 'process.env') {
      frec.env.add(node.name.text)
      owner?.env.add(node.name.text)
    }

    if (ts.isIdentifier(node) && !ts.isImportSpecifier(node.parent) && !ts.isImportClause(node.parent)) {
      const isDeclName = node.parent.name === node && !ts.isPropertyAccessExpression(node.parent)
      if (!isDeclName) {
        const sym = ts.isShorthandPropertyAssignment(node.parent)
          ? checker.getShorthandAssignmentValueSymbol(node.parent)
          : checker.getSymbolAtLocation(node)
        const decl = resolveBinding(resolve(sym))
        const target = decl && (byNode.get(decl) ?? null)
        if (target && target !== owner) {
          if (owner) owner.calls.add(target.id)
          else frec.topCalls = (frec.topCalls ?? new Set()).add(target.id)
          if (owner && GUARDS.has(target.name) && ts.isCallExpression(node.parent) && node.parent.expression === node) {
            const arg = node.parent.arguments[0]
            const literal = arg && ts.isStringLiteralLike(arg) ? `('${arg.text}')` : ''
            owner.guards.add(target.name + literal)
          }
        }
        if (decl && drizzle.has(node.text) && ts.isVariableDeclaration(decl) && rel(decl.getSourceFile().fileName) === SCHEMA_FILE) {
          const use = drizzleUse(node)
          if (use) (owner ?? (frec.sql ??= { reads: new Set(), writes: new Set() }))[use].add(drizzle.get(node.text))
        }
      }
    }
    if (ts.isStringLiteralLike(node) || ts.isTemplateExpression(node)) {
      if (file !== 'lib/db/migrate-bundle.ts' && !isTest(file)) {
        scanSql(node.getText(sf), (op, t) => (owner ?? (frec.sql ??= { reads: new Set(), writes: new Set() }))[op].add(t))
      }
    }
    ts.forEachChild(node, (c) => visit(c, owner))
  }
  visit(sf, null)
}

const byId = new Map(fns.map((f) => [f.id, f]))
for (const f of fns) for (const c of f.calls) byId.get(c)?.calledBy.push(f.id)
for (const [file, r] of Object.entries(files)) {
  for (const c of r.topCalls ?? []) {
    if (isTest(file)) byId.get(c)?.tests.push(file)
    else byId.get(c)?.calledBy.push(`${file}#(top level)`)
  }
  for (const i of r.imports) (isTest(file) ? files[i].tests : files[i].importedBy).push(file)
}

/** Guards and table access reached through same-file helpers or named callees, depth-limited. */
function reach(f, pick, follow, seen = new Set(), depth = 6) {
  if (seen.has(f.id) || depth < 0) return new Set()
  seen.add(f.id)
  const out = new Set(pick(f))
  for (const c of f.calls) {
    const t = byId.get(c)
    if (t && follow(f, t)) for (const x of reach(t, pick, follow, seen, depth - 1)) out.add(x)
  }
  return out
}
const sameFile = (a, b) => a.file === b.file
const serverSide = (_a, b) => !GUARDS.has(b.name) && files[b.file].runtime !== 'client'

// ---------- routes ----------
const routes = []
for (const file of codeFiles) {
  const m = /^app\/(.*?)\/?(page|route)\.tsx?$/.exec(file) ?? (/^app\/(sitemap|robots)\.ts$/.test(file) ? [null, file.slice(4, -3), 'meta'] : null)
  if (!m) continue
  const ext = { sitemap: '.xml', robots: '.txt' }[m[1]] ?? ''
  const url = '/' + m[1].split('/').filter((s) => s && !/^\(.*\)$/.test(s)).join('/') + (m[2] === 'meta' ? ext : '')
  const own = fns.filter((f) => f.file === file)
  const entry = m[2] === 'route' ? own.filter((f) => f.kind === 'route-handler') : own.filter((f) => f.isDefault)
  const list = entry.length ? entry : [null]
  for (const f of list) {
    routes.push({
      url,
      type: m[2],
      method: m[2] === 'route' ? (f?.name ?? '(re-export)') : 'GET',
      file,
      line: f?.line ?? 1,
      guards: f ? uniq(reach(f, (x) => x.guards, sameFile)) : [],
      reads: f ? uniq(reach(f, (x) => x.reads, serverSide)) : [],
      writes: f ? uniq(reach(f, (x) => x.writes, serverSide)) : [],
    })
  }
}
routes.sort((a, b) => a.url.localeCompare(b.url) || a.method.localeCompare(b.method))

// ---------- non-code files ----------
for (const f of tracked) {
  if (files[f]) continue
  const base = { path: f, module: moduleOf(f), functions: [], consts: [], types: [], imports: new Set(), packages: new Set(), importedBy: [], tests: [], env: new Set(), doc: '' }
  if (BINARY.test(f)) base.asset = true
  else {
    const text = readFileSync(join(ROOT, f), 'utf8')
    base.lines = text.split('\n').length - 1
    // Leading comment block: everything after the shebang up to the first line of code.
    const lines = text.split('\n').map((l) => l.trim())
    if (lines[0].startsWith('#!')) lines.shift()
    const codeAt = lines.findIndex((l) => l && !l.startsWith('#') && !l.startsWith('--'))
    base.doc = cleanComment(lines.slice(0, codeAt === -1 ? undefined : codeAt).map((l) => l.replace(/^(?:#+|--+)\s?/, '')).join('\n'))
    if (/\.(sh|py)$/.test(f)) base.functions = [...text.matchAll(/^(?:def )?(\w+)\s*\(.*\)\s*[:{]/gm)].map((m) => m[1])
  }
  files[f] = base
}

// ---------- serialise ----------
const compact = (o) =>
  Object.fromEntries(
    Object.entries(o)
      .map(([k, v]) => [k, v instanceof Set ? uniq(v) : v])
      .filter(([, v]) => v !== undefined && v !== '' && v !== false && !(Array.isArray(v) && v.length === 0)),
  )
const fnOut = fns
  .sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line)
  .map((f) =>
    compact({
      name: f.name, kind: f.kind, file: f.file, line: f.line, end: f.end, module: files[f.file].module,
      exported: f.exported, async: f.async, sig: f.sig, doc: f.doc, guards: uniq(reach(f, (x) => x.guards, sameFile)),
      reads: f.reads, writes: f.writes, env: f.env, calls: f.calls, calledBy: uniq(f.calledBy), tests: uniq(f.tests), inner: f.inner,
    }),
  )
const fileOut = Object.values(files)
  .sort((a, b) => a.path.localeCompare(b.path))
  .map((f) => {
    const own = fnOut.filter((x) => x.file === f.path)
    return compact({
      path: f.path, module: f.module, lines: f.lines, asset: f.asset, runtime: f.runtime, doc: f.doc,
      functions: f.functions, consts: f.consts, types: f.types,
      reads: uniq([...own.flatMap((x) => x.reads ?? []), ...(f.sql?.reads ?? [])]),
      writes: uniq([...own.flatMap((x) => x.writes ?? []), ...(f.sql?.writes ?? [])]),
      env: f.env, packages: f.packages, imports: f.imports, importedBy: uniq(f.importedBy), tests: uniq(f.tests),
    })
  })

/** Relations the schema does not enforce: `<thing>_id` columns that point at a known table by name. */
const LOGICAL = {
  product_id: 'products.id', order_id: 'orders.id', customer_id: 'customers.id', category_id: 'categories.id', variant_id: 'product_variants.id',
  promotion_id: 'promotions.id', payment_id: 'payments.id', group_id: 'product_groups.id', site_group_id: 'site_groups.id',
  marketplace_category_id: 'marketplace_categories.id', auto_discount_id: 'promotions.id', user_id: 'user.id', userId: 'user.id',
}
for (const [name, t] of Object.entries(tables)) {
  t.drizzle = [...drizzle].find(([, v]) => v === name)?.[0] ?? null
  t.logicalRefs = t.columns
    .filter((c) => !t.foreignKeys.some((fk) => fk.column === c.name))
    .map((c) => ({ column: c.name, references: c.name === 'parent_id' ? `${name}.id` : name === 'articles' && c.name === 'category_id' ? 'article_categories.id' : LOGICAL[c.name] }))
    .filter((r) => r.references)
  t.readBy = fnOut.filter((f) => f.reads?.includes(name)).map((f) => `${f.file}#${f.name}`)
  t.writtenBy = fnOut.filter((f) => f.writes?.includes(name)).map((f) => `${f.file}#${f.name}`)
}
if (tables.payments) tables.payments.logicalRefs.push({ column: 'order_reference', references: 'orders.order_number' })
if (tables.promotion_usages) tables.promotion_usages.logicalRefs.push({ column: 'order_reference', references: 'orders.order_number' })

const env = {}
for (const f of fileOut) for (const e of f.env ?? []) if (!isTest(f.path)) (env[e] ??= []).push(f.path)
const example = readFileSync(join(ROOT, '.env.example'), 'utf8')

// ---------- output ----------
const outputs = {}
const jsonl = (rows) => rows.map((r) => JSON.stringify(r)).join('\n') + '\n'
outputs['functions.jsonl'] = jsonl(fnOut)
outputs['files.jsonl'] = jsonl(fileOut)
outputs['routes.jsonl'] = jsonl(routes.map(compact))
outputs['database.json'] = JSON.stringify(tables, null, 1) + '\n'

const GEN = '<!-- Сгенерировано: pnpm map. Не править руками. -->\n\n'
const live = fileOut.filter((f) => !f.asset && !isTest(f.path))
const md = (s) => String(s ?? '').replaceAll('|', '\\|').replaceAll('<', '&lt;')
const link = (f, l) => `[${f.replace(/^.*\/(?=[^/]+\/[^/]+$)/, '')}${l ? ':' + l : ''}](../../${encodeURI(f).replaceAll('(', '%28').replaceAll(')', '%29')}${l ? '#L' + l : ''})`
const top = (list, n) => list.slice(0, n).join(', ') + (list.length > n ? ` и ещё ${list.length - n}` : '')

{
  const deps = {}
  for (const f of live) for (const i of f.imports ?? []) {
    const to = files[i].module
    if (to !== f.module) ((deps[f.module] ??= {})[to] = (deps[f.module][to] ?? 0) + 1)
  }
  let s = `# Модули\n\n${GEN}В проекте нет системы плагинов: «модуль» здесь означает доменную группу файлов из \`scripts/ai-map-modules.mjs\`.\n\n| Модуль | Файлов | Строк | Функций | Пишет в таблицы | Зависит от |\n|---|--:|--:|--:|---|---|\n`
  const rows = MODULES.filter((m) => m.id !== 'tests').map((m) => {
    const fl = live.filter((f) => f.module === m.id)
    const d = Object.entries(deps[m.id] ?? {}).sort((a, b) => b[1] - a[1]).map(([k]) => k)
    return { m, fl, d, fn: fnOut.filter((f) => f.module === m.id), w: uniq(fl.flatMap((f) => f.writes ?? [])), r: uniq(fl.flatMap((f) => f.reads ?? [])) }
  })
  for (const { m, fl, d, fn, w } of rows) s += `| [${m.id}](#${m.id}) | ${fl.length} | ${fl.reduce((a, f) => a + (f.lines ?? 0), 0)} | ${fn.length} | ${top(w, 6) || '—'} | ${top(d, 6) || '—'} |\n`
  for (const { m, fl, d, w, r } of rows) {
    s += `\n## ${m.id}\n\n**${m.title}.** ${m.about}\n\n`
    if (r.length) s += `- Читает: ${r.join(', ')}\n`
    if (w.length) s += `- Пишет: ${w.join(', ')}\n`
    if (d.length) s += `- Зависит от: ${d.join(', ')}\n`
    const used = Object.entries(deps).filter(([, v]) => v[m.id]).map(([k]) => k)
    if (used.length) s += `- Используется в: ${used.join(', ')}\n`
    s += `\n| Файл | Строк | Функций | Описание |\n|---|--:|--:|---|\n`
    for (const f of fl) s += `| ${link(f.path)} | ${f.lines ?? ''} | ${f.functions?.length ?? 0} | ${md(f.doc)} |\n`
  }
  outputs['MODULES.md'] = s
}
{
  let s = `# Все функции\n\n${GEN}Всего ${fnOut.length}. Сигнатуры, вызовы и таблицы: \`functions.jsonl\` или \`pnpm map:find <имя>\`. **Жирным** выделены экспортируемые. «Вызовов» — число мест в коде, где функция используется (без тестов).\n`
  for (const m of MODULES) {
    const list = fnOut.filter((f) => f.module === m.id)
    if (!list.length) continue
    s += `\n## ${m.id} — ${m.title}\n`
    let cur = ''
    for (const f of list) {
      if (f.file !== cur) {
        cur = f.file
        s += `\n### ${f.file}\n\n| Функция | Строка | Вид | Вызовов | Описание |\n|---|--:|---|--:|---|\n`
      }
      s += `| ${f.exported ? `**${f.name}**` : f.name} | ${f.line} | ${f.kind} | ${f.calledBy?.length ?? 0} | ${md(cut(f.doc ?? '', 140))} |\n`
    }
  }
  outputs['FUNCTIONS.md'] = s
}
{
  const names = Object.keys(tables).sort(byText)
  let s = `# База данных\n\n${GEN}Источник: \`db/schema.sql\` и затем \`db/migrate.sql\` (установщик применяет оба). ${names.length} таблиц. Полные списки читающих и пишущих функций: \`database.json\`.\n\nВнешние ключи есть только у части таблиц. Остальные связи логические: их поддерживает код приложения, а не PostgreSQL. Знак «?» — колонка допускает NULL, «ᵐ» — колонка добавлена только в \`migrate.sql\`.\n\n## Схема связей\n\nСплошная линия — внешний ключ, пунктир — логическая связь.\n\n\`\`\`mermaid\nflowchart LR\n`
  const seen = new Set()
  for (const n of names) {
    for (const [refs, arrow] of [[tables[n].foreignKeys, '-->'], [tables[n].logicalRefs, '-.->']]) for (const r of refs) {
      const target = r.references.split('.')[0]
      const e = `  ${n}["${n}"] ${arrow}|${r.column}| ${target}["${target}"]`
      if (!seen.has(e)) { seen.add(e); s += e + '\n' }
    }
  }
  s += '```\n\n| Таблица | Drizzle | Колонок | Читают | Пишут |\n|---|---|--:|--:|--:|\n'
  for (const n of names) s += `| [${n}](#${n}) | ${tables[n].drizzle ?? '— (сырой SQL)'} | ${tables[n].columns.length} | ${tables[n].readBy.length} | ${tables[n].writtenBy.length} |\n`
  for (const n of names) {
    const t = tables[n]
    s += `\n### ${n}\n\n[${t.file}:${t.line}](../../${t.file}#L${t.line})\n\n`
    s += `- Колонки: ${t.columns.map((c) => `\`${c.name}\` ${c.type}${c.notNull ? '' : '?'}${c.from ? ' ᵐ' : ''}`).join(', ')}\n`
    if (t.foreignKeys.length) s += `- Внешние ключи: ${t.foreignKeys.map((r) => `${r.column} → ${r.references}${r.onDelete ? ` (${r.onDelete})` : ''}`).join(', ')}\n`
    if (t.logicalRefs.length) s += `- Логические связи: ${t.logicalRefs.map((r) => `${r.column} → ${r.references}`).join(', ')}\n`
    if (t.indexes.length) s += `- Индексы: ${t.indexes.map((i) => `\`${i.name}\`${i.unique ? ' UNIQUE' : ''} ${i.on}`).join('; ')}\n`
    if (t.writtenBy.length) s += `- Пишут: ${top(t.writtenBy.map((x) => `\`${x}\``), 12)}\n`
    if (t.readBy.length) s += `- Читают: ${top(t.readBy.map((x) => `\`${x}\``), 8)}\n`
  }
  outputs['DATABASE.md'] = s
}
{
  const g = (l) => (l?.length ? l.map((x) => `\`${x}\``).join(', ') : '**нет**')
  let s = `# Маршруты и серверные действия\n\n${GEN}Колонка «Проверки» показывает проверки, найденные в самом обработчике и в помощниках того же файла. «**нет**» не означает уязвимость: страница может быть публичной, а проверка может стоять в layout или глубже. Это список мест для просмотра глазами.\n\n## HTTP API\n\n| Метод | URL | Проверки | Пишет | Код |\n|---|---|---|---|---|\n`
  for (const r of routes.filter((r) => r.type !== 'page')) s += `| ${r.method} | ${r.url} | ${g(r.guards)} | ${r.writes.join(', ') || '—'} | ${link(r.file, r.line)} |\n`
  s += `\n## Страницы\n\n| URL | Проверки | Читает | Код |\n|---|---|---|---|\n`
  for (const r of routes.filter((r) => r.type === 'page')) s += `| ${r.url} | ${g(r.guards)} | ${top(r.reads, 6) || '—'} | ${link(r.file, r.line)} |\n`
  s += `\n## Серверные действия\n\nКаждая экспортируемая функция файла с \`'use server'\` доступна извне как POST, поэтому проверять права должна сама.\n\n| Функция | Проверки | Пишет | Код |\n|---|---|---|---|\n`
  for (const f of fnOut) {
    if (files[f.file].runtime === 'server-action' && f.exported) s += `| ${f.name} | ${g(f.guards)} | ${f.writes?.join(', ') ?? '—'} | ${link(f.file, f.line)} |\n`
  }
  s += `\n## Переменные окружения\n\n| Имя | В .env.example | Где читается |\n|---|---|---|\n`
  for (const e of Object.keys(env).sort(byText)) s += `| \`${e}\` | ${new RegExp(`^#?\\s*${e}=`, 'm').test(example) ? 'да' : '**нет**'} | ${top(env[e].map((x) => link(x)), 4)} |\n`
  outputs['ROUTES.md'] = s
}

const orphan = fileOut.filter((f) => f.module === 'unassigned')
if (orphan.length) console.warn(`[ai-map] no module for: ${orphan.map((f) => f.path).join(', ')} — add a pattern to scripts/ai-map-modules.mjs`)

mkdirSync(OUT, { recursive: true })
let stale = 0
for (const [name, text] of Object.entries(outputs)) {
  const p = join(OUT, name)
  const same = existsSync(p) && readFileSync(p, 'utf8') === text
  if (same) continue
  stale++
  if (CHECK) console.error(`[ai-map] out of date: docs/ai-map/${name}`)
  else writeFileSync(p, text)
}
if (CHECK && stale) {
  console.error('[ai-map] run: pnpm map')
  process.exit(1)
}
console.log(`[ai-map] ${fileOut.length} files, ${fnOut.length} functions, ${Object.keys(tables).length} tables, ${routes.length} routes; ${CHECK ? 'up to date' : `${stale} file(s) written`}`)
