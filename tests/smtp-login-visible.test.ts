import { describe, expect, it, vi } from 'vitest'

vi.mock('server-only', () => ({}))
vi.mock('next/navigation', () => ({ useRouter: () => ({}), useSearchParams: () => new URLSearchParams(), usePathname: () => '/' }))
vi.mock('@/app/actions/settings', () => ({}))
vi.mock('@/lib/db', () => ({ db: {}, pool: {} }))

import { withoutSecrets } from '@/components/settings/settings-manager'
import { CLEAR_SECRET } from '@/components/settings/secret-clear'
import type { StoreSettingsData } from '@/lib/store-settings-normalize'

const form = (smtpUser: string) =>
  ({
    emailSettings: { smtpUser, smtpPassword: 'secret', dkimPrivateKey: 'key' },
    notifications: {},
    googleAuth: {},
    prom: {},
  }) as unknown as StoreSettingsData

describe('the SMTP login after a save', () => {
  it('stays in the field, the password does not', () => {
    const after = withoutSecrets(form('shop@example.com'), 'old@example.com').emailSettings
    expect(after).toMatchObject({ smtpUser: 'shop@example.com', smtpPassword: '', dkimPrivateKey: '' })
  })

  it('an emptied field shows the login the server kept; a cleared one is empty', () => {
    expect(withoutSecrets(form(' '), 'old@example.com').emailSettings.smtpUser).toBe('old@example.com')
    expect(withoutSecrets(form(CLEAR_SECRET), 'old@example.com').emailSettings.smtpUser).toBe('')
  })
})
