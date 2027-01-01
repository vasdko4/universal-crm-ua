import { pool } from '@/lib/db'
import type { FontFile } from '@/lib/design/font-file'

/** Fonts uploaded by the owner. Kept in the database: the same with any photo storage, and in the backup. */

export type OwnFont = { id: number; name: string; variable: boolean }
export const MAX_FONTS = 12
export const MAX_FONT_BYTES = 2 * 1024 * 1024
export const FONT_TYPES: Record<string, string> = { woff2: 'font/woff2', woff: 'font/woff', ttf: 'font/ttf', otf: 'font/otf' }

export async function listFonts(): Promise<OwnFont[]> {
  const { rows } = await pool.query<OwnFont>('SELECT id, name, variable FROM design_fonts ORDER BY name, id')
  return rows
}

/** Null when there are too many already. */
export async function addFont(name: string, file: FontFile, bytes: Buffer): Promise<number | null> {
  const { rows } = await pool.query<{ id: number }>(
    `INSERT INTO design_fonts (name, format, variable, data)
     SELECT $1::varchar, $2::varchar, $3::boolean, $4::text WHERE (SELECT count(*) FROM design_fonts) < ${MAX_FONTS} RETURNING id`,
    [name, file.format, file.variable, bytes.toString('base64')],
  )
  return rows[0]?.id ?? null
}

export async function readFontFile(id: number): Promise<{ type: string; bytes: Buffer } | null> {
  const { rows } = await pool.query<{ format: string; data: string }>('SELECT format, data FROM design_fonts WHERE id = $1', [id])
  const type = rows[0] && FONT_TYPES[rows[0].format]
  return type ? { type, bytes: Buffer.from(rows[0].data, 'base64') } : null
}

export async function deleteFont(id: number): Promise<void> {
  await pool.query('DELETE FROM design_fonts WHERE id = $1', [id])
}
