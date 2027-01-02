/**
 * CSV parsing for the admin product import.
 *
 * Extracted from components/import-manager.tsx so it can be unit-tested
 * without pulling in React. The parser respects quoted fields, which may
 * span multiple physical lines (product descriptions are HTML with real
 * newlines), contain escaped quotes ("") or the delimiter itself.
 */

export type ImportRow = {
  name_uk?: string
  name_ru?: string
  sku?: string
  price?: string
  old_price?: string
  quantity?: string
  description_uk?: string
  description_ru?: string
  meta_description_uk?: string
  meta_description_ru?: string
  unit?: string
  /** `available` of a YML offer: stock is known, its quantity is not. */
  available?: string
  /** "ID" column of our own export. */
  shop_id?: string
}

/**
 * Text of an uploaded price list. Excel saves "CSV" for Cyrillic in
 * windows-1251, and reading that as UTF-8 turned every name into "����".
 */
export function decodeFeedFile(bytes: ArrayBuffer): string {
  const head = new TextDecoder('latin1').decode(bytes.slice(0, 200))
  const declared = /^\s*<\?xml[^>]*encoding=["']([\w-]+)["']/i.exec(head)?.[1]
  for (const encoding of [declared, 'utf-8']) {
    if (!encoding) continue
    try {
      return new TextDecoder(encoding, { fatal: true }).decode(bytes)
    } catch {
      // Unknown or wrong encoding: try the next one.
    }
  }
  return new TextDecoder('windows-1251').decode(bytes)
}

/** One product of an XML price list; understands our tags and the YML ones Prom exports. */
export function feedItemRow(tag: (name: string) => string, attr: (name: string) => string): ImportRow & { prom_id: string } {
  const first = (...names: string[]) => names.map(tag).find(Boolean) ?? ''
  const available = attr('available').toLowerCase()
  const quantity = first('quantity', 'quantity_in_stock', 'stock_quantity')
  return {
    name_uk: first('name_uk', 'name_ua', 'name'),
    name_ru: first('name_ru', 'name'),
    sku: first('sku', 'vendorCode'),
    prom_id: first('prom_id', 'promid', 'id'),
    price: tag('price'),
    old_price: first('old_price', 'oldprice'),
    quantity: quantity || (available === 'false' ? '0' : ''),
    description_uk: first('description_uk', 'description_ua'),
    description_ru: first('description_ru', 'description'),
    unit: tag('unit'),
    available,
  }
}

// Header aliases: accepts either the plain English keys documented in the UI
// (a raw supplier feed) OR the human-readable Russian labels our own
// "Экспорт" button produces (app/api/admin/products/export/route.ts) — so
// export → edit in Excel → re-import round-trips instead of silently
// failing every row with "нет названия".
const CSV_HEADER_ALIASES: Record<string, keyof ImportRow> = {
  name_ru: "name_ru",
  "название (рус)": "name_ru",
  name_uk: "name_uk",
  "название (укр)": "name_uk",
  sku: "sku",
  "артикул": "sku",
  price: "price",
  "цена": "price",
  old_price: "old_price",
  "старая цена": "old_price",
  quantity: "quantity",
  "остаток": "quantity",
  description_ru: "description_ru",
  "описание (рус)": "description_ru",
  description_uk: "description_uk",
  "описание (укр)": "description_uk",
  meta_description_uk: "meta_description_uk",
  "мета-описание (укр)": "meta_description_uk",
  meta_description_ru: "meta_description_ru",
  "мета-описание (рус)": "meta_description_ru",
  unit: "unit",
  // Price lists of Ukrainian suppliers and the export of the Prom cabinet,
  // where the column without a language holds the Russian text.
  "назва": "name_uk",
  "назва (укр)": "name_uk",
  "назва (рус)": "name_ru",
  "назва товару": "name_uk",
  "назва позиції": "name_ru",
  "назва позиції укр": "name_uk",
  "код товару": "sku",
  "ціна": "price",
  "ціна, грн": "price",
  "стара ціна": "old_price",
  "кількість": "quantity",
  "залишок": "quantity",
  "опис (укр)": "description_uk",
  "опис укр": "description_uk",
  "опис (рус)": "description_ru",
  "одиниця виміру": "unit",
}

export function parseCSV(text: string): ImportRow[] {
  // Strip a UTF-8 BOM (our own export prepends one for Excel's benefit).
  const clean = text.replace(/^\uFEFF/, "")

  // Delimiter is auto-detected (our export uses ";" — the Cyrillic-locale
  // Excel default; a plain supplier feed typically uses ",") by checking
  // which one appears more often, outside quotes, in the header line.
  function countUnquoted(line: string, delimiter: string): number {
    let count = 0
    let inQuotes = false
    for (let i = 0; i < line.length; i++) {
      const ch = line[i]
      if (ch === '"') inQuotes = !inQuotes
      else if (ch === delimiter && !inQuotes) count++
    }
    return count
  }
  const headerLine = clean.split(/\r?\n/, 1)[0] ?? ""
  const delimiter = countUnquoted(headerLine, ";") > countUnquoted(headerLine, ",") ? ";" : ","

  // Single-pass parse: a newline only ends a record when we are not inside
  // a quoted field. Splitting into lines first shredded every multiline
  // description into dozens of phantom rows (22036 rows from a 255-row
  // export), which would have created thousands of duplicate products.
  const records: string[][] = []
  let record: string[] = []
  let field = ""
  let inQuotes = false
  function pushField() {
    record.push(field)
    field = ""
  }
  function pushRecord() {
    pushField()
    if (record.length > 1 || record[0].trim() !== "") records.push(record)
    record = []
  }
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i]
    if (inQuotes) {
      if (ch === '"') {
        if (clean[i + 1] === '"') {
          field += '"'
          i++
        } else {
          inQuotes = false
        }
      } else {
        field += ch
      }
    } else if (ch === '"' && field.trim() === "") {
      // Only at the start of a field: in `Телевізор 42"` it is an inch mark.
      field = ""
      inQuotes = true
    } else if (ch === delimiter) {
      pushField()
    } else if (ch === "\r" || ch === "\n") {
      if (ch === "\r" && clean[i + 1] === "\n") i++
      pushRecord()
    } else {
      field += ch
    }
  }
  pushRecord()
  if (records.length < 2) return []

  const rawHeaders = records[0].map((h) => h.trim().toLowerCase())
  const headers: string[] = rawHeaders.map((h) => CSV_HEADER_ALIASES[h] ?? CSV_HEADER_ALIASES[h.replaceAll("_", " ")] ?? h)
  // "Опис" is Russian next to a column of its own for Ukrainian (Prom), otherwise Ukrainian.
  const plain = headers.indexOf("опис")
  if (plain >= 0) headers[plain] = headers.includes("description_uk") ? "description_ru" : "description_uk"
  // In a supplier's file "ID" is the supplier's own number, so only our export counts.
  if (headers[0] === "id" && rawHeaders.includes("статус наличия")) headers[0] = "shop_id"
  return records.slice(1).map((values) => {
    const row: Record<string, string> = {}
    headers.forEach((h, i) => {
      // Our export puts ' before =, +, -, @ so that Excel does not run them.
      row[h] = (values[i] ?? "").trim().replace(/^'(?=[=+\-@])/, "")
    })
    return row as ImportRow
  })
}

/**
 * Number from a price list: "1 299,50", "1299.5", "1.299,50" and "1,299.50".
 * NaN when unreadable or ambiguous ("1,299" may be 1299 or 1.299).
 */
export function parseFeedNumber(raw: unknown): number {
  const s = String(raw ?? '').replace(/\s/g, '')
  if (/^-?\d+(\.\d+)?$/.test(s)) return Number(s)
  if (/^-?\d+,\d{1,2}$/.test(s)) return Number(s.replace(',', '.'))
  if (/^-?\d{1,3}(\.\d{3})+,\d{1,2}$/.test(s)) return Number(s.replaceAll('.', '').replace(',', '.'))
  if (/^-?\d{1,3}(,\d{3})+\.\d{1,2}$/.test(s)) return Number(s.replaceAll(',', ''))
  return Number.NaN
}

const IMPORT_SILENT_MS = 15 * 60_000

/** An import that still works, or stopped so recently that it may be continued by an open page. */
export function isImportActive(task: { status: string | null; updatedAt: Date | string | null }, now = Date.now()): boolean {
  if (task.status !== 'processing' && task.status !== 'pending') return false
  return task.updatedAt != null && now - new Date(task.updatedAt).getTime() < IMPORT_SILENT_MS
}
