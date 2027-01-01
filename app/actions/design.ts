'use server'

import { asc, eq, inArray } from 'drizzle-orm'
import { revalidatePath, updateTag } from 'next/cache'
import { db } from '@/lib/db'
import { pages, products } from '@/lib/db/schema'
import { auditLog } from '@/lib/audit-log'
import { EMPTY_DESIGN, normalizeDesign, type DesignConfig } from '@/lib/design/config'
import {
  deleteDraft, deleteOwnTemplate, DESIGN_TAG, isDesignOff, listOwnTemplates, listVersions, publishDesign, readDraftDesign, readOwnTemplate, readVersion,
  saveOwnTemplate, switchDesign, TEMPLATE_NAME_MAX, writeDraft, type DesignVersion, type OwnTemplate,
} from '@/lib/design/store'
import { getAdminDictionary } from '@/lib/i18n/admin/dictionaries'
import { assertPermission, assertWritePermission, type AdminUser } from '@/lib/session'
import { getCatalogProducts, getShopCategories } from '@/lib/shop/queries'
import { getTemplate, type TemplateId } from '@/lib/shop/templates'
import { getStoreSettingsInternal, STORE_SETTINGS_TAG } from '@/lib/store-settings'

export type ProductChoice = { id: number; name: string; image: string | null }
export type DesignAdminData = {
  config: DesignConfig
  draft: boolean
  /** Template of the settings: used until the draft names another one. */
  template: TemplateId
  versions: DesignVersion[]
  /** Visitors see the template without the constructor. */
  off: boolean
  ownTemplates: OwnTemplate[]
  /** Published info pages: blocks can be added to each of them. */
  infoPages: { slug: string; title: string }[]
  categories: { id: number; name: string; child: boolean }[]
  /** Pages to look at in the preview besides the home page. */
  samples: { product: string | null; category: string | null }
}

export async function getDesignAdmin(): Promise<DesignAdminData> {
  const user = await assertPermission('design')
  const locale = user.locale === 'ru' ? 'ru' : 'uk'
  const [{ config, draft }, settings, versions, categories, { items }, off, ownTemplates, infoPages] = await Promise.all([
    readDraftDesign(),
    getStoreSettingsInternal(),
    listVersions(),
    getShopCategories(locale),
    getCatalogProducts({ perPage: 1, page: 1, locale }),
    isDesignOff(),
    listOwnTemplates(),
    db.select({ slug: pages.slug, title: pages.title, titleRu: pages.titleRu }).from(pages).where(eq(pages.status, 'published')).orderBy(asc(pages.sortOrder), asc(pages.id)),
  ])
  const categorySlug = categories.find((c) => c.slug)?.slug
  return {
    config,
    draft,
    template: getTemplate(settings.activeTemplate).id,
    versions,
    off,
    ownTemplates,
    infoPages: infoPages.map((p) => ({ slug: p.slug, title: (locale === 'ru' && p.titleRu) || p.title })),
    categories: categories.map((c) => ({ id: c.id, name: c.name, child: Boolean(c.parentId) })),
    samples: {
      product: items[0] ? `/product/${items[0].slug}` : null,
      category: categorySlug ? `/category/${categorySlug}` : null,
    },
  }
}

/** Called after every change in the editor; visitors see nothing of it. */
export async function saveDesignDraft(input: unknown): Promise<{ success: true }> {
  const user = await assertWritePermission('design')
  await writeDraft(normalizeDesign(input), user.name || user.email)
  return { success: true }
}

function log(user: AdminUser, details: string) {
  void auditLog({ userId: user.id, userName: user.name, userEmail: user.email, action: 'update', entity: 'design', details })
}

/** At once, not "stale while revalidate": the owner opens the shop right after this. */
function refreshShop() {
  updateTag(DESIGN_TAG)
  updateTag(STORE_SETTINGS_TAG)
  revalidatePath('/', 'layout')
}

/** Everything made in the constructor is kept; only visitors stop seeing it. */
export async function setDesignOff(off: boolean): Promise<{ success: true }> {
  const user = await assertWritePermission('design')
  await switchDesign(off === true)
  refreshShop()
  const t = getAdminDictionary(user.locale).design
  log(user, off === true ? t.switchedOff : t.switchedOn)
  return { success: true }
}

export async function saveDesignTemplate(input: { id: number | null; name: string; config: unknown }): Promise<{ ok: boolean; templates: OwnTemplate[] }> {
  const user = await assertWritePermission('design')
  const name = String(input?.name ?? '').trim().slice(0, TEMPLATE_NAME_MAX)
  const settings = await getStoreSettingsInternal()
  const config = normalizeDesign(input?.config)
  const template = config.template ?? getTemplate(settings.activeTemplate).id
  const id = Number.isInteger(input?.id) ? input.id : null
  const saved = name ? await saveOwnTemplate(id, name, { ...config, template, off: false }, user.name || user.email) : null
  if (saved) log(user, `${getAdminDictionary(user.locale).design.ownTemplate}: ${name}`)
  return { ok: saved !== null, templates: await listOwnTemplates() }
}

export async function getDesignTemplate(id: number): Promise<DesignConfig | null> {
  await assertPermission('design')
  return Number.isInteger(id) ? readOwnTemplate(id) : null
}

export async function deleteDesignTemplate(id: number): Promise<OwnTemplate[]> {
  await assertWritePermission('design')
  if (Number.isInteger(id)) await deleteOwnTemplate(id)
  return listOwnTemplates()
}

export async function publishDesignDraft(input: unknown): Promise<{ success: true; versions: DesignVersion[] }> {
  const user = await assertWritePermission('design')
  const settings = await getStoreSettingsInternal()
  const config = normalizeDesign(input)
  const template = config.template ?? getTemplate(settings.activeTemplate).id
  // The version names its template, so a later return brings back both.
  await publishDesign({ ...config, template, off: false }, user.name || user.email)
  refreshShop()
  log(user, `${getAdminDictionary(user.locale).design.published}: ${template}`)
  return { success: true, versions: await listVersions() }
}

/** Back to what is on the site now. */
export async function discardDesignDraft(): Promise<DesignConfig> {
  await assertWritePermission('design')
  await deleteDraft()
  return (await readDraftDesign()).config
}

/** An earlier version opens as a draft: it is looked at first, then published. */
export async function openDesignVersion(id: number): Promise<DesignConfig> {
  const user = await assertWritePermission('design')
  const config = (Number.isInteger(id) ? await readVersion(id) : null) ?? EMPTY_DESIGN
  await writeDraft(config, user.name || user.email)
  return config
}

export async function findDesignProducts(search: string): Promise<ProductChoice[]> {
  const user = await assertPermission('design')
  const { items } = await getCatalogProducts({
    search: String(search ?? '').slice(0, 100), page: 1, perPage: 12, locale: user.locale === 'ru' ? 'ru' : 'uk',
  })
  return items.map((p) => ({ id: p.id, name: p.name, image: p.image }))
}

/** Names of the products already chosen in a block. */
export async function getDesignProducts(ids: number[]): Promise<ProductChoice[]> {
  const user = await assertPermission('design')
  const clean = (Array.isArray(ids) ? ids : []).filter((id) => Number.isInteger(id)).slice(0, 24)
  if (clean.length === 0) return []
  const rows = await db
    .select({ id: products.id, uk: products.nameUk, ru: products.nameRu, image: products.image })
    .from(products)
    .where(inArray(products.id, clean))
  return rows.map((r) => ({ id: r.id, name: (user.locale === 'ru' ? r.ru || r.uk : r.uk || r.ru) || `#${r.id}`, image: r.image }))
}
