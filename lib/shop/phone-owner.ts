import { pool } from '@/lib/db'

// The phone number is the stable customer identifier: it must be unique
// across accounts. Comparison uses the last 9 digits (operator + subscriber),
// which is format-independent ('+380 67...', '067...', '380...').
export async function phoneTakenByOther(normPhone: string, exceptUserId?: string) {
  const digits = normPhone.replace(/\D/g, '')
  const { rows } = await pool.query(
    `SELECT 1 FROM "user"
     WHERE phone IS NOT NULL AND phone <> ''
       AND right(regexp_replace(phone, '[^0-9]', '', 'g'), 9) = right($1, 9)
       AND ($2::text IS NULL OR id <> $2)
     LIMIT 1`,
    [digits, exceptUserId ?? null],
  )
  return rows.length > 0
}
