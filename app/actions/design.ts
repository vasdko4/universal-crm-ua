'use server'

import { asc, eq, inArray } from 'drizzle-orm'
import { refresh, revalidatePath, updateTag } from 'next/cache'
import { db } from '@/lib/db'
import { pages, products } from '@/lib/db/schema'
import { auditLog } from '@/lib/audit-log'
import { EMPTY_DESIGN, normalizeDesign, type DesignConfig } from '@/lib/design/config'
import { readBlockStats, type BlockStats } from '@/lib/design/clicks'
import { deleteFont, listFonts, type OwnFont } from '@/lib/design/fonts'
import { letterLook } from '@/lib/design/letter-look'
import { planProblem } from '@/lib/design/plan-days'
import { addPlan, deletePlan, listPlans, PLAN_NAME_MAX, readPlan, type DesignPlan } from '@/lib/design/plans'
import {
  deleteDraft, deleteOwnTemplate, DESIGN_TAG, designStamp, isDesignOff, listOwnTemplates, listVersions, publishDesign, readDraftDesign, readOwnTemplate,
  readVersion, saveOwnTemplate, switchDesign, TEMPLATE_NAME_MAX, writeDraft, type DesignConflict, type DesignVersion, type OwnTemplate, type Written,
} from '@/lib/design/store'
import { letterShop, renderLetter } from '@/lib/reminders/letter'
import { getAdminDictionary } from '@/lib/i18n/admin/dictionaries'
import { assertPermission, assertWritePermission, getAdminUserWithWritePermission, type AdminUser } from '@/lib/session'
import { getCatalogProducts, getShopCategories } from '@/lib/shop/queries'
import { getTemplate, type TemplateId } from '@/lib/shop/templates'
import { getStoreSettingsInternal, STORE_SETTINGS_TAG, type HomeHeroSettings } from '@/lib/store-settings'

export type ProductChoice = { id: number; name: string; image: string | null }
export type DesignAdminData = {
  config: DesignConfig
  draft: boolean
  /** Template of the settings: used until the draft names another one. */
  template: TemplateId
  versions: DesignVersion[]
  /** State of the draft and the live version this data shows; sent back with every save. */
  stamp: string
  plans: DesignPlan[]
  fonts: OwnFont[]
  /** Views and presses of blocks for the last month. */
  stats: BlockStats
  /** Visitors see the template without the constructor. */
  off: boolean
  ownTemplates: OwnTemplate[]
  /** Published info pages: blocks can be added to each of them. */
  infoPages: { slug: string; title: string; inMenu: boolean }[]
  /** What the first screen says while its fields are empty. */
  homeHero: HomeHeroSettings
  categories: { id: number; name: string; slug: string; child: boolean }[]
  /** Pages to look at in the preview besides the home page. */
  samples: { product: string | null; category: string | null }
}

export async function getDesignAdmin(): Promise<DesignAdminData> {
  const user = await assertPermission('design')
  const locale = user.locale === 'ru' ? 'ru' : 'uk'
  // Before the design itself: a change in between then shows as a conflict, never as a silent loss.
  const stamp = await designStamp()
  const [{ config, draft }, settings, versions, categories, { items }, off, ownTemplates, infoPages, plans, fonts, stats] = await Promise.all([
    readDraftDesign(),
    getStoreSettingsInternal(),
    listVersions(),
    getShopCategories(locale),
    getCatalogProducts({ perPage: 1, page: 1, locale }),
    isDesignOff(),
    listOwnTemplates(),
    db.select({ slug: pages.slug, title: pages.title, titleRu: pages.titleRu, inMenu: pages.showInMenu }).from(pages).where(eq(pages.status, 'published')).orderBy(asc(pages.sortOrder), asc(pages.id)),
    // Until the database is updated the editor works without them.
    listPlans().catch(() => []),
    listFonts().catch(() => []),
    readBlockStats(),
  ])
  const categorySlug = categories.find((c) => c.slug)?.slug
  return {
    config,
    draft,
    template: getTemplate(settings.activeTemplate).id,
    versions,
    off,
    stamp,
    plans,
    fonts,
    stats,
    ownTemplates,
    infoPages: infoPages.map((p) => ({ slug: p.slug, title: (locale === 'ru' && p.titleRu) || p.title, inMenu: p.inMenu === true })),
    homeHero: settings.homeHero,
    categories: categories.map((c) => ({ id: c.id, name: c.name, slug: c.slug, child: Boolean(c.parentId) })),
    samples: {
      product: items[0] ? `/product/${items[0].slug}` : null,
      category: categorySlug ? `/category/${categorySlug}` : null,
    },
  }
}

/** A state the editor saw, or null to write over what another person did. */
const stampOf = (raw: unknown) => (typeof raw === 'string' ? raw.slice(0, 200) : null)

/** Said to the person: in production the text of a thrown error never reaches the browser. */
export type SaveProblem = { problem: 'access' | 'database'; code: string }

/** Called after every change in the editor; visitors see nothing of it. */
export async function saveDesignDraft(input: unknown, stamp: string | null): Promise<(Written & { problem?: undefined }) | SaveProblem> {
  const user = await getAdminUserWithWritePermission('design')
  if (!user) return { problem: 'access', code: '' }
  try {
    return await writeDraft(normalizeDesign(input), user.name || user.email, stampOf(stamp))
  } catch (e) {
    const { code = '', message } = e as Error & { code?: string }
    console.error('[design] draft not saved:', code, message)
    return { problem: 'database', code }
  }
}

/** What is stored now, for an editor that fell behind another one. */
export async function reloadDesignDraft(): Promise<{ config: DesignConfig; draft: boolean; stamp: string; versions: DesignVersion[] }> {
  await assertPermission('design')
  const stamp = await designStamp()
  return { ...(await readDraftDesign()), stamp, versions: await listVersions() }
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
  const id = Number.isInteger(input?.id) ? input.id : null
  const saved = name ? await saveOwnTemplate(id, name, await complete(input?.config), user.name || user.email) : null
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

/** The version names its template, so a later return brings back both. */
async function complete(input: unknown): Promise<DesignConfig & { template: TemplateId }> {
  const settings = await getStoreSettingsInternal()
  const config = normalizeDesign(input)
  return { ...config, template: config.template ?? getTemplate(settings.activeTemplate).id, off: false }
}

export async function publishDesignDraft(
  input: unknown, stamp: string | null,
): Promise<{ stamp: string; versions: DesignVersion[]; conflict?: undefined } | { conflict: DesignConflict }> {
  const user = await assertWritePermission('design')
  const config = await complete(input)
  const res = await publishDesign(config, user.name || user.email, { stamp: stampOf(stamp) })
  if (res.conflict) return { conflict: res.conflict }
  refreshShop()
  log(user, `${getAdminDictionary(user.locale).design.published}: ${config.template}`)
  return { stamp: res.stamp, versions: await listVersions() }
}

/** A design for some days; without the last day it stays. */
export async function addDesignPlan(input: { name: string; from: string; to: string; config: unknown }): Promise<{ error?: 'dates' | 'past' | 'full'; plans: DesignPlan[] }> {
  const user = await assertWritePermission('design')
  const from = String(input?.from ?? '')
  const to = String(input?.to ?? '')
  const name = String(input?.name ?? '').trim().slice(0, PLAN_NAME_MAX) || from
  const error = planProblem(from, to, new Date())
  if (error) return { error, plans: await listPlans() }
  const id = await addPlan({ name, from, to, config: await complete(input?.config), author: user.name || user.email })
  if (!id) return { error: 'full', plans: await listPlans() }
  refreshShop()
  log(user, `${getAdminDictionary(user.locale).design.planned}: ${name}, ${from} – ${to || '…'}`)
  return { plans: await listPlans() }
}

export async function removeDesignPlan(id: number): Promise<DesignPlan[]> {
  const user = await assertWritePermission('design')
  if (Number.isInteger(id)) {
    await deletePlan(id)
    refreshShop()
    log(user, `${getAdminDictionary(user.locale).design.planRemoved}: ${id}`)
  }
  return listPlans()
}

export async function getDesignPlan(id: number): Promise<DesignConfig | null> {
  await assertPermission('design')
  return Number.isInteger(id) ? readPlan(id) : null
}

export async function deleteDesignFont(id: number): Promise<OwnFont[]> {
  await assertWritePermission('design')
  if (Number.isInteger(id)) await deleteFont(id)
  return listFonts()
}

/** A letter with the colours of this draft, to look at before publishing. */
export async function previewDesignLetter(input: unknown): Promise<string> {
  const user = await assertPermission('design')
  const [config, shop, { items }] = await Promise.all([complete(input), letterShop(), getCatalogProducts({ perPage: 2, page: 1, locale: 'uk' })])
  const ru = user.locale === 'ru'
  return renderLetter(
    {
      locale: ru ? 'ru' : 'uk',
      subject: ru ? 'Пример письма' : 'Приклад листа',
      title: ru ? 'Спасибо за заказ!' : 'Дякуємо за замовлення!',
      intro: ru ? 'Так выглядят письма покупателям.' : 'Так виглядають листи покупцям.',
      rows: items.map((p) => ({ name: p.name, image: p.image, amount: `${p.price} ₴` })),
      button: { label: ru ? 'Мои заказы' : 'Мої замовлення', path: '/account/orders' },
    },
    { ...shop, look: letterLook(config, config.template) },
    null,
  ).html
}

/** Back to what is on the site now. */
export async function discardDesignDraft(): Promise<{ config: DesignConfig; stamp: string }> {
  await assertWritePermission('design')
  await deleteDraft()
  const stamp = await designStamp()
  return { config: (await readDraftDesign()).config, stamp }
}

/** An earlier version opens as a draft: it is looked at first, then published. */
export async function openDesignVersion(id: number): Promise<{ config: DesignConfig; stamp: string }> {
  const user = await assertWritePermission('design')
  const config = (Number.isInteger(id) ? await readVersion(id) : null) ?? EMPTY_DESIGN
  const { stamp } = await writeDraft(config, user.name || user.email)
  return { config, stamp: stamp ?? '' }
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

/** New data for the page in the preview frame. A call like this is a POST, which no CDN keeps. */
export async function refreshDesignPreview(): Promise<void> {
  await assertPermission('design')
  refresh()
}
