import { describe, it, expect, vi, beforeEach } from 'vitest'

const { query, signUpEmail } = vi.hoisted(() => ({ query: vi.fn(), signUpEmail: vi.fn() }))

vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))
vi.mock('@/lib/auth', () => ({ getAuth: async () => ({ api: { signUpEmail } }) }))
vi.mock('@/lib/db', () => ({
  pool: { query },
  // requireExistingRole: the requested role exists.
  db: { select: () => ({ from: () => ({ where: () => ({ limit: async () => [{ code: 'manager' }] }) }) }) },
}))
vi.mock('@/lib/session', () => ({
  getAdminUser: async () => ({ id: 'o', name: 'Owner', email: 'o@example.com', permissions: ['*'], locale: 'uk' }),
  staffTwoFactorSatisfied: async () => true,
  mustEnrollTwoFactor: async () => false,
}))
vi.mock('@/lib/audit-log', () => ({ auditBy: vi.fn(), auditLog: vi.fn(), fillAuditTemplate: (t: string) => t }))
vi.mock('@/lib/server-errors', () => ({ reportError: vi.fn() }))
vi.mock('@/lib/i18n/server', () => ({ getLocale: async () => 'uk' }))

import { createUser } from '@/app/actions/users'

describe('createUser normalizes the email', () => {
  // Fake "user" table that, like Better Auth, stores emails lowercased.
  let table: { email: string; role: string }[]

  beforeEach(() => {
    table = []
    signUpEmail.mockReset().mockImplementation(async ({ body }: { body: { email: string } }) => {
      table.push({ email: body.email.toLowerCase(), role: 'customer' })
    })
    query.mockReset().mockImplementation(async (sql: string, params: string[]) => {
      if (sql.startsWith('SELECT id')) return { rows: table.filter((u) => u.email === params[0].toLowerCase()) }
      if (sql.startsWith('UPDATE')) {
        const hit = table.filter((u) => u.email === params[1])
        hit.forEach((u) => (u.role = params[0]))
        return { rows: [], rowCount: hit.length }
      }
      throw new Error(`unexpected query: ${sql}`)
    })
  })

  it.each(['New.Staff@Example.com', '  new.staff@example.com '])('assigns the role for %j', async (email) => {
    const res = await createUser({ name: 'Staff', email, password: 'long-password', role: 'manager' })
    expect(res).toEqual({ success: true })
    expect(table).toEqual([{ email: 'new.staff@example.com', role: 'manager' }])
  })
})
