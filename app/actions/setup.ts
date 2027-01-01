'use server'

import { revalidatePath } from 'next/cache'
import { headers } from 'next/headers'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { getAuth } from '@/lib/auth'
import { pool } from '@/lib/db'
import { getConnectionString } from '@/lib/db/config'
import { meansNotInstalled } from '@/lib/db/not-installed'
import { revalidateTag } from 'next/cache'
import { normalizeOrigin } from '@/lib/seo'
import { TEMPLATES } from '@/lib/shop/templates'
import { getLocale } from '@/lib/i18n/server'
import { getSetupDictionary } from '@/lib/i18n/setup'
import { authorizeSetupToken, revokeSetupToken } from '@/lib/setup-token'
import { tryAdvisoryLock, type AdvisoryLock } from '@/lib/db/advisory-lock'
import { encryptSecret } from '@/lib/secrets'

// Essential operational data every fresh install needs to function: admin/staff
// roles (permissions live here), plus the default delivery and payment methods.
// All inserts are idempotent so re-running is safe.
const SYSTEM_SQL = `
INSERT INTO "roles" ("code","name","description","permissions","is_system") VALUES
  ('admin','Адміністратор','Повний доступ до всіх модулів','["*"]'::jsonb,true),
  ('manager','Менеджер','Керування замовленнями, товарами, клієнтами','["dashboard","orders","products","customers","reviews"]'::jsonb,true),
  ('content','Контент-менеджер','Керування контентом і маркетингом','["dashboard","pages","articles","promotions","reviews"]'::jsonb,false),
  ('customer','Покупець','Клієнт магазину (без доступу в адмінку)','[]'::jsonb,true)
ON CONFLICT ("code") DO NOTHING;

INSERT INTO "delivery_methods" ("code","name","is_active","is_removable","config","sort_order") VALUES
  ('nova_poshta','Нова Пошта',true,false,'{"apiKey":""}'::jsonb,1),
  ('ukrposhta','Укрпошта',false,true,'{}'::jsonb,2),
  ('courier','Кур''єр',false,true,'{}'::jsonb,3),
  ('np_courier','Кур''єр Нової Пошти',false,true,'{}'::jsonb,4)
ON CONFLICT ("code") DO NOTHING;

INSERT INTO "payment_methods" ("code","name","is_active","config","sort_order") VALUES
  ('cod','Накладений платіж',true,'{}'::jsonb,1),
  ('online','Онлайн-оплата (платіжні шлюзи)',true,'{}'::jsonb,2),
  ('requisites','Оплата за реквізитами',true,'{}'::jsonb,3)
ON CONFLICT ("code") DO NOTHING;

INSERT INTO "payment_gateways" ("code","name","is_active","is_test_mode","config","sort_order") VALUES
  ('wayforpay','WayForPay',false,true,'{"merchantAccount":"","merchantSecretKey":"","merchantDomainName":""}'::jsonb,1),
  ('monobank','Monobank Acquiring',false,true,'{"token":""}'::jsonb,2),
  ('liqpay','LiqPay',false,true,'{"publicKey":"","privateKey":""}'::jsonb,3)
ON CONFLICT ("code") DO NOTHING;

-- Bilingual legal pages (Укр/Ру). Linked in the storefront footer via /p/<slug>.
INSERT INTO "pages" ("title","title_ru","slug","content","content_ru","status","sort_order","published_at") VALUES
  ('Угода користувача','Пользовательское соглашение','terms',
   '<p>Ця Угода користувача регулює використання інтернет-магазину. Користуючись сайтом, ви погоджуєтесь з умовами цієї Угоди.</p><h2>1. Загальні положення</h2><p>Адміністрація сайту надає користувачу доступ до перегляду та замовлення товарів.</p><h2>2. Замовлення</h2><p>Оформлюючи замовлення, користувач підтверджує достовірність наданих даних.</p><h2>3. Відповідальність</h2><p>Сторони несуть відповідальність згідно з чинним законодавством України.</p>',
   '<p>Настоящее Пользовательское соглашение регулирует использование интернет-магазина. Используя сайт, вы соглашаетесь с условиями данного Соглашения.</p><h2>1. Общие положения</h2><p>Администрация сайта предоставляет пользователю доступ к просмотру и заказу товаров.</p><h2>2. Заказы</h2><p>Оформляя заказ, пользователь подтверждает достоверность предоставленных данных.</p><h2>3. Ответственность</h2><p>Стороны несут ответственность в соответствии с действующим законодательством Украины.</p>',
   'published',1,now()),
  ('Політика конфіденційності','Политика конфиденциальности','privacy',
   '<p>Ми поважаємо вашу приватність та захищаємо персональні дані відповідно до законодавства України.</p><h2>1. Збір даних</h2><p>Ми збираємо лише ті дані, які необхідні для оформлення та доставки замовлення.</p><h2>2. Використання даних</h2><p>Персональні дані використовуються виключно для обробки замовлень та зв''язку з вами.</p><h2>3. Захист даних</h2><p>Ми вживаємо всіх необхідних заходів для захисту ваших персональних даних.</p>',
   '<p>Мы уважаем вашу конфиденциальность и защищаем персональные данные в соответствии с законодательством Украины.</p><h2>1. Сбор данных</h2><p>Мы собираем только те данные, которые необходимы для оформления и доставки заказа.</p><h2>2. Использование данных</h2><p>Персональные данные используются исключительно для обработки заказов и связи с вами.</p><h2>3. Защита данных</h2><p>Мы принимаем все необходимые меры для защиты ваших персональных данных.</p>',
   'published',2,now()),
  ('Політика повернення','Политика возвратов','returns',
   '<p>Ви можете повернути товар протягом 14 днів з моменту отримання згідно із Законом України «Про захист прав споживачів».</p><h2>1. Умови повернення</h2><p>Товар має бути у непошкодженому вигляді, зі збереженням товарного вигляду та упаковки.</p><h2>2. Як оформити повернення</h2><p>Зв''яжіться з нашою службою підтримки для оформлення заявки на повернення.</p><h2>3. Повернення коштів</h2><p>Кошти повертаються протягом 7 робочих днів після отримання товару.</p>',
   '<p>Вы можете вернуть товар в течение 14 дней с момента получения согласно Закону Украины «О защите прав потребителей».</p><h2>1. Условия возврата</h2><p>Товар должен быть в неповреждённом виде, с сохранением товарного вида и упаковки.</p><h2>2. Как оформить возврат</h2><p>Свяжитесь с нашей службой поддержки для оформления заявки на возврат.</p><h2>3. Возврат средств</h2><p>Средства возвращаются в течение 7 рабочих дней после получения товара.</p>',
   'published',3,now()),
  ('Доставка та оплата','Доставка и оплата','delivery',
   '<p>Ми доставляємо замовлення по всій Україні зручними для вас способами.</p><h2>1. Способи доставки</h2><ul><li>Нова Пошта — 1-3 робочі дні</li><li>Укрпошта — 3-7 робочих днів</li></ul><h2>2. Способи оплати</h2><ul><li>Накладений платіж при отриманні</li><li>Оплата картою онлайн</li><li>Безготівковий розрахунок</li></ul><h2>3. Вартість доставки</h2><p>Вартість доставки розраховується за тарифами перевізника.</p>',
   '<p>Мы доставляем заказы по всей Украине удобными для вас способами.</p><h2>1. Способы доставки</h2><ul><li>Нова Пошта — 1-3 рабочих дня</li><li>Укрпошта — 3-7 рабочих дней</li></ul><h2>2. Способы оплаты</h2><ul><li>Наложенный платёж при получении</li><li>Оплата картой онлайн</li><li>Безналичный расчёт</li></ul><h2>3. Стоимость доставки</h2><p>Стоимость доставки рассчитывается по тарифам перевозчика.</p>',
   'published',4,now())
ON CONFLICT ("slug") DO NOTHING;
`

export async function isSetupNeeded(): Promise<boolean> {
  try {
    const res = await pool.query('SELECT EXISTS (SELECT 1 FROM "user") AS installed')
    return !res.rows[0]?.installed
  } catch (e) {
    // No database or no tables yet: the wizard explains what to do. An outage
    // of a working shop goes to the error page instead.
    if (meansNotInstalled(e, Boolean(getConnectionString()))) return true
    throw e
  }
}

export type SetupInput = {
  admin: { name: string; email: string; password: string }
  store: { name: string; description: string; novaPoshtaApiKey: string }
  design: { templateId: string }
  seo: {
    metaTitle: string
    metaDescription: string
    /** google-site-verification token from Search Console (optional). */
    googleVerification: string
    /** Allow Google to index the site right away. */
    indexingEnabled: boolean
  }
  installDemo: boolean
  setupToken?: string
}

/**
 * Auto-detects the store's public domain from the incoming request headers.
 * Works on any hosting (VPS behind nginx, shared hosting) because the
 * install request itself always arrives at the real domain. Local/preview
 * hosts return '' so the runtime env fallback is used instead.
 */
async function detectSiteUrl(): Promise<string> {
  try {
    const h = await headers()
    // Prefer Host over X-Forwarded-Host: the latter is attacker-controlled
    // unless the reverse proxy strips/overwrites it (Host header poisoning).
    const host = h.get('host') || h.get('x-forwarded-host')?.split(',')[0]?.trim() || ''
    if (!host || /^(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])(:\d+)?$/i.test(host)) return ''
    const proto = h.get('x-forwarded-proto')?.split(',')[0]?.trim() || 'https'
    return normalizeOrigin(`${proto}://${host}`)
  } catch {
    return ''
  }
}

// Advisory-lock namespace for the setup single-flight guard. Shares the
// 20261111 family with the cron-run locks (lib/cron/with-cron-lock.ts),
// but the key 'setup' is distinct from every 'cron-run:<id>' key, so the
// locks never interfere with each other.
const SETUP_LOCK_NS = 20261111
const SETUP_LOCK_KEY = 'setup'

export async function runSetup(input: SetupInput) {
  const t = getSetupDictionary(await getLocale())

  if (!authorizeSetupToken(input.setupToken)) {
    return { success: false as const, error: t.errors.setupTokenRequired }
  }

  // Single-flight guard (audit P2, 3.4.96): without it, two concurrent
  // runSetup calls both pass the "no users" check below before either one
  // creates the admin — with different emails both succeed and the store
  // ends up with two initial administrators. Token revocation (3.4.95)
  // does not close this race: it happens at the end of a successful run,
  // after both requests already passed the check. The advisory lock is
  // held on a dedicated pool client, so it serializes setup across
  // processes/instances and correctly spans the Better Auth signUpEmail
  // call below (which uses its own connection).
  let lock: AdvisoryLock | null = null
  try {
    lock = await tryAdvisoryLock(SETUP_LOCK_NS, SETUP_LOCK_KEY)
  } catch (e) {
    // The database is unreachable: setup cannot proceed at all. Return an
    // error, never throw — the wizard renders the message. The raw error
    // (host/credentials internals) stays in the server log only.
    console.error('[setup] database unreachable:', e)
    return {
      success: false as const,
      error: t.nav.setupFailed,
    }
  }
  if (!lock) {
    return { success: false as const, error: t.errors.setupInProgress }
  }

  try {
    // Hard guard: setup can only run on a fresh install with no users.
    // Checked under the lock: a concurrent runSetup that already created
    // the admin makes this return false here, so the second caller stops
    // instead of creating a second admin.
    const needed = await isSetupNeeded()
    if (!needed) {
      return { success: false as const, error: t.errors.alreadyConfigured }
    }

    const email = input.admin.email.trim().toLowerCase()
    if (!input.admin.name.trim()) return { success: false as const, error: t.admin.nameRequired }
    if (!email) return { success: false as const, error: t.errors.emailRequired }
    if (input.admin.password.length < 8)
      return { success: false as const, error: t.admin.passwordShort }

    try {
      // 1) Seed essential system data (roles / delivery / payment).
      await pool.query(SYSTEM_SQL)

      // 2) Optionally install the full demo dataset (catalog, sample orders, etc).
      if (input.installDemo) {
        try {
          const seed = readFileSync(join(process.cwd(), 'db', 'seed.sql'), 'utf8')
          if (seed.trim()) await pool.query(seed)
          // seed.sql is catalog/orders only — no login accounts. The operator
          // admin created below is the first (and only) user.
          // Re-apply migrate.sql so seeded products get slugs / indexes that
          // the empty-table pass could not backfill.
          const migrate = readFileSync(join(process.cwd(), 'db', 'migrate.sql'), 'utf8')
          if (migrate.trim()) await pool.query(migrate)
        } catch {
          // Demo data is optional; ignore if the file is missing in this deploy.
        }
      }

      // 3) Save store settings: name/description, auto-detected domain and SEO.
      // Written directly with SQL: nobody is signed in yet.
      const siteUrl = await detectSiteUrl()
      const seoJson = JSON.stringify({
        siteUrl,
        metaTitle: input.seo.metaTitle.trim(),
        metaDescription: input.seo.metaDescription.trim(),
        keywords: '',
        googleVerification: input.seo.googleVerification.trim(),
        indexingEnabled: input.seo.indexingEnabled,
      })
      // Storefront template: only accept known preset ids.
      const templateId = TEMPLATES.some((t) => t.id === input.design?.templateId)
        ? input.design.templateId
        : 'classic'
      await pool.query(
        `INSERT INTO "store_settings" ("id","store_name","store_description","active_template","seo","updated_at")
         VALUES (1,$1,$2,$3,$4::jsonb,now())
         ON CONFLICT ("id") DO UPDATE SET
           "store_name" = EXCLUDED."store_name",
           "store_description" = EXCLUDED."store_description",
           "active_template" = EXCLUDED."active_template",
           "seo" = EXCLUDED."seo",
           "updated_at" = now()`,
        [
          input.store.name.trim() || t.storeDefaultName,
          input.store.description.trim() || null,
          templateId,
          seoJson,
        ],
      )
      const npKey = input.store.novaPoshtaApiKey.trim()
      if (npKey) {
        // SECURITY: encrypt the API key at rest — lib/secrets.ts.
        await pool.query(
          `UPDATE "delivery_methods" SET config = jsonb_set(COALESCE(config,'{}'::jsonb), '{apiKey}', to_jsonb($1::text)), is_active = true WHERE code = 'nova_poshta'`,
          [encryptSecret(npKey)],
        )
      }

      // 4) Create the administrator account via Better Auth, then promote it.
      // Last, because an existing user ends the setup: after a failure of any
      // other step the wizard must still accept a retry.
      const auth = await getAuth()
      try {
        await auth.api.signUpEmail({
          body: { name: input.admin.name.trim(), email, password: input.admin.password },
        })
        await pool.query(`UPDATE "user" SET role = 'admin' WHERE email = $1`, [email])
      } catch (e) {
        // There were no users before: what is there now is the half-made admin.
        await pool.query(`DELETE FROM "user" WHERE email = $1 AND role <> 'admin'`, [email]).catch(() => {})
        throw e
      }

      revalidateTag('store-settings', 'max')
      revalidatePath('/', 'layout')
      // Setup is complete: the first admin exists, so the install token has
      // served its purpose. Revoke it now — a token that leaked during the
      // install window must not stay valid forever. Success path only: a
      // failed setup leaves the token in place so the operator can retry.
      revokeSetupToken()
      return { success: true as const }
    } catch (e) {
      console.error('[setup] failed:', e)
      return {
        success: false as const,
        error: t.nav.setupFailed,
      }
    }
  } finally {
    await lock.release()
  }
}
