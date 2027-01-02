// Pure helpers for store_settings rows. No DB / next/cache imports - unit tests
// can exercise malformed live payloads without opening a Postgres pool.
//
// Live magazine-test-ten has a store_settings row that predates some columns
// (locale_prompt_mode, min_order, ...) and JSON that is not always the current
// shape. Drizzle `select()` asks for every schema column and 500s when one is
// missing; shallow spreads of a string/array JSON blob then crash the admin
// settings page on first paint. Normalize everything to DEFAULTS instead.

export type SocialLink = { url: string; enabled: boolean }
export type DayHours = { open: string; close: string; closed: boolean }
export type WeekDay = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun'

export type WidgetChannelKey = 'phone' | 'email' | 'viber' | 'telegram' | 'whatsapp'
export type WidgetChannel = { value: string; enabled: boolean }
export type ContactWidget = {
  enabled: boolean
  channels: Record<WidgetChannelKey, WidgetChannel>
}

export type ContactData = {
  phones: string[]
  address: string
  workingHours: Record<WeekDay, DayHours>
  widget: ContactWidget
}

export type SeoSettings = {
  siteUrl: string
  metaTitle: string
  metaDescription: string
  keywords: string
  googleVerification: string
  indexingEnabled: boolean
  ogImageUrl: string | null
}

export type NotificationSettings = {
  customerEmailEnabled: boolean
  adminEmailEnabled: boolean
  adminEmail: string
  telegramEnabled: boolean
  telegramBotToken: string
  telegramChatId: string
  /** Letters and alerts the cron job `reminders` sends on its own (lib/reminders). */
  stockAlertEnabled: boolean
  reviewRequestEnabled: boolean
  reviewRequestDays: number
  cartReminderEnabled: boolean
  cartReminderHours: number
  lowStockEnabled: boolean
  lowStockThreshold: number
}

export type GoogleAuthSettings = {
  enabled: boolean
  clientId: string
  clientSecret: string
}

export type HomeHeroLocaleContent = {
  badge: string
  title: string
  text: string
  buttonText: string
}

export type HomeHeroSlideLocale = {
  badge: string
  title: string
  text: string
  cta: string
}

export type HomeHeroSlide = {
  image: string
  href: string
  uk: HomeHeroSlideLocale
  ru: HomeHeroSlideLocale
}

export type HomeHeroSettings = {
  imageUrl: string
  uk: HomeHeroLocaleContent
  ru: HomeHeroLocaleContent
  slides: HomeHeroSlide[]
}

export type HomeBenefitItem = {
  title: string
  text: string
  iconUrl: string
}

export type HomeBenefitsSettings = {
  uk: HomeBenefitItem[]
  ru: HomeBenefitItem[]
}

export type MinOrderSettings = {
  enabled: boolean
  amount: number
}

/**
 * Manual ad spend per campaign for the ROAS report (Admin → Campaigns & ROAS).
 * Stored as one JSON setting in store_settings.ads_spend. Spend is kept as a
 * number rounded to 2 decimals (UAH).
 */
export type AdsSpendEntry = {
  source: string
  medium: string
  campaign: string
  spend: number
  /** Days (YYYY-MM-DD, inclusive) the money was spent on; missing on old entries. */
  from?: string
  to?: string
}

export type AdsSpendSettings = {
  entries: AdsSpendEntry[]
}

/**
 * Prom.ua marketplace integration (Prom → engine sync).
 * The seller creates a personal API token in the Prom seller cabinet
 * (Налаштування → Керування API-ключами); the token is encrypted at rest
 * like other integration secrets (lib/secrets.ts).
 * Sync matches engine products to Prom products by `products.prom_id`.
 */
export type PromSettings = {
  enabled: boolean
  apiToken: string
  syncPrices: boolean
  syncStock: boolean
  syncCharacteristics: boolean
  /** Auto-sync interval in minutes (in-process scheduler, no cron needed). */
  syncIntervalMinutes: number
  lastSyncAt: string | null
  lastSyncSummary: string | null
}

/**
 * Product-photo storage. Default 'local' keeps uploads on the server disk
 * (public/uploads) — or Vercel Blob when BLOB_READ_WRITE_TOKEN is set.
 * 's3' stores them in any S3-compatible bucket (Cloudflare R2, Backblaze
 * B2, AWS S3, …) configured in Налаштування → Сховище фото; the secret key
 * is encrypted at rest like other integration secrets (lib/secrets.ts).
 * publicUrl is the base the storefront loads images from (R2 public bucket
 * URL or a custom domain such as https://img.example.com).
 */
export type StorageSettings = {
  driver: 'local' | 's3'
  endpoint: string
  region: string
  bucket: string
  accessKeyId: string
  secretAccessKey: string
  publicUrl: string
}

/**
 * Checkbox ПРРО (програмний РРО) fiscalization. When enabled, a fiscal
 * receipt is issued automatically after a confirmed online payment, and
 * manually from the order card (e.g. for COD). License key and cashier PIN
 * come from the Checkbox cabinet; both are encrypted at rest.
 */
export type CheckboxSettings = {
  enabled: boolean
  /** Test environment api.checkbox.in.ua instead of production api.checkbox.ua. */
  testMode: boolean
  licenseKey: string
  pinCode: string
  /** Open a shift automatically when a receipt is issued without one. */
  autoOpenShift: boolean
  /** Payment label printed on the receipt for online acquiring. */
  paymentLabel: string
}

/** Live chat (lib/chat). An empty text means the standard one in the visitor's language. */
export type ChatSettings = {
  enabled: boolean
  /** Outside the hours from Settings → Contacts the window says that nobody is there. */
  byWorkingHours: boolean
  contactRequired: boolean
  greetingUk: string
  greetingRu: string
  offlineUk: string
  offlineRu: string
}

export type StoreSettingsData = {
  /** Set by stripSecrets only: which hidden secrets are stored, so a form can tell "saved" from "empty". */
  secretsSaved?: { googleAuth: boolean; prom: boolean }
  storeName: string
  storeDescription: string | null
  logoUrl: string | null
  faviconUrl: string | null
  openCartAfterAdd: boolean
  storefrontCacheEnabled: boolean
  sessionBindingEnabled: boolean
  defaultLocale: string
  localePromptMode: 'modal' | 'browser'
  activeTemplate: string
  adminTheme: string
  seo: SeoSettings
  social: {
    instagram: SocialLink
    telegram: SocialLink
    viber: SocialLink
    tiktok: SocialLink
  }
  googleAds: {
    conversionId: string
    conversionLabel: string
    enabled: boolean
    gaEnabled: boolean
    gaMeasurementId: string
    enhancedConversionsEnabled: boolean
    /** Merchant Center account for the Google Customer Reviews survey; empty = off. */
    reviewsMerchantId: string
  }
  merchantFeed: {
    googleProductCategory: string
    shippingPrice: string
    shippingCountry: string
  }
  emailSettings: {
    provider: string
    fromEmail: string
    fromName: string
    smtpHost: string
    smtpPort: string
    smtpUser: string
    smtpPassword: string
    dkimSelector: string
    dkimPrivateKey: string
    enabled: boolean
  }
  contact: ContactData
  notifications: NotificationSettings
  googleAuth: GoogleAuthSettings
  homeHero: HomeHeroSettings
  homeBenefits: HomeBenefitsSettings
  minOrder: MinOrderSettings
  adsSpend: AdsSpendSettings
  prom: PromSettings
  storage: StorageSettings
  checkbox: CheckboxSettings
  chat: ChatSettings
}

/**
 * The unauthenticated public projection of store settings — the only shape
 * that may reach an anonymous visitor (public pages, GET /api/v1/store, the
 * one-click-buy client component). See projectPublicStoreSettings(): every
 * field here is explicitly allowlisted; anything not listed is never sent.
 * Email exposes only the sender address + whether notifications are on —
 * never SMTP host/user/password or DKIM material.
 */
export type PublicStoreSettings = {
  storeName: string
  storeDescription: string | null
  logoUrl: string | null
  faviconUrl: string | null
  activeTemplate: string
  adminTheme: string
  seo: SeoSettings
  social: {
    instagram: SocialLink
    telegram: SocialLink
    viber: SocialLink
    tiktok: SocialLink
  }
  googleAds: StoreSettingsData['googleAds']
  emailSettings: {
    enabled: boolean
    fromEmail: string
  }
  contact: ContactData
  homeHero: HomeHeroSettings
  homeBenefits: HomeBenefitsSettings
  minOrder: MinOrderSettings
}

export const DEFAULTS: StoreSettingsData = {
  storeName: 'Мій магазин',
  storeDescription: '',
  logoUrl: null,
  faviconUrl: null,
  openCartAfterAdd: true,
  storefrontCacheEnabled: false,
  sessionBindingEnabled: true,
  defaultLocale: 'uk',
  localePromptMode: 'browser',
  activeTemplate: 'classic',
  adminTheme: 'teal',
  seo: {
    siteUrl: '',
    metaTitle: '',
    metaDescription: '',
    keywords: '',
    googleVerification: '',
    indexingEnabled: true,
    ogImageUrl: null,
  },
  social: {
    instagram: { url: '', enabled: false },
    telegram: { url: '', enabled: false },
    viber: { url: '', enabled: false },
    tiktok: { url: '', enabled: false },
  },
  googleAds: {
    conversionId: '',
    conversionLabel: '',
    enabled: false,
    gaEnabled: false,
    gaMeasurementId: '',
    enhancedConversionsEnabled: false,
    reviewsMerchantId: '',
  },
  merchantFeed: { googleProductCategory: '', shippingPrice: '', shippingCountry: 'UA' },
  emailSettings: {
    provider: 'gmail',
    fromEmail: '',
    fromName: '',
    smtpHost: 'smtp.gmail.com',
    smtpPort: '587',
    smtpUser: '',
    smtpPassword: '',
    dkimSelector: '',
    dkimPrivateKey: '',
    enabled: false,
  },
  notifications: {
    customerEmailEnabled: true,
    adminEmailEnabled: false,
    adminEmail: '',
    telegramEnabled: false,
    telegramBotToken: '',
    telegramChatId: '',
    stockAlertEnabled: true,
    reviewRequestEnabled: true,
    reviewRequestDays: 5,
    cartReminderEnabled: true,
    cartReminderHours: 3,
    lowStockEnabled: true,
    lowStockThreshold: 3,
  },
  googleAuth: {
    enabled: false,
    clientId: '',
    clientSecret: '',
  },
  homeHero: {
    imageUrl: '',
    uk: { badge: '', title: '', text: '', buttonText: '' },
    ru: { badge: '', title: '', text: '', buttonText: '' },
    slides: [],
  },
  // No text about delivery and payment: the shop names the methods that are switched on (lib/shop/promises.ts).
  homeBenefits: {
    uk: [
      { title: 'Швидка доставка', text: '', iconUrl: '' },
      { title: 'Гарантія якості', text: 'Обмін і повернення протягом 14 днів', iconUrl: '' },
      { title: 'Зручна оплата', text: '', iconUrl: '' },
      { title: 'Підтримка', text: "Допоможемо з вибором і замовленням", iconUrl: '' },
    ],
    ru: [
      { title: 'Быстрая доставка', text: '', iconUrl: '' },
      { title: 'Гарантия качества', text: 'Обмен и возврат в течение 14 дней', iconUrl: '' },
      { title: 'Удобная оплата', text: '', iconUrl: '' },
      { title: 'Поддержка', text: 'Поможем с выбором и заказом', iconUrl: '' },
    ],
  },
  minOrder: { enabled: false, amount: 0 },
  adsSpend: { entries: [] },
  prom: {
    enabled: false,
    apiToken: '',
    syncPrices: true,
    syncStock: true,
    syncCharacteristics: true,
    syncIntervalMinutes: 60,
    lastSyncAt: null,
    lastSyncSummary: null,
  },
  chat: { enabled: false, byWorkingHours: true, contactRequired: false, greetingUk: '', greetingRu: '', offlineUk: '', offlineRu: '' },
  checkbox: {
    enabled: false,
    testMode: false,
    licenseKey: '',
    pinCode: '',
    autoOpenShift: true,
    paymentLabel: 'Інтернет еквайринг',
  },
  storage: {
    driver: 'local',
    endpoint: '',
    region: 'auto',
    bucket: '',
    accessKeyId: '',
    secretAccessKey: '',
    publicUrl: '',
  },
  contact: {
    phones: [''],
    address: '',
    workingHours: {
      mon: { open: '09:00', close: '18:00', closed: false },
      tue: { open: '09:00', close: '18:00', closed: false },
      wed: { open: '09:00', close: '18:00', closed: false },
      thu: { open: '09:00', close: '18:00', closed: false },
      fri: { open: '09:00', close: '18:00', closed: false },
      sat: { open: '10:00', close: '16:00', closed: false },
      sun: { open: '10:00', close: '16:00', closed: true },
    },
    widget: {
      enabled: false,
      channels: {
        phone: { value: '', enabled: false },
        email: { value: '', enabled: false },
        viber: { value: '', enabled: false },
        telegram: { value: '', enabled: false },
        whatsapp: { value: '', enabled: false },
      },
    },
  },
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return value as Record<string, unknown>
  }
  return null
}

function asString(value: unknown, fallback: string): string {
  return typeof value === 'string' ? value : fallback
}

function asStringOrNull(value: unknown, fallback: string | null): string | null {
  if (value === null) return null
  if (typeof value === 'string') return value
  return fallback
}

function asBool(value: unknown, fallback: boolean): boolean {
  if (typeof value === 'boolean') return value
  return fallback
}

function col(row: Record<string, unknown>, camel: string, snake: string): unknown {
  if (Object.prototype.hasOwnProperty.call(row, camel)) return row[camel]
  if (Object.prototype.hasOwnProperty.call(row, snake)) return row[snake]
  return undefined
}

function mergeObject<T extends Record<string, unknown>>(defaults: T, stored: unknown): T {
  const src = asRecord(stored)
  if (!src) return { ...defaults }
  const out = { ...defaults }
  for (const key of Object.keys(defaults) as (keyof T)[]) {
    if (src[key as string] !== undefined) {
      const current = out[key]
      if (current && typeof current === 'object' && !Array.isArray(current)) {
        ;(out as Record<string, unknown>)[key as string] = mergeObject(
          current as Record<string, unknown>,
          src[key as string],
        )
      } else {
        ;(out as Record<string, unknown>)[key as string] = src[key as string]
      }
    }
  }
  return out
}

function emptySlide(): HomeHeroSlide {
  return {
    image: '',
    href: '',
    uk: { badge: '', title: '', text: '', cta: '' },
    ru: { badge: '', title: '', text: '', cta: '' },
  }
}

export function mergeHomeHero(stored: unknown): HomeHeroSettings {
  const src = asRecord(stored)
  if (!src) return DEFAULTS.homeHero
  const rawSlides = src.slides
  const slides = Array.isArray(rawSlides)
    ? rawSlides.slice(0, 4).map((s) => {
        const slide = asRecord(s)
        if (!slide) return emptySlide()
        return {
          ...emptySlide(),
          image: asString(slide.image, ''),
          href: asString(slide.href, ''),
          uk: { ...emptySlide().uk, ...asRecord(slide.uk) },
          ru: { ...emptySlide().ru, ...asRecord(slide.ru) },
        }
      })
    : []
  return {
    imageUrl: asString(src.imageUrl, ''),
    uk: { ...DEFAULTS.homeHero.uk, ...asRecord(src.uk) },
    ru: { ...DEFAULTS.homeHero.ru, ...asRecord(src.ru) },
    slides,
  }
}

/** Texts older versions put into the settings themselves. They are not the words of the owner and may promise what the shop does not do. */
const STOCK_BENEFIT_TEXTS = new Set([
  'Нова Пошта по всій Україні', 'Нова Пошта та Укрпошта по всій Україні', 'Накладений платіж або за реквізитами', 'Накладений платіж або онлайн',
  'Нова Пошта по всей Украине', 'Нова Пошта и Укрпошта по всей Украине', 'Наложенный платёж или по реквизитам', 'Наложенный платёж или онлайн',
  'Офіційна гарантія на всі товари', 'Підтримка 24/7', "Завжди на зв'язку та готові допомогти",
  'Официальная гарантия на все товары', 'Поддержка 24/7', 'Всегда на связи и готовы помочь',
])

export function mergeHomeBenefits(stored: unknown): HomeBenefitsSettings {
  const src = asRecord(stored)
  if (!src) return DEFAULTS.homeBenefits
  const mergeLocale = (defaults: HomeBenefitItem[], items: unknown) => {
    const list = Array.isArray(items) ? items : []
    return defaults.map((d, i) => {
      const item = asRecord(list[i])
      const own = Object.entries(item ?? {}).filter(([, v]) => !(typeof v === 'string' && STOCK_BENEFIT_TEXTS.has(v.trim())))
      return { ...d, ...Object.fromEntries(own) }
    })
  }
  return {
    uk: mergeLocale(DEFAULTS.homeBenefits.uk, src.uk),
    ru: mergeLocale(DEFAULTS.homeBenefits.ru, src.ru),
  }
}

export function mergeContact(stored: unknown): ContactData {
  const src = asRecord(stored)
  if (!src) return DEFAULTS.contact
  const wh = { ...DEFAULTS.contact.workingHours }
  const storedHours = asRecord(src.workingHours)
  if (storedHours) {
    for (const day of Object.keys(wh) as WeekDay[]) {
      const dayHours = asRecord(storedHours[day])
      if (dayHours) wh[day] = { ...wh[day], ...dayHours }
    }
  }
  const channels = { ...DEFAULTS.contact.widget.channels }
  const widget = asRecord(src.widget)
  const storedChannels = asRecord(widget?.channels)
  if (storedChannels) {
    for (const key of Object.keys(channels) as WidgetChannelKey[]) {
      const ch = asRecord(storedChannels[key])
      if (ch) channels[key] = { ...channels[key], ...ch }
    }
  }
  const phones = Array.isArray(src.phones)
    ? src.phones.filter((p): p is string => typeof p === 'string')
    : []
  return {
    phones: phones.length ? phones : DEFAULTS.contact.phones,
    address: asString(src.address, DEFAULTS.contact.address),
    workingHours: wh,
    widget: {
      enabled: asBool(widget?.enabled, DEFAULTS.contact.widget.enabled),
      channels,
    },
  }
}

/**
 * Normalizes the manual ad-spend setting ({ entries: [...] }) written by
 * saveCampaignSpend. Unknown shapes degrade to the empty default — spend
 * must never poison the ROAS report with NaN.
 */
export function normalizeAdsSpend(stored: unknown): AdsSpendSettings {
  const entries: AdsSpendEntry[] = []
  const rec = asRecord(stored)
  const raw = Array.isArray(rec?.entries) ? rec.entries : []
  for (const item of raw) {
    const r = asRecord(item)
    if (!r) continue
    const source = asString(r.source, '').slice(0, 150)
    const medium = asString(r.medium, '').slice(0, 150)
    const campaign = asString(r.campaign, '').slice(0, 150)
    const spendNum = Number(r.spend)
    if (!source || !Number.isFinite(spendNum) || spendNum < 0) continue
    // Last write wins on duplicate keys, like a key-value store would.
    const day = (v: unknown) => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) ? v : null)
    const from = day(r.from)
    const to = day(r.to)
    const period = from && to && from <= to ? { from, to } : {}
    const keyOf = (e: AdsSpendEntry) => [e.source, e.medium, e.campaign, e.from ?? '', e.to ?? ''].join('\u0000')
    const entry: AdsSpendEntry = { source, medium, campaign, spend: Math.round(spendNum * 100) / 100, ...period }
    const idx = entries.findIndex((e) => keyOf(e) === keyOf(entry))
    if (idx >= 0) entries[idx] = entry
    else entries.push(entry)
  }
  return { entries }
}

function mergeSocial(stored: unknown): StoreSettingsData['social'] {
  const src = asRecord(stored)
  const out = {
    instagram: { ...DEFAULTS.social.instagram },
    telegram: { ...DEFAULTS.social.telegram },
    viber: { ...DEFAULTS.social.viber },
    tiktok: { ...DEFAULTS.social.tiktok },
  }
  if (!src) return out
  for (const key of ['instagram', 'telegram', 'viber', 'tiktok'] as const) {
    const item = asRecord(src[key])
    if (item) out[key] = { ...out[key], url: asString(item.url, out[key].url), enabled: asBool(item.enabled, out[key].enabled) }
  }
  return out
}

export function stripSecrets(s: StoreSettingsData): StoreSettingsData {
  return {
    ...s,
    secretsSaved: {
      googleAuth: Boolean(s.googleAuth.clientSecret.trim()),
      prom: Boolean(s.prom.apiToken.trim()),
    },
    emailSettings: { ...s.emailSettings, smtpPassword: '', dkimPrivateKey: '' },
    notifications: { ...s.notifications, telegramBotToken: '', telegramChatId: '' },
    googleAuth: { ...s.googleAuth, clientSecret: '' },
    prom: { ...s.prom, apiToken: '' },
    storage: { ...s.storage, secretAccessKey: '' },
    checkbox: { ...s.checkbox, licenseKey: '', pinCode: '' },
  }
}

/**
 * Public allowlist projection of store settings — the ONLY shape that may
 * leave the server unauthenticated (public pages, GET /api/v1/store, the
 * one-click-buy client component via the getPublicStoreSettings action).
 *
 * SECURITY: built field-by-field from the allowlist below — the input is
 * never spread, so a field added to StoreSettingsData later (a new secret,
 * an admin-only flag, an integration token) cannot leak by accident; it is
 * absent until someone deliberately adds it here. In particular this omits
 * the whole notifications / googleAuth / prom / merchantFeed / adsSpend
 * sections, the SMTP/DKIM fields of emailSettings, and the internal flags
 * (sessionBindingEnabled, storefrontCacheEnabled, openCartAfterAdd,
 * defaultLocale, localePromptMode). Nested objects/arrays are copied, never
 * aliased, so mutating the returned shape cannot touch the internal row.
 */
export function projectPublicStoreSettings(s: StoreSettingsData): PublicStoreSettings {
  const day = (d: WeekDay): DayHours => ({
    open: s.contact.workingHours[d].open,
    close: s.contact.workingHours[d].close,
    closed: s.contact.workingHours[d].closed,
  })
  const channel = (k: WidgetChannelKey): WidgetChannel => ({
    value: s.contact.widget.channels[k].value,
    enabled: s.contact.widget.channels[k].enabled,
  })
  const link = (k: 'instagram' | 'telegram' | 'viber' | 'tiktok'): SocialLink => ({
    url: s.social[k].url,
    enabled: s.social[k].enabled,
  })
  const heroLocale = (loc: HomeHeroLocaleContent): HomeHeroLocaleContent => ({
    badge: loc.badge,
    title: loc.title,
    text: loc.text,
    buttonText: loc.buttonText,
  })
  const slideLocale = (loc: HomeHeroSlideLocale): HomeHeroSlideLocale => ({
    badge: loc.badge,
    title: loc.title,
    text: loc.text,
    cta: loc.cta,
  })
  return {
    storeName: s.storeName,
    storeDescription: s.storeDescription,
    logoUrl: s.logoUrl,
    faviconUrl: s.faviconUrl,
    activeTemplate: s.activeTemplate,
    adminTheme: s.adminTheme,
    seo: {
      siteUrl: s.seo.siteUrl,
      metaTitle: s.seo.metaTitle,
      metaDescription: s.seo.metaDescription,
      keywords: s.seo.keywords,
      googleVerification: s.seo.googleVerification,
      indexingEnabled: s.seo.indexingEnabled,
      ogImageUrl: s.seo.ogImageUrl,
    },
    social: {
      instagram: link('instagram'),
      telegram: link('telegram'),
      viber: link('viber'),
      tiktok: link('tiktok'),
    },
    googleAds: {
      conversionId: s.googleAds.conversionId,
      conversionLabel: s.googleAds.conversionLabel,
      enabled: s.googleAds.enabled,
      gaEnabled: s.googleAds.gaEnabled,
      gaMeasurementId: s.googleAds.gaMeasurementId,
      enhancedConversionsEnabled: s.googleAds.enhancedConversionsEnabled,
      reviewsMerchantId: s.googleAds.reviewsMerchantId,
    },
    emailSettings: {
      enabled: s.emailSettings.enabled,
      fromEmail: s.emailSettings.fromEmail,
    },
    contact: {
      phones: [...s.contact.phones],
      address: s.contact.address,
      workingHours: {
        mon: day('mon'),
        tue: day('tue'),
        wed: day('wed'),
        thu: day('thu'),
        fri: day('fri'),
        sat: day('sat'),
        sun: day('sun'),
      },
      widget: {
        enabled: s.contact.widget.enabled,
        channels: {
          phone: channel('phone'),
          email: channel('email'),
          viber: channel('viber'),
          telegram: channel('telegram'),
          whatsapp: channel('whatsapp'),
        },
      },
    },
    homeHero: {
      imageUrl: s.homeHero.imageUrl,
      uk: heroLocale(s.homeHero.uk),
      ru: heroLocale(s.homeHero.ru),
      slides: s.homeHero.slides.map((slide) => ({
        image: slide.image,
        href: slide.href,
        uk: slideLocale(slide.uk),
        ru: slideLocale(slide.ru),
      })),
    },
    homeBenefits: {
      uk: s.homeBenefits.uk.map((b) => ({ title: b.title, text: b.text, iconUrl: b.iconUrl })),
      ru: s.homeBenefits.ru.map((b) => ({ title: b.title, text: b.text, iconUrl: b.iconUrl })),
    },
    minOrder: { enabled: s.minOrder.enabled, amount: s.minOrder.amount },
  }
}

/** A number field left empty in the form must not turn into "remind at once". */
export function clampReminders(n: NotificationSettings): NotificationSettings {
  const int = (value: unknown, min: number, max: number, fallback: number) => {
    const v = Math.round(Number(value))
    return value !== '' && value != null && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback
  }
  const d = DEFAULTS.notifications
  return {
    ...n,
    reviewRequestDays: int(n.reviewRequestDays, 1, 60, d.reviewRequestDays),
    cartReminderHours: int(n.cartReminderHours, 1, 48, d.cartReminderHours),
    lowStockThreshold: int(n.lowStockThreshold, 0, 1000, d.lowStockThreshold),
  }
}

/** Map a live DB row (snake_case from `SELECT *` or camelCase from drizzle) onto DEFAULTS. */
export function normalizeStoreSettingsRow(row: unknown): StoreSettingsData {
  const src = asRecord(row)
  if (!src) return DEFAULTS
  return {
    storeName: asString(col(src, 'storeName', 'store_name'), DEFAULTS.storeName),
    storeDescription: asStringOrNull(col(src, 'storeDescription', 'store_description'), DEFAULTS.storeDescription),
    logoUrl: asStringOrNull(col(src, 'logoUrl', 'logo_url'), DEFAULTS.logoUrl),
    faviconUrl: asStringOrNull(col(src, 'faviconUrl', 'favicon_url'), DEFAULTS.faviconUrl),
    openCartAfterAdd: asBool(col(src, 'openCartAfterAdd', 'open_cart_after_add'), DEFAULTS.openCartAfterAdd),
    storefrontCacheEnabled: asBool(
      col(src, 'storefrontCacheEnabled', 'storefront_cache_enabled'),
      DEFAULTS.storefrontCacheEnabled,
    ),
    sessionBindingEnabled: asBool(
      col(src, 'sessionBindingEnabled', 'session_binding_enabled'),
      DEFAULTS.sessionBindingEnabled,
    ),
    defaultLocale: asString(col(src, 'defaultLocale', 'default_locale'), DEFAULTS.defaultLocale) || 'uk',
    localePromptMode: col(src, 'localePromptMode', 'locale_prompt_mode') === 'modal' ? 'modal' : 'browser',
    activeTemplate: asString(col(src, 'activeTemplate', 'active_template'), DEFAULTS.activeTemplate) || 'classic',
    adminTheme: asString(col(src, 'adminTheme', 'admin_theme'), DEFAULTS.adminTheme) || 'teal',
    seo: mergeObject(DEFAULTS.seo, col(src, 'seo', 'seo')),
    social: mergeSocial(col(src, 'social', 'social')),
    googleAds: mergeObject(DEFAULTS.googleAds, col(src, 'googleAds', 'google_ads')),
    merchantFeed: mergeObject(DEFAULTS.merchantFeed, col(src, 'merchantFeed', 'merchant_feed')),
    emailSettings: mergeObject(DEFAULTS.emailSettings, col(src, 'emailSettings', 'email_settings')),
    contact: mergeContact(col(src, 'contact', 'contact')),
    notifications: clampReminders(mergeObject(DEFAULTS.notifications, col(src, 'notifications', 'notifications'))),
    googleAuth: mergeObject(DEFAULTS.googleAuth, col(src, 'googleAuth', 'google_auth')),
    homeHero: mergeHomeHero(col(src, 'homeHero', 'home_hero')),
    homeBenefits: mergeHomeBenefits(col(src, 'homeBenefits', 'home_benefits')),
    minOrder: (() => {
      const merged = mergeObject(DEFAULTS.minOrder, col(src, 'minOrder', 'min_order'))
      const amount = Number(merged.amount)
      return {
        enabled: asBool(merged.enabled, DEFAULTS.minOrder.enabled),
        amount: Number.isFinite(amount) ? amount : 0,
      }
    })(),
    adsSpend: normalizeAdsSpend(col(src, 'adsSpend', 'ads_spend')),
    prom: (() => {
      const merged = mergeObject(DEFAULTS.prom, col(src, 'prom', 'prom'))
      const interval = Number(merged.syncIntervalMinutes)
      return {
        enabled: asBool(merged.enabled, DEFAULTS.prom.enabled),
        apiToken: asString(merged.apiToken, ''),
        syncPrices: asBool(merged.syncPrices, DEFAULTS.prom.syncPrices),
        syncStock: asBool(merged.syncStock, DEFAULTS.prom.syncStock),
        syncCharacteristics: asBool(merged.syncCharacteristics, DEFAULTS.prom.syncCharacteristics),
        syncIntervalMinutes:
          Number.isFinite(interval) && interval >= 5 ? Math.round(interval) : DEFAULTS.prom.syncIntervalMinutes,
        lastSyncAt: asStringOrNull(merged.lastSyncAt, null),
        lastSyncSummary: asStringOrNull(merged.lastSyncSummary, null),
      }
    })(),
    storage: (() => {
      const merged = mergeObject(DEFAULTS.storage, col(src, 'storage', 'storage'))
      return {
        driver: merged.driver === 's3' ? ('s3' as const) : ('local' as const),
        endpoint: asString(merged.endpoint, ''),
        region: asString(merged.region, 'auto') || 'auto',
        bucket: asString(merged.bucket, ''),
        accessKeyId: asString(merged.accessKeyId, ''),
        secretAccessKey: asString(merged.secretAccessKey, ''),
        publicUrl: asString(merged.publicUrl, ''),
      }
    })(),
    checkbox: (() => {
      const merged = mergeObject(DEFAULTS.checkbox, col(src, 'checkbox', 'checkbox'))
      return {
        enabled: asBool(merged.enabled, DEFAULTS.checkbox.enabled),
        testMode: asBool(merged.testMode, DEFAULTS.checkbox.testMode),
        licenseKey: asString(merged.licenseKey, ''),
        pinCode: asString(merged.pinCode, ''),
        autoOpenShift: asBool(merged.autoOpenShift, DEFAULTS.checkbox.autoOpenShift),
        paymentLabel: asString(merged.paymentLabel, DEFAULTS.checkbox.paymentLabel),
      }
    })(),
    chat: (() => {
      const merged = mergeObject(DEFAULTS.chat, col(src, 'chat', 'chat'))
      const text = (value: unknown) => asString(value, '').slice(0, 500)
      return {
        enabled: asBool(merged.enabled, DEFAULTS.chat.enabled),
        byWorkingHours: asBool(merged.byWorkingHours, DEFAULTS.chat.byWorkingHours),
        contactRequired: asBool(merged.contactRequired, DEFAULTS.chat.contactRequired),
        greetingUk: text(merged.greetingUk),
        greetingRu: text(merged.greetingRu),
        offlineUk: text(merged.offlineUk),
        offlineRu: text(merged.offlineRu),
      }
    })(),
  }
}
