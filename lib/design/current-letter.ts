import { letterLook, PLAIN_LETTER, type LetterLook } from '@/lib/design/letter-look'
import { readShownDesign } from '@/lib/design/store'
import { getStoreSettingsInternal } from '@/lib/store-settings'

/** A letter must leave whatever happens to the design. */
export async function currentLetterLook(): Promise<LetterLook> {
  try {
    const [{ config, planned }, settings] = await Promise.all([readShownDesign(), getStoreSettingsInternal()])
    return letterLook({ ...config, template: planned ? config.template : null }, settings.activeTemplate)
  } catch (e) {
    console.error('[design] letter look:', (e as Error).message)
    return PLAIN_LETTER
  }
}
