'use server'

import { revalidatePath } from 'next/cache'
import { assertWritePermission } from '@/lib/session'
import { getStoreSettingsInternal } from '@/lib/store-settings'
import type { CheckboxSettings } from '@/lib/store-settings-normalize'
import {
  closeShift,
  fiscalizeOrder,
  getShiftState,
  isCheckboxConfigured,
  openShift,
  testCheckboxConnection,
  type FiscalizeResult,
} from '@/lib/checkbox'

/** Form values with blank secrets filled from the saved settings. */
async function candidate(form: CheckboxSettings): Promise<CheckboxSettings> {
  const saved = (await getStoreSettingsInternal()).checkbox
  return {
    ...form,
    licenseKey: form.licenseKey.trim() ? form.licenseKey : saved.licenseKey,
    pinCode: form.pinCode.trim() ? form.pinCode : saved.pinCode,
  }
}

export async function testCheckbox(
  form: CheckboxSettings,
): Promise<{ ok: boolean; error?: string; shiftStatus?: string | null }> {
  await assertWritePermission('settings')
  return testCheckboxConnection(await candidate(form))
}

export async function checkboxShift(
  action: 'status' | 'open' | 'close',
): Promise<{ ok: boolean; shiftStatus?: string | null; error?: string }> {
  await assertWritePermission('settings')
  const s = (await getStoreSettingsInternal()).checkbox
  if (!isCheckboxConfigured(s)) {
    return { ok: false, error: 'Спочатку збережіть ключ ліцензії та PIN касира' }
  }
  try {
    const state =
      action === 'open' ? await openShift(s) : action === 'close' ? await closeShift(s) : await getShiftState(s)
    return { ok: true, shiftStatus: state.status }
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : 'Помилка Checkbox' }
  }
}

/** Manual fiscalization from the order card (COD, or retry after an error). */
export async function fiscalizeOrderAction(orderId: number): Promise<FiscalizeResult> {
  await assertWritePermission('orders')
  const result = await fiscalizeOrder(orderId)
  revalidatePath(`/admin/orders/${orderId}`)
  return result
}
