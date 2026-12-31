'use server'

import { revalidatePath } from 'next/cache'
import { assertOwner } from '@/lib/session'
import { auditBy } from '@/lib/audit-log'
import {
  getMigrationStatus,
  applyMigrations,
  type MigrationStatus,
  type MigrationApplyResult,
} from '@/lib/db/migrate-runner'

export type { MigrationStatus, MigrationApplyResult }

export async function getDbMigrationStatus(): Promise<MigrationStatus> {
  await assertOwner()
  return getMigrationStatus()
}

export async function applyDbMigrations(): Promise<MigrationApplyResult> {
  const user = await assertOwner()
  const result = await applyMigrations()
  if (result.ok) void auditBy(user, { action: 'update', entity: 'system' }, 'migrationsApplied')
  if (result.ok) revalidatePath('/admin/updates')
  return result
}
