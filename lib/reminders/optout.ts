import { createHmac, timingSafeEqual } from 'node:crypto'
import { pool } from '@/lib/db'

const normalize = (email: string) => email.trim().toLowerCase().slice(0, 255)

/** Signs a link that arrives by mail; `scope` keeps one kind of link from opening another. */
export function signLink(scope: string, value: string): string {
  const secret = process.env.BETTER_AUTH_SECRET
  if (!secret) throw new Error('BETTER_AUTH_SECRET is not set')
  return createHmac('sha256', secret).update(`${scope}:${value}`).digest('base64url')
}

export function isSignedLink(scope: string, value: string, signature: string): boolean {
  if (!process.env.BETTER_AUTH_SECRET) return false
  const given = Buffer.from(signature)
  const expected = Buffer.from(signLink(scope, value))
  return given.length === expected.length && timingSafeEqual(given, expected)
}

export function unsubscribePath(email: string): string {
  const address = normalize(email)
  return `/unsubscribe?${new URLSearchParams({ email: address, key: signLink('unsubscribe', address) })}`
}

export function isUnsubscribeLink(email: string, key: string): boolean {
  return isSignedLink('unsubscribe', normalize(email), key)
}

/** No more reminders and no waiting "back in stock" letters for this address. */
export async function optOut(email: string): Promise<void> {
  const address = normalize(email)
  await pool.query(`INSERT INTO mail_optouts (email) VALUES ($1) ON CONFLICT DO NOTHING`, [address])
  await pool.query(`DELETE FROM stock_alerts WHERE lower(email) = $1 AND sent_at IS NULL`, [address])
}
