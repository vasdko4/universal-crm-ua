'use server'

import { revalidatePath } from 'next/cache'
import { pool } from '@/lib/db'
import { PICTURE_SECTIONS } from '@/lib/permissions'
import { assertPermission, assertWritePermission, getAdminUserWithPermission } from '@/lib/session'
import { auditBy } from '@/lib/audit-log'
import { backfillMedia, isMediaInUse, listMedia, MEDIA_PAGE_SIZE, type MediaItem } from '@/lib/media'
import { deleteImage } from '@/lib/storage'
import { getAdminDictionary } from '@/lib/i18n/admin/dictionaries'

/** The library also opens from the picture field of a category and of a modal window. */
async function assertPicturePermission() {
  for (const section of PICTURE_SECTIONS) {
    if (await getAdminUserWithPermission(section)) return
  }
  await assertPermission('products')
}

export async function getMedia(search = '', offset = 0): Promise<{ items: MediaItem[]; hasMore: boolean }> {
  await assertPicturePermission()
  const items = await listMedia(search, Number.isInteger(offset) && offset > 0 ? offset : 0)
  return { items, hasMore: items.length === MEDIA_PAGE_SIZE }
}

export async function updateMediaAlt(
  id: number,
  altUk: string,
  altRu: string,
): Promise<{ success: boolean }> {
  await assertWritePermission('products')
  await pool.query('UPDATE media_library SET alt_uk = $2, alt_ru = $3 WHERE id = $1', [
    id,
    altUk.slice(0, 500),
    altRu.slice(0, 500),
  ])
  revalidatePath('/admin/media')
  return { success: true }
}

export async function deleteMedia(id: number): Promise<{ success: boolean; error?: string }> {
  const user = await assertWritePermission('products')
  const { rows } = await pool.query('SELECT url FROM media_library WHERE id = $1', [id])
  const url = rows[0]?.url as string | undefined
  if (url && (await isMediaInUse(url))) {
    return { success: false, error: getAdminDictionary(user.locale).media.inUse }
  }
  await pool.query('DELETE FROM media_library WHERE id = $1', [id])
  if (url) {
    await deleteImage(url).catch(() => {})
    // Prom import stores a small copy next to the photo; the library never lists it.
    const thumb = url.replace(/\.webp$/, '-thumb.webp')
    if (thumb !== url && !(await isMediaInUse(thumb))) await deleteImage(thumb).catch(() => {})
  }
  void auditBy(user, { action: 'delete', entity: 'media', entityId: id }, 'recordDeleted', { name: url ?? `#${id}` })
  revalidatePath('/admin/media')
  return { success: true }
}

export async function backfillMediaAction(): Promise<{ success: boolean; added: number }> {
  await assertWritePermission('products')
  const added = await backfillMedia()
  revalidatePath('/admin/media')
  return { success: true, added }
}
