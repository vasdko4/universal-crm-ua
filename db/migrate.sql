-- ============================================================
-- Безопасная миграция существующей продакшен-базы до актуальной
-- схемы. НЕ удаляет и НЕ перезаписывает данные — только добавляет
-- недостающие таблицы, колонки и индексы. Можно запускать повторно.
--
-- Применение на сервере:
--   sudo -u postgres psql -d ИМЯ_БАЗЫ -f db/migrate.sql
-- ============================================================

SET search_path TO public;

-- Hash marker used by the admin migration checker.
CREATE TABLE IF NOT EXISTS public.schema_migrations (
  id integer PRIMARY KEY,
  migrate_sql_sha256 varchar(64) NOT NULL,
  applied_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT schema_migrations_single_row CHECK (id = 1)
);

-- ---------- Аналитика (нужна для /api/track) ----------
CREATE TABLE IF NOT EXISTS "analytics_events" (
  "id" serial NOT NULL,
  "type" varchar(30) NOT NULL,
  "path" varchar(500),
  "product_id" integer,
  "order_id" integer,
  "amount" numeric(12,2),
  "session_id" varchar(80),
  "referrer" varchar(300),
  "created_at" timestamptz DEFAULT now(),
  PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS idx_analytics_events_created_at ON analytics_events (created_at);
CREATE INDEX IF NOT EXISTS idx_analytics_events_type_created ON analytics_events (type, created_at);

-- ---------- Товары: накрутка счётчика покупок ----------
ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "purchases_boost" integer DEFAULT 0 NOT NULL;

-- ---------- Товары: отдельный заголовок для фида Google Merchant ----------
-- Короткий заголовок для <title> в фиде (см. lib/shop/feed-title.ts):
-- витрина по-прежнему показывает полное название товара, а фид берёт это
-- поле, когда оно заполнено, иначе — название. Лимит 150 — жёсткий лимит Google.
ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "feed_title_uk" varchar(150);
ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "feed_title_ru" varchar(150);

-- ---------- Заказы: промокод и себестоимость ----------
ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "promo_code" varchar(80);
ALTER TABLE "order_items" ADD COLUMN IF NOT EXISTS "cost_price" numeric(12,2);

-- ---------- Настройки магазина: новые JSONB-блоки ----------
ALTER TABLE "store_settings" ADD COLUMN IF NOT EXISTS "contact" jsonb DEFAULT '{}'::jsonb NOT NULL;
ALTER TABLE "store_settings" ADD COLUMN IF NOT EXISTS "seo" jsonb DEFAULT '{}'::jsonb NOT NULL;
ALTER TABLE "store_settings" ADD COLUMN IF NOT EXISTS "notifications" jsonb DEFAULT '{}'::jsonb NOT NULL;
ALTER TABLE "store_settings" ADD COLUMN IF NOT EXISTS "google_auth" jsonb DEFAULT '{}'::jsonb NOT NULL;
-- Hero-блок главной страницы (тексты uk/ru + картинка), Настройки → Главная.
ALTER TABLE "store_settings" ADD COLUMN IF NOT EXISTS "home_hero" jsonb DEFAULT '{}'::jsonb NOT NULL;

-- Email-настройки: дополняем существующий JSON полями DKIM (не трогая
-- уже сохранённые значения SMTP).
UPDATE "store_settings"
SET "email_settings" =
  jsonb_build_object('dkimSelector', '', 'dkimPrivateKey', '') || "email_settings"
WHERE NOT ("email_settings" ? 'dkimSelector');

-- ---------- Недостающие индексы (важно на слабом VPS) ----------
-- Без них страница категории и вкладки отзывов/вопросов на карточке товара
-- делают полное сканирование таблицы при росте каталога/отзывов.
CREATE INDEX IF NOT EXISTS idx_product_category_category_id ON product_category (category_id);
CREATE INDEX IF NOT EXISTS idx_product_reviews_product_status ON product_reviews (product_id, status);
CREATE INDEX IF NOT EXISTS idx_product_reviews_status_created ON product_reviews (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_product_questions_product_status ON product_questions (product_id, status);
CREATE INDEX IF NOT EXISTS idx_product_questions_status_created ON product_questions (status, created_at DESC);

-- ---------- Заказы: флаг возврата остатков при отмене ----------
ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "stock_restored" boolean DEFAULT false NOT NULL;

-- ---------- 1-клик: идемпотентность создания заказа ----------
-- Ключ генерирует клиент (модалка) один раз на открытие; повторный сабмит
-- с тем же ключом возвращает уже созданный заказ вместо дубля.
ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "idempotency_key" varchar(64);
CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_idempotency_key ON orders (idempotency_key) WHERE idempotency_key IS NOT NULL;

-- ---------- Адреса: не более одного адреса по умолчанию на пользователя ----------
-- setDefaultAddress снимает все отметки и ставит одну внутри транзакции, но
-- два конкурентных вызова могли оставить два дефолта (индекса не было).
-- Сначала чистим возможные дубли (остаётся самый свежий), затем индекс.
UPDATE "user_addresses" a
SET is_default = false
WHERE a.is_default = true
  AND EXISTS (
    SELECT 1 FROM "user_addresses" b
    WHERE b.user_id = a.user_id AND b.is_default = true
      AND (b.updated_at, b.id) > (a.updated_at, a.id)
  );
CREATE UNIQUE INDEX IF NOT EXISTS idx_user_addresses_one_default_per_user
  ON "user_addresses" (user_id) WHERE is_default;

-- ---------- Админ-центр: язык интерфейса на пользователя ----------
-- Хранится в БД (user.locale), выбор не спрашивается повторно при входе.
ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "locale" varchar(5) DEFAULT 'uk'::character varying NOT NULL;

-- ---------- Заказы: атрибуция трафика (utm_*) ----------
-- Захватывается из ?utm_* параметров при заходе на сайт (см. lib/shop/utm.ts),
-- чтобы видеть, какая рекламная кампания реально привела заказ.
ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "utm_source" varchar(150);
ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "utm_medium" varchar(150);
ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "utm_campaign" varchar(150);
ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "utm_term" varchar(150);
ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "utm_content" varchar(150);

-- ---------- Google Merchant Center: категория товара + доставка в фиде ----------
ALTER TABLE "store_settings" ADD COLUMN IF NOT EXISTS "merchant_feed" jsonb DEFAULT '{}'::jsonb NOT NULL;

-- ---------- Минимальная сумма заказа + чек заказа ----------
ALTER TABLE "store_settings" ADD COLUMN IF NOT EXISTS "min_order" jsonb DEFAULT '{}'::jsonb NOT NULL;
ALTER TABLE "payments" ADD COLUMN IF NOT EXISTS "receipt_url" text;

-- ---------- Платежи: ожидающий подтверждения возврат ----------
-- refundPayment резервирует сумму в pending_refund_amount до ответа шлюза,
-- а refunded_amount/status пишет только после успеха. Иначе сбой между
-- резервом и ответом шлюза навсегда блокировал повторный возврат.
ALTER TABLE "payments" ADD COLUMN IF NOT EXISTS "pending_refund_amount" numeric(12, 2) NOT NULL DEFAULT '0';
ALTER TABLE "payments" ADD COLUMN IF NOT EXISTS "pending_refund_at" timestamp with time zone;

-- ---------- Интеграция Prom.ua: настройки синхронизации ----------
ALTER TABLE "store_settings" ADD COLUMN IF NOT EXISTS "prom" jsonb DEFAULT '{}'::jsonb NOT NULL;

-- ---------- Товары: включатель вариантов (цвет/размер и т.д.) ----------
-- По умолчанию false для новых товаров. Для уже существующих товаров, у
-- которых уже настроены комбинации вариантов, включаем автоматически, чтобы
-- их цена/остаток не «слетели» на агрегаты старого способа после апдейта.
-- Только вместе с созданием колонки: файл выполняется при каждом запуске
-- контейнера и иначе снова включал бы варианты, выключенные в админке.
DO $variants$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'products' AND column_name = 'variants_enabled'
  ) THEN
    ALTER TABLE "products" ADD COLUMN "variants_enabled" boolean DEFAULT false NOT NULL;
    UPDATE "products" p
    SET "variants_enabled" = true
    WHERE EXISTS (SELECT 1 FROM "product_variants" pv WHERE pv."product_id" = p."id");
  END IF;
END
$variants$;

-- ---------- Язык витрины: запоминаем выбор по IP ----------
-- Чтобы не переспрашивать язык повторно в другом браузере/устройстве той же
-- сети. Осознанное ограничение: IP бывает общим на нескольких людей и
-- меняется при смене сети — это подсказка по умолчанию, не точная привязка.
CREATE TABLE IF NOT EXISTS "locale_by_ip" (
  "ip" varchar(64) PRIMARY KEY,
  "locale" varchar(5) NOT NULL,
  "updated_at" timestamptz DEFAULT now() NOT NULL
);

-- ---------- Автоматические скидки (акции без промокода) ----------
-- Раньше акции с type='discount' сохранялись в админке, но никогда не
-- применялись ни в корзине, ни при оформлении заказа — эти колонки нужны,
-- чтобы отследить, какая автоматическая акция и на какую сумму применена к
-- заказу (отдельно от вручную введённого promo_code), для точной статистики
-- использования в /admin/promotions.
ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "auto_discount_id" integer;
ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "auto_discount_amount" numeric(12,2);

-- ---------- Статус наличия: "скоро в наличии" / предзаказ ----------
-- См. migrations/014_availability_mode.sql
ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "availability_mode" varchar(20) DEFAULT 'default'::character varying NOT NULL;

-- ---------- Готово ----------
DO $$ BEGIN RAISE NOTICE 'Миграция применена успешно.'; END $$;

-- ---------- Товары: человекочитаемые URL (slug) ----------
-- Раньше страница товара была только `/product/<numeric id>` — нечитаемо,
-- не даёт SEO-сигнала и одинаково выглядит в рекламе/письмах для любого
-- товара. Добавляем `slug` (транслитерация названия латиницей, тот же
-- алфавит, что lib/slug.ts), используемый теперь во всех ссылках на товар
-- (карточки, письма, sitemap, Google Merchant feed, JSON-LD). Числовой
-- `/product/<id>` продолжает работать и делает 301-редирект на новый
-- `/product/<slug>` — старые закладки/индексация не ломаются.
ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "slug" varchar(255);

WITH base AS (
  SELECT
    id,
    substring(
      regexp_replace(
        regexp_replace(
          regexp_replace(
            translate(
              replace(replace(replace(replace(replace(replace(replace(replace(replace(
                lower(coalesce(nullif(name_uk, ''), nullif(name_ru, ''), '')),
                'є','ie'),'ж','zh'),'х','kh'),'ц','ts'),'ч','ch'),'щ','shch'),'ш','sh'),'ю','iu'),'я','ia'),
              'абвгґдезиіїйклмнопрстуфыэёьъ',
              'abvggdezyiiiklmnoprstufyee'
            ),
            '[^a-z0-9]+', '-', 'g'
          ),
          '^-+', ''
        ),
        '-+$', ''
      )
      from 1 for 200
    ) AS raw_slug
  FROM products
  WHERE slug IS NULL
),
ranked AS (
  SELECT
    id,
    CASE WHEN raw_slug IS NULL OR raw_slug = '' THEN 'product-' || id ELSE raw_slug END AS candidate,
    row_number() OVER (
      PARTITION BY (CASE WHEN raw_slug IS NULL OR raw_slug = '' THEN 'product-' || id ELSE raw_slug END)
      ORDER BY id
    ) AS rn
  FROM base
)
UPDATE products p
SET slug = CASE WHEN r.rn = 1 THEN r.candidate ELSE r.candidate || '-' || r.id END
FROM ranked r
WHERE r.id = p.id;

CREATE UNIQUE INDEX IF NOT EXISTS idx_products_slug ON "products" ("slug");

-- Блок из 4 карточек-преимуществ на главной странице (доставка/гарантия/
-- оплата/поддержка) — тексты uk/ru, редактируется в Настройки → Главная.
ALTER TABLE "store_settings" ADD COLUMN IF NOT EXISTS "home_benefits" jsonb DEFAULT '{}'::jsonb NOT NULL;

-- Bilingual article body (uk in title/excerpt/content, ru in *_ru). Empty ru
-- falls back to uk on the storefront.
ALTER TABLE "articles" ADD COLUMN IF NOT EXISTS "title_ru" varchar(255);
ALTER TABLE "articles" ADD COLUMN IF NOT EXISTS "excerpt_ru" text;
ALTER TABLE "articles" ADD COLUMN IF NOT EXISTS "content_ru" text;

UPDATE "articles" SET
  "title_ru" = 'Как выбрать беспроводные наушники в 2026 году',
  "excerpt_ru" = 'Разбираем ключевые характеристики при выборе наушников.',
  "content_ru" = '<p>При выборе наушников обратите внимание на шумоподавление, время работы и качество звука.</p>'
WHERE "slug" = 'how-to-choose-earbuds' AND "title_ru" IS NULL;

UPDATE "articles" SET
  "title_ru" = 'ТОП-5 смартфонов по соотношению цена/качество',
  "excerpt_ru" = 'Наша подборка лучших смартфонов месяца.',
  "content_ru" = '<p>В этом обзоре мы собрали 5 моделей, которые стоит внимания.</p>'
WHERE "slug" = 'top-5-smartphones' AND "title_ru" IS NULL;

UPDATE "articles" SET
  "title_ru" = 'Как ухаживать за механической клавиатурой',
  "excerpt_ru" = 'Простые советы для долговечности вашей клавиатуры.',
  "content_ru" = '<p>Регулярно чистите переключатели и снимайте кейкапы.</p>'
WHERE "slug" = 'keyboard-care' AND "title_ru" IS NULL;

-- Staff TOTP (admin 2FA).
ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "two_factor_secret" varchar(255);
ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "two_factor_enabled" boolean NOT NULL DEFAULT false;
ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "two_factor_pending_secret" varchar(255);
-- Widen TOTP secret columns: secrets are now encrypted at rest (enc:v1: + base64),
-- which no longer fits in varchar(64). Plaintext rows keep working (decrypt passes them through).
ALTER TABLE "user" ALTER COLUMN "two_factor_secret" TYPE varchar(255);
ALTER TABLE "user" ALTER COLUMN "two_factor_pending_secret" TYPE varchar(255);

-- Nova Poshta refs on orders + stock ledger.
ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "delivery_city_ref" varchar(64);
ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "delivery_warehouse_ref" varchar(64);

CREATE TABLE IF NOT EXISTS "stock_movements" (
  "id" serial PRIMARY KEY,
  "product_id" integer NOT NULL,
  "variant_id" integer,
  "delta" integer NOT NULL,
  "quantity_after" integer,
  "reason" varchar(40) NOT NULL,
  "order_id" integer,
  "actor" varchar(255),
  "note" text,
  "created_at" timestamptz DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_stock_movements_product ON "stock_movements" ("product_id", "created_at" DESC);
CREATE INDEX IF NOT EXISTS idx_stock_movements_order ON "stock_movements" ("order_id");

-- Admin UI default language is Ukrainian (was Russian). Flip the column
-- default only — do not overwrite staff who already picked Russian.
ALTER TABLE "user" ALTER COLUMN "locale" SET DEFAULT 'uk';

-- Hide the six demo SKUs once a real catalog (Prom import) is in the same DB.
-- Skip on a seed-only install (CI / empty shop) so the demo catalog stays.
DO $once_catalog$
BEGIN
  -- Once per database (the row is written after a full run): this file runs on
  -- every start, and a repeat would undo what the owner changed by hand since.
  IF NOT EXISTS (SELECT 1 FROM public.schema_migrations WHERE id = 1) THEN
UPDATE products
SET is_visible = false, updated_at = NOW()
WHERE deleted_at IS NULL
  AND prom_id IS NULL
  AND sku IN ('IPH15P-128', 'CASE-15P-SIL', 'JBL-CH5', 'LOG-G502', 'KEY-K2', 'APP-2023-001')
  AND EXISTS (SELECT 1 FROM products p WHERE p.deleted_at IS NULL AND p.prom_id IS NOT NULL);

-- Fold Prom.ua "Техніка та електроніка" onto seeded "Електроніка".
INSERT INTO product_category (product_id, category_id)
SELECT pc.product_id, t.id
FROM product_category pc
JOIN categories c ON c.id = pc.category_id
JOIN categories t ON t.id <> c.id
 AND t.parent_id IS NOT DISTINCT FROM c.parent_id
 AND lower(trim(c.name_uk)) IN ('техніка та електроніка', 'техника и электроника')
 AND lower(trim(t.name_uk)) IN ('електроніка', 'электроника')
WHERE NOT EXISTS (
  SELECT 1 FROM product_category x
  WHERE x.product_id = pc.product_id AND x.category_id = t.id
);

UPDATE categories AS child
SET parent_id = t.id, updated_at = NOW()
FROM categories c
JOIN categories t ON t.id <> c.id
 AND t.parent_id IS NOT DISTINCT FROM c.parent_id
 AND lower(trim(c.name_uk)) IN ('техніка та електроніка', 'техника и электроника')
 AND lower(trim(t.name_uk)) IN ('електроніка', 'электроника')
WHERE child.parent_id = c.id;

DELETE FROM product_category
WHERE category_id IN (
  SELECT c.id FROM categories c
  JOIN categories t ON t.id <> c.id AND t.parent_id IS NULL AND c.parent_id IS NULL
   AND lower(trim(c.name_uk)) IN ('техніка та електроніка', 'техника и электроника')
   AND lower(trim(t.name_uk)) IN ('електроніка', 'электроника')
);

UPDATE categories c
SET is_visible = false, updated_at = NOW()
FROM categories t
WHERE c.id <> t.id
  AND c.parent_id IS NULL AND t.parent_id IS NULL
  AND lower(trim(c.name_uk)) IN ('техніка та електроніка', 'техника и электроника')
  AND lower(trim(t.name_uk)) IN ('електроніка', 'электроника');

-- Catalog hygiene, formerly run on every boot (lib/shop/catalog-hygiene.ts,
-- removed in 3.4.82): one-time cleanups for a DB that mixed demo seed with a
-- Prom.ua import. Idempotent — safe to re-run. The startup hook is gone;
-- these run here, via the migration, instead of writing on every start.
-- 1. Drop Prom.ua's doubled strike-through (exactly 2x) so the storefront
-- stops showing a fake -50% on almost every imported card.
UPDATE products
SET old_price = NULL, updated_at = NOW()
WHERE deleted_at IS NULL
  AND prom_id IS NOT NULL
  AND old_price IS NOT NULL
  AND price > 0
  AND old_price / price BETWEEN 1.9 AND 2.1;

-- 2. Strip Prom.ua boilerplate from imported meta titles/descriptions.
UPDATE products
SET
  meta_title_uk = NULLIF(trim(both FROM regexp_replace(
    regexp_replace(coalesce(meta_title_uk, ''),
      '[:|,·•]?\s*(купити на )?Prom\.ua\b.*$', '', 'gi'),
    '[,:]?\s*(ціна|цена)\s+[\d\s.,]+[₴грн.]*\s*$', '', 'gi')), ''),
  meta_title_ru = NULLIF(trim(both FROM regexp_replace(
    regexp_replace(coalesce(meta_title_ru, ''),
      '[:|,·•]?\s*(купить на )?Prom\.ua\b.*$', '', 'gi'),
    '[,:]?\s*(ціна|цена)\s+[\d\s.,]+[₴грн.]*\s*$', '', 'gi')), ''),
  meta_description_uk = NULLIF(trim(both FROM regexp_replace(coalesce(meta_description_uk, ''),
    '[:|,·•]?\s*(купити на )?Prom\.ua\b.*$', '', 'gi')), ''),
  meta_description_ru = NULLIF(trim(both FROM regexp_replace(coalesce(meta_description_ru, ''),
    '[:|,·•]?\s*(купить на )?Prom\.ua\b.*$', '', 'gi')), ''),
  updated_at = NOW()
WHERE deleted_at IS NULL
  AND prom_id IS NOT NULL
  AND (
    coalesce(meta_title_uk, '') ~* 'prom\.ua|купити на|україна,?\s*київ'
    OR coalesce(meta_title_ru, '') ~* 'prom\.ua|купить на|украина,?\s*киев'
    OR coalesce(meta_description_uk, '') ~* 'prom\.ua'
    OR coalesce(meta_description_ru, '') ~* 'prom\.ua'
  );
  END IF;
END $once_catalog$;

-- 3. Hide seeded demo roots (accessories / audio / peripherals) that stay
-- empty after Prom products land in "Електроніка". Leave them visible on a
-- seed-only shop (no Prom import yet).
DO $once_demo_roots$
BEGIN
  -- Once per database (the row is written after a full run): this file runs on
  -- every start, and a repeat would undo what the owner changed by hand since.
  IF NOT EXISTS (SELECT 1 FROM public.schema_migrations WHERE id = 1) THEN
UPDATE categories
SET is_visible = false, updated_at = NOW()
WHERE parent_id IS NULL
  AND slug IN ('accessories', 'audio', 'peripherals')
  AND is_visible IS DISTINCT FROM false
  AND EXISTS (SELECT 1 FROM products p WHERE p.deleted_at IS NULL AND p.prom_id IS NOT NULL)
  AND NOT EXISTS (
    SELECT 1
    FROM product_category pc
    JOIN products p ON p.id = pc.product_id
    WHERE pc.category_id = categories.id
      AND p.deleted_at IS NULL
      AND p.is_visible IS DISTINCT FROM false
  );
  END IF;
END $once_demo_roots$;

-- 4. Journal of TTN creation attempts (audit item 63). createTtnForOrder
-- records every attempt here: a retry after a lost response reconciles with
-- Nova Poshta instead of blindly creating a second waybill.
CREATE TABLE IF NOT EXISTS ttn_attempts (
  id SERIAL PRIMARY KEY,
  order_id INTEGER NOT NULL,
  status TEXT NOT NULL,
  ttn TEXT,
  error TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS ttn_attempts_order_id_idx ON ttn_attempts (order_id, created_at DESC);

-- 5. Outbox for order notifications (audit item 33). notifyNewOrder /
-- notifyShippedOrder are best-effort; a failed channel used to vanish into
-- reportError. Failed sends land here and the notification-retry cron job
-- re-sends them with backoff. The partial unique index keeps one pending
-- row per (kind, channel, order).
CREATE TABLE IF NOT EXISTS notification_outbox (
  id SERIAL PRIMARY KEY,
  kind TEXT NOT NULL,
  channel TEXT NOT NULL,
  order_id INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  attempts INTEGER NOT NULL DEFAULT 0,
  next_attempt_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_error TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS notification_outbox_due_idx ON notification_outbox (status, next_attempt_at);
CREATE UNIQUE INDEX IF NOT EXISTS notification_outbox_pending_unique_idx
  ON notification_outbox (kind, channel, order_id) WHERE status = 'pending';

-- Older installs created `orders` without fulfillment `status` /
-- `payment_status`. CREATE TABLE IF NOT EXISTS never adds columns to an
-- existing table, so admin order lists crash with:
--   error: column "status" does not exist
ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "status" varchar(20) DEFAULT 'new'::character varying NOT NULL;
ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "payment_status" varchar(20) DEFAULT 'unpaid'::character varying NOT NULL;
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders (status);
CREATE INDEX IF NOT EXISTS idx_orders_payment_status ON orders (payment_status);

ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "sizes" jsonb DEFAULT '[]'::jsonb;
ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "options" jsonb DEFAULT '[]'::jsonb;
CREATE TABLE IF NOT EXISTS "product_variants" (
  "id" serial NOT NULL,
  "product_id" integer NOT NULL,
  "options" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "sku" varchar(100),
  "price" numeric(10,2) DEFAULT 0 NOT NULL,
  "old_price" numeric(10,2),
  "quantity" integer DEFAULT 0 NOT NULL,
  "image" varchar(500),
  "is_in_stock" boolean DEFAULT true,
  "sort_order" integer DEFAULT 0,
  "created_at" timestamptz DEFAULT now(),
  PRIMARY KEY ("id")
);
-- Listing cards read `sizes`, not `options` / characteristics. Older Prom
-- imports stored the size axis only on those other columns, so «Обрати розмір»
-- stayed hidden until a full re-import. Fill empty `sizes` in place.
CREATE TABLE IF NOT EXISTS "product_characteristics" (
  "id" serial NOT NULL,
  "product_id" integer NOT NULL,
  "name" varchar(255) NOT NULL,
  "value" text NOT NULL,
  "sort_order" integer DEFAULT 0,
  "created_at" timestamptz DEFAULT now(),
  "updated_at" timestamptz DEFAULT now(),
  PRIMARY KEY ("id")
);

UPDATE products p
SET sizes = sub.sizes
FROM (
  SELECT
    id,
    COALESCE((
      SELECT jsonb_agg(val)
      FROM jsonb_array_elements(COALESCE(options, '[]'::jsonb)) AS opt,
           jsonb_array_elements_text(COALESCE(opt->'values', '[]'::jsonb)) AS val
      WHERE lower(opt->>'name') ~ 'розмір|размер|size'
        AND val <> ''
        AND val !~* 'маломір'
    ), '[]'::jsonb) AS sizes
  FROM products
  WHERE deleted_at IS NULL
) sub
WHERE p.id = sub.id
  AND jsonb_array_length(sub.sizes) > 0
  AND (p.sizes IS NULL OR p.sizes = '[]'::jsonb);

UPDATE products p
SET sizes = sub.sizes
FROM (
  SELECT product_id, jsonb_agg(DISTINCT trimmed) AS sizes
  FROM (
    SELECT pc.product_id, trim(val) AS trimmed
    FROM product_characteristics pc,
         LATERAL unnest(regexp_split_to_array(pc.value, '[,;/|]+')) AS val
    WHERE lower(pc.name) ~ 'розмір|размер|size'
      AND trim(val) <> ''
      AND trim(val) !~* 'маломір'
  ) chars
  GROUP BY product_id
) sub
WHERE p.id = sub.product_id
  AND jsonb_array_length(sub.sizes) > 0
  AND (p.sizes IS NULL OR p.sizes = '[]'::jsonb);

UPDATE products p
SET sizes = sub.sizes
FROM (
  SELECT product_id, jsonb_agg(DISTINCT vsize) AS sizes
  FROM (
    SELECT v.product_id, v.options ->> k AS vsize
    FROM product_variants v,
         LATERAL jsonb_object_keys(COALESCE(v.options, '{}'::jsonb)) k
    WHERE lower(k) ~ 'розмір|размер|size'
      AND COALESCE(v.options ->> k, '') <> ''
      AND COALESCE(v.options ->> k, '') !~* 'маломір'
  ) vs
  WHERE vsize <> ''
  GROUP BY product_id
) sub
WHERE p.id = sub.product_id
  AND jsonb_array_length(sub.sizes) > 0
  AND (p.sizes IS NULL OR p.sizes = '[]'::jsonb);

-- First-visit language: modal picker vs browser language. Default browser so
-- returning shops stop forcing the language dialog on every new device.
ALTER TABLE "store_settings" ADD COLUMN IF NOT EXISTS "locale_prompt_mode" varchar(20) NOT NULL DEFAULT 'browser';

-- Prom.ua import job extras (used to be added at request time — that raced
-- under load). Applied once here instead.
ALTER TABLE "import_tasks" ADD COLUMN IF NOT EXISTS "source_url" text;
ALTER TABLE "import_tasks" ADD COLUMN IF NOT EXISTS "state" jsonb;

-- Shared rate-limit buckets so checkout / OTP / reviews stay limited across
-- Vercel instances (in-memory Maps are per-isolate and do not count).
CREATE TABLE IF NOT EXISTS "rate_limits" (
  "key" varchar(200) NOT NULL,
  "count" integer DEFAULT 0 NOT NULL,
  "reset_at" timestamptz NOT NULL,
  PRIMARY KEY ("key")
);

-- Prom.ua product ids are ~10 digits and overflow int4 (2_147_483_647).
ALTER TABLE products ALTER COLUMN prom_id TYPE bigint;

-- Hot paths: every order card / notification joins order_items by order_id;
-- product pages look up by slug. schema.sql used to omit both.
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON public.order_items (order_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_products_slug ON public.products ("slug");

CREATE INDEX IF NOT EXISTS idx_order_history_order_id ON public.order_history (order_id);
CREATE INDEX IF NOT EXISTS idx_orders_user_id ON public.orders (user_id);
CREATE INDEX IF NOT EXISTS idx_orders_customer_id ON public.orders (customer_id);
CREATE INDEX IF NOT EXISTS idx_payments_invoice_id ON public.payments (invoice_id);
CREATE INDEX IF NOT EXISTS idx_promotion_usages_promotion_id ON public.promotion_usages (promotion_id);
CREATE INDEX IF NOT EXISTS idx_product_characteristics_product_id ON public.product_characteristics (product_id);
CREATE INDEX IF NOT EXISTS idx_categories_parent_id ON public.categories (parent_id);

-- Optional longer storefront query cache for weak VPS (Settings → General).
ALTER TABLE public.store_settings
  ADD COLUMN IF NOT EXISTS storefront_cache_enabled boolean NOT NULL DEFAULT false;

-- Anti-stealer session binding (Settings → Security). Enabled by default.
ALTER TABLE public.store_settings
  ADD COLUMN IF NOT EXISTS session_binding_enabled boolean NOT NULL DEFAULT true;

-- One live promocode per code (FIX-14).
CREATE UNIQUE INDEX IF NOT EXISTS promotions_promo_code_unique
  ON promotions (UPPER(promo_code))
  WHERE type = 'promocode' AND promo_code IS NOT NULL AND btrim(promo_code) <> '';

-- One live customer per phone (FIX-18). Soft-delete extras, keep the oldest
-- id, and fold their orders/contacts/stats onto it so the unique index can
-- be created on databases that already raced.
WITH ranked AS (
  SELECT id,
         FIRST_VALUE(id) OVER (PARTITION BY phone ORDER BY id) AS keep_id,
         ROW_NUMBER() OVER (PARTITION BY phone ORDER BY id) AS rn
    FROM customers
   WHERE deleted_at IS NULL
)
UPDATE orders o
   SET customer_id = r.keep_id
  FROM ranked r
 WHERE o.customer_id = r.id
   AND r.rn > 1;

WITH ranked AS (
  SELECT id,
         FIRST_VALUE(id) OVER (PARTITION BY phone ORDER BY id) AS keep_id,
         ROW_NUMBER() OVER (PARTITION BY phone ORDER BY id) AS rn
    FROM customers
   WHERE deleted_at IS NULL
)
UPDATE customer_contacts cc
   SET customer_id = r.keep_id
  FROM ranked r
 WHERE cc.customer_id = r.id
   AND r.rn > 1;

WITH ranked AS (
  SELECT id,
         FIRST_VALUE(id) OVER (PARTITION BY phone ORDER BY id) AS keep_id,
         ROW_NUMBER() OVER (PARTITION BY phone ORDER BY id) AS rn
    FROM customers
   WHERE deleted_at IS NULL
), keep_ids AS (
  SELECT DISTINCT keep_id FROM ranked WHERE rn > 1
), stats AS (
  SELECT o.customer_id AS id,
         COUNT(*)::int AS orders_count,
         COALESCE(SUM(o.total), 0) AS total_turnover,
         MAX(o.created_at) AS last_order_date
    FROM orders o
    JOIN keep_ids k ON k.keep_id = o.customer_id
   GROUP BY o.customer_id
)
UPDATE customers c
   SET orders_count = s.orders_count,
       total_turnover = s.total_turnover,
       last_order_date = s.last_order_date,
       updated_at = NOW()
  FROM stats s
 WHERE c.id = s.id;

WITH ranked AS (
  SELECT id,
         ROW_NUMBER() OVER (PARTITION BY phone ORDER BY id) AS rn
    FROM customers
   WHERE deleted_at IS NULL
)
UPDATE customers
   SET deleted_at = NOW(),
       updated_at = NOW()
 WHERE id IN (SELECT id FROM ranked WHERE rn > 1);

CREATE UNIQUE INDEX IF NOT EXISTS customers_phone_live_unique
  ON customers (phone)
  WHERE deleted_at IS NULL;

-- Modal ads: visual theme of the popup (classic | gradient | split | minimal | dark | ticket)
ALTER TABLE public.modal_ads ADD COLUMN IF NOT EXISTS theme varchar(20) NOT NULL DEFAULT 'classic';

-- Admin panel color theme (teal | blue | violet | emerald | amber | rose | slate | midnight)
ALTER TABLE "store_settings" ADD COLUMN IF NOT EXISTS "admin_theme" varchar(20) NOT NULL DEFAULT 'teal';

-- Manual ad spend for the ROAS report (Admin → Campaigns & ROAS), see lib/analytics/roas.ts
ALTER TABLE "store_settings" ADD COLUMN IF NOT EXISTS "ads_spend" jsonb NOT NULL DEFAULT '{}';

-- Full-text product search (Block C): pg_trgm for typo tolerance + a
-- DB-maintained tsvector over the bilingual names, SKU and descriptions.
CREATE EXTENSION IF NOT EXISTS pg_trgm;

ALTER TABLE products
  ADD COLUMN IF NOT EXISTS search_vector tsvector
  GENERATED ALWAYS AS (
    to_tsvector('simple',
      coalesce(name_uk, '') || ' ' ||
      coalesce(name_ru, '') || ' ' ||
      coalesce(sku, '') || ' ' ||
      coalesce(description_uk, '') || ' ' ||
      coalesce(description_ru, ''))
  ) STORED;

CREATE INDEX IF NOT EXISTS idx_products_search_vector
  ON products USING GIN (search_vector);

CREATE INDEX IF NOT EXISTS idx_products_name_uk_trgm
  ON products USING GIN ((coalesce(name_uk, '')) gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_products_name_ru_trgm
  ON products USING GIN ((coalesce(name_ru, '')) gin_trgm_ops);

-- 2026-10-03: translate legacy Russian stock_status values to Ukrainian.
UPDATE products SET stock_status = 'В наявності' WHERE stock_status = 'В наличии';
UPDATE products SET stock_status = 'Немає в наявності' WHERE stock_status = 'Нет в наличии';
UPDATE products SET stock_status = 'В наявності' WHERE stock_status IS NULL;
ALTER TABLE products ALTER COLUMN stock_status SET DEFAULT 'В наявності';

-- 2026-10-08: add show_in_footer flag for pages (footer links manageable via admin).
ALTER TABLE pages ADD COLUMN IF NOT EXISTS show_in_footer boolean NOT NULL DEFAULT false;
-- Backfill: pages that were hardcoded in LEGAL_SLUGS get the flag.
DO $once_footer_links$
BEGIN
  -- Once per database (the row is written after a full run): this file runs on
  -- every start, and a repeat would undo what the owner changed by hand since.
  IF NOT EXISTS (SELECT 1 FROM public.schema_migrations WHERE id = 1) THEN
UPDATE pages SET show_in_footer = true WHERE slug IN ('terms', 'privacy', 'returns', 'delivery', 'povernennya', 'dostavka-i-oplata', 'kontakty', 'pro-nas', 'return-policy') AND show_in_footer = false;
  END IF;
END $once_footer_links$;

-- 2026-10-10: visitor analytics detail (bots vs humans + geo).
ALTER TABLE analytics_events ADD COLUMN IF NOT EXISTS user_agent text;
ALTER TABLE analytics_events ADD COLUMN IF NOT EXISTS is_bot boolean NOT NULL DEFAULT false;
ALTER TABLE analytics_events ADD COLUMN IF NOT EXISTS country varchar(2);
ALTER TABLE analytics_events ADD COLUMN IF NOT EXISTS region varchar(120);
ALTER TABLE analytics_events ADD COLUMN IF NOT EXISTS city varchar(120);
CREATE TABLE IF NOT EXISTS geo_cache (
  ip_hash varchar(64) PRIMARY KEY,
  country varchar(2),
  region varchar(120),
  city varchar(120),
  resolved_at timestamptz NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_analytics_events_is_bot ON analytics_events (is_bot);
CREATE INDEX IF NOT EXISTS idx_analytics_events_country ON analytics_events (country);
CREATE INDEX IF NOT EXISTS idx_analytics_events_region ON analytics_events (region);

-- 2026-10-17: cron job registry (enable/disable + last run status for the admin Cron tab).
CREATE TABLE IF NOT EXISTS cron_jobs (
  id text PRIMARY KEY,
  enabled boolean NOT NULL DEFAULT true,
  last_run_at timestamptz,
  last_status text,
  last_error text,
  updated_at timestamptz NOT NULL DEFAULT NOW()
);

-- 2026-10-17: engine error log (reportError persists here for the admin Error Logs tab).
CREATE TABLE IF NOT EXISTS error_logs (
  id serial PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT NOW(),
  tag text NOT NULL,
  message text NOT NULL,
  context jsonb,
  occurrences integer NOT NULL DEFAULT 1,
  first_seen timestamptz NOT NULL DEFAULT NOW(),
  last_seen timestamptz NOT NULL DEFAULT NOW(),
  resolved boolean NOT NULL DEFAULT false
);
CREATE INDEX IF NOT EXISTS idx_error_logs_created_at ON error_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_error_logs_tag ON error_logs (tag);
CREATE INDEX IF NOT EXISTS idx_error_logs_resolved ON error_logs (resolved);

-- ---------- Категории: уникальный slug (3.4.89, fix 4) ----------
-- Дубли slug (две категории с одинаковым именем) молча ломали витрину:
-- обе отвечали на один URL. Сначала переименовываем дубликаты, затем
-- добавляем уникальный индекс. Идемпотентно: после первого прогона
-- дубликатов нет, и блок ничего не трогает; повторный запуск безопасен.
-- Кандидат проверяется against живой таблицей (WHILE EXISTS), поэтому
-- переименование уникально по построению даже если суффикс -2 уже занят.
DO $$
DECLARE
  dup RECORD;
  candidate text;
  suffix integer;
BEGIN
  -- Keep the lowest id per slug; rename the rest with an incrementing
  -- suffix, checking each candidate against the live table.
  FOR dup IN
    SELECT id, slug FROM categories
    WHERE slug IN (SELECT slug FROM categories GROUP BY slug HAVING COUNT(*) > 1)
      AND id NOT IN (SELECT MIN(id) FROM categories GROUP BY slug)
    ORDER BY id
  LOOP
    suffix := 2;
    candidate := LEFT(dup.slug, 240) || '-' || suffix;
    WHILE EXISTS (SELECT 1 FROM categories WHERE slug = candidate) LOOP
      suffix := suffix + 1;
      candidate := LEFT(dup.slug, 240) || '-' || suffix;
    END LOOP;
    UPDATE categories SET slug = candidate WHERE id = dup.id;
  END LOOP;
END $$;
CREATE UNIQUE INDEX IF NOT EXISTS idx_categories_slug ON public.categories (slug);

-- ---------- TTN: уникальный tracking_number (3.4.91) ----------
-- Две параллельные сверки для разных заказов могли привязать одну ТТН
-- дважды: проверка «не привязана к другому заказу» внутри транзакции —
-- fast path, а уникальный индекс — финальный арбитр. Сначала
-- нормализуем пустые значения ('' означает «нет ТТН» во всём коде, см.
-- sync-tracking.ts и проверки .trim() при чтении) и обнуляем дубликаты,
-- оставляя самую раннюю строку по id — ТТН перевыводима повторной
-- сверкой, а NULL в уникальном индексе не конфликтует. Идемпотентно:
-- после первого прогона дубликатов нет, и блок ничего не трогает;
-- повторный запуск безопасен.
DO $$
BEGIN
  -- Empty/blank means "no TTN" everywhere in the code — store it as NULL
  -- so it never collides in the unique index.
  UPDATE orders SET tracking_number = NULL
  WHERE tracking_number IS NOT NULL AND TRIM(tracking_number) = '';
  -- Keep the earliest row per tracking number; NULL the rest.
  UPDATE orders o SET tracking_number = NULL
  WHERE o.tracking_number IS NOT NULL
    AND o.id NOT IN (
      SELECT MIN(id) FROM orders
      WHERE tracking_number IS NOT NULL
      GROUP BY tracking_number
    );
END $$;
CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_tracking_number ON public.orders (tracking_number);

-- ---------- Группы товаров: уникальный slug (fix 3) ----------
-- Тот же дефект, что у категорий (3.4.89, fix 4): голый slugify давал
-- двум группам с одинаковым названием один slug. Сначала переименовываем
-- дубликаты, затем добавляем уникальный индекс. Идемпотентно: после
-- первого прогона дубликатов нет, и блок ничего не трогает; повторный
-- запуск безопасен. Кандидат проверяется against живой таблицей
-- (WHILE EXISTS), поэтому переименование уникально по построению даже
-- если суффикс -2 уже занят. Группы нигде не ищутся по slug (только по
-- id — см. app/actions/promotions.ts и app/actions/products.ts), так что
-- переименование дубликатов ничего не ломает.
DO $$
DECLARE
  dup RECORD;
  candidate text;
  suffix integer;
BEGIN
  -- Keep the lowest id per slug; rename the rest with an incrementing
  -- suffix, checking each candidate against the live table.
  FOR dup IN
    SELECT id, slug FROM product_groups
    WHERE slug IN (SELECT slug FROM product_groups GROUP BY slug HAVING COUNT(*) > 1)
      AND id NOT IN (SELECT MIN(id) FROM product_groups GROUP BY slug)
    ORDER BY id
  LOOP
    suffix := 2;
    candidate := LEFT(dup.slug, 240) || '-' || suffix;
    WHILE EXISTS (SELECT 1 FROM product_groups WHERE slug = candidate) LOOP
      suffix := suffix + 1;
      candidate := LEFT(dup.slug, 240) || '-' || suffix;
    END LOOP;
    UPDATE product_groups SET slug = candidate WHERE id = dup.id;
  END LOOP;
END $$;
CREATE UNIQUE INDEX IF NOT EXISTS idx_product_groups_slug ON public.product_groups (slug);

-- ---------- Заказы: гостевой токен доступа (3.4.107, fix 5) ----------
-- Кука pf_last_order хранила голый номер заказа: любой, кто знал номер,
-- читал заказ целиком (ФИО, телефон, email, адрес) на /order/[n] и
-- /checkout/pay/[n]. Теперь кука хранит только случайный токен, а в БД
-- лежит только его SHA-256 (как с паролями: утечка БД сама по себе
-- доступа к заказам не даёт). NULL для заказов, созданных до релиза, —
-- они недоступны гостю по куке, только через phone-verified lookup.
ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "guest_access_token_hash" varchar(64);

-- ---------- Промокоды: бронирование слота usageLimit (3.4.109) ----------
-- Два чекаута на последний слот usageLimit: 1 раньше оба создавали заказ
-- pending_payment, оба платили, а слот доставался только первому
-- финализировавшемуся — второй сохранял скидку бесплатно. Теперь слот
-- бронируется при создании заказа (см. lib/shop/promo-usage.ts):
-- usedCount растёт уже в момент брони, а при оплате бронь превращается в
-- запись promotion_usages без повторного инкремента. TTL 45 минут — то же
-- окно, что и DEFAULT_MAX_AGE_MINUTES в lib/payments/expire-pending.ts.
-- Бронь хранит ТОЛЬКО слот (без сумм); суммы берутся из заказа в момент
-- потребления. Строки никогда не удаляются — статус active | consumed |
-- released | expired. Без backfill: заказы pending_payment, созданные до
-- 3.4.109, финализируются по старому пути (без брони).
CREATE TABLE IF NOT EXISTS promotion_reservations (
  id serial PRIMARY KEY,
  promotion_id integer NOT NULL REFERENCES promotions(id) ON DELETE CASCADE,
  order_id integer REFERENCES orders(id) ON DELETE CASCADE,
  order_number varchar(100) NOT NULL,
  status varchar(20) NOT NULL DEFAULT 'active',
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT NOW(),
  consumed_at timestamptz,
  released_at timestamptz
);
CREATE UNIQUE INDEX IF NOT EXISTS promotion_reservations_active_order_idx
  ON promotion_reservations (promotion_id, order_number) WHERE status = 'active';
CREATE INDEX IF NOT EXISTS promotion_reservations_expires_idx
  ON promotion_reservations (expires_at) WHERE status = 'active';


-- ---------- Хранилище фото товаров: S3-совместимый бакет ----------
-- Настройки → Сховище фото: local (диск/Vercel Blob) или S3 (Cloudflare R2,
-- Backblaze B2, AWS S3). Секретный ключ шифруется в приложении (lib/secrets.ts).
ALTER TABLE "store_settings" ADD COLUMN IF NOT EXISTS "storage" jsonb DEFAULT '{}'::jsonb NOT NULL;

-- ---------- Модальна реклама: нові кампанії вимкнені за замовчуванням ----------
ALTER TABLE "modal_ads" ALTER COLUMN "is_active" SET DEFAULT false;

-- ---------- ПРРО Checkbox: настройки и фискальный чек заказа ----------
ALTER TABLE "store_settings" ADD COLUMN IF NOT EXISTS "checkbox" jsonb DEFAULT '{}'::jsonb NOT NULL;
ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "fiscal_receipt_id" varchar(64);
ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "fiscal_status" varchar(20);
ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "fiscal_code" varchar(64);
ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "fiscal_url" varchar(500);

-- ---------- Медиабиблиотека фото ----------
CREATE TABLE IF NOT EXISTS "media_library" (
  "id" serial PRIMARY KEY,
  "url" varchar(500) NOT NULL UNIQUE,
  "alt_uk" varchar(500) NOT NULL DEFAULT '',
  "alt_ru" varchar(500) NOT NULL DEFAULT '',
  "created_at" timestamptz DEFAULT now()
);

-- ---------- LiqPay gateway row (inactive until keys are entered) ----------
INSERT INTO "payment_gateways" ("code", "name", "is_active", "is_test_mode", "config", "sort_order")
VALUES ('liqpay', 'LiqPay', false, true, '{"publicKey":"","privateKey":""}'::jsonb, 3)
ON CONFLICT ("code") DO NOTHING;

-- ---------- Аудит 2026-12-30 (migrations/028_audit_hardening.sql) ----------

-- 2FA: последний принятый шаг TOTP (код нельзя использовать дважды) и хеши
-- одноразовых резервных кодов.
ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "two_factor_last_step" bigint;
ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "two_factor_recovery_codes" jsonb DEFAULT '[]'::jsonb NOT NULL;
ALTER TABLE "store_settings" ADD COLUMN IF NOT EXISTS "require_staff_2fa" boolean DEFAULT false NOT NULL;

-- ПРРО: когда повторить чек. NULL — автоповтора нет, поэтому старые заказы
-- со статусом 'error' сами по себе не пробьются.
ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "fiscal_attempts" integer DEFAULT 0 NOT NULL;
ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "fiscal_retry_at" timestamptz;
CREATE INDEX IF NOT EXISTS "idx_orders_fiscal_retry" ON "orders" ("fiscal_retry_at") WHERE "fiscal_retry_at" IS NOT NULL;

-- locale_by_ip.ip теперь хранит sha256 от IP. Строки с открытым адресом
-- удаляем: это только подсказка языка, она запишется заново.
DELETE FROM "locale_by_ip" WHERE length("ip") <> 64;

-- ---------- Чеки возврата ПРРО (migrations/029_fiscal_refunds.sql) ----------
-- Чеки возврата ПРРО Checkbox. Одна строка = один возвратный чек.
--
-- Возвраты, сделанные до появления таблицы, заносятся со статусом 'skipped':
-- сами они не пробиваются (чек могли выдать вручную в кабинете Checkbox), но
-- их можно пробить кнопкой в карточке заказа. Заполнение выполняется только
-- вместе с созданием таблицы, поэтому повторный запуск ничего не добавляет.
DO $$
BEGIN
  IF to_regclass('public.fiscal_refunds') IS NULL THEN
    CREATE TABLE fiscal_refunds (
      id serial PRIMARY KEY,
      order_id integer NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      receipt_id varchar(64) NOT NULL UNIQUE,
      amount numeric(12,2) NOT NULL CHECK (amount > 0),
      status varchar(20) NOT NULL DEFAULT 'pending',
      fiscal_code varchar(64),
      fiscal_url varchar(500),
      attempts integer NOT NULL DEFAULT 0,
      retry_at timestamptz,
      created_at timestamptz NOT NULL DEFAULT NOW()
    );
    CREATE INDEX fiscal_refunds_order_idx ON fiscal_refunds (order_id);
    CREATE INDEX fiscal_refunds_retry_idx ON fiscal_refunds (retry_at) WHERE retry_at IS NOT NULL;

    INSERT INTO fiscal_refunds (order_id, receipt_id, amount, status)
    SELECT o.id, gen_random_uuid()::text, r.amount, 'skipped'
      FROM orders o
      CROSS JOIN LATERAL (
        SELECT CASE WHEN o.payment_status = 'refunded' THEN o.total
                    ELSE LEAST(o.total, (SELECT MAX(p.refunded_amount) FROM payments p
                                          WHERE p.order_reference = o.order_number)) END AS amount
      ) r
     WHERE o.fiscal_receipt_id IS NOT NULL AND r.amount > 0;
  END IF;
END $$;

-- Язык, на котором покупатель оформил заказ: письма о заказе уходят на нём.
-- NULL у старых и ручных заказов — тогда берётся язык магазина по умолчанию.
ALTER TABLE orders ADD COLUMN IF NOT EXISTS locale varchar(5);

-- Номер Google Merchant для отзывов покупателей был вписан в код. Теперь он в
-- Настройки → Google Ads; магазину, для которого он был вписан, номер остаётся.
UPDATE store_settings s
   SET google_ads = COALESCE(google_ads, '{}'::jsonb) || '{"reviewsMerchantId":"5871800327"}'::jsonb
 WHERE NOT (COALESCE(google_ads, '{}'::jsonb) ? 'reviewsMerchantId')
   AND s::text ILIKE '%powerfox.shop%';

-- Доставка за счёт магазина: письмо и ТТН должны отличать её от «по тарифам перевозчика».
ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_free boolean NOT NULL DEFAULT false;

-- Знаки & < > в отзывах и вопросах хранились как &amp; &lt; &gt; и так же показывались.
UPDATE product_reviews SET body = replace(replace(replace(body, '&lt;', '<'), '&gt;', '>'), '&amp;', '&')
 WHERE body ~ '&(lt|gt|amp);';
UPDATE product_reviews SET pros = replace(replace(replace(pros, '&lt;', '<'), '&gt;', '>'), '&amp;', '&')
 WHERE pros ~ '&(lt|gt|amp);';
UPDATE product_reviews SET cons = replace(replace(replace(cons, '&lt;', '<'), '&gt;', '>'), '&amp;', '&')
 WHERE cons ~ '&(lt|gt|amp);';
UPDATE product_reviews SET title = replace(replace(replace(title, '&lt;', '<'), '&gt;', '>'), '&amp;', '&')
 WHERE title ~ '&(lt|gt|amp);';
UPDATE product_questions SET question = replace(replace(replace(question, '&lt;', '<'), '&gt;', '>'), '&amp;', '&')
 WHERE question ~ '&(lt|gt|amp);';

-- Рулетка скидок: одна на магазин, оформление берётся из шаблона витрины.
CREATE TABLE IF NOT EXISTS discount_wheel (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  is_active boolean NOT NULL DEFAULT false,
  title_uk varchar(120) NOT NULL DEFAULT '',
  title_ru varchar(120) NOT NULL DEFAULT '',
  text_uk varchar(300) NOT NULL DEFAULT '',
  text_ru varchar(300) NOT NULL DEFAULT '',
  segments jsonb NOT NULL DEFAULT '[]'::jsonb,
  target_pages jsonb NOT NULL DEFAULT '["all"]'::jsonb,
  auto_open boolean NOT NULL DEFAULT true,
  delay_seconds integer NOT NULL DEFAULT 15,
  repeat_days integer NOT NULL DEFAULT 30,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Одно вращение на посетителя; visitor_hash — SHA-256 от cookie, без имени и IP.
CREATE TABLE IF NOT EXISTS wheel_spins (
  id serial PRIMARY KEY,
  visitor_hash varchar(64) NOT NULL,
  segment_id varchar(32) NOT NULL,
  label varchar(60) NOT NULL,
  promotion_id integer,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS wheel_spins_visitor_idx ON wheel_spins (visitor_hash, created_at DESC);

-- Праздничные эффекты и игры: 'effects' — оформление витрины, остальные строки — игры.
CREATE TABLE IF NOT EXISTS festive_settings (
  id varchar(32) PRIMARY KEY,
  config jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Призы рулетки и игр хранятся вместе; старые строки — рулетка.
ALTER TABLE wheel_spins ADD COLUMN IF NOT EXISTS game varchar(32) NOT NULL DEFAULT 'wheel';

-- IP blacklist + 10-minute auto-bans for attack attempts (lib/security/).
CREATE TABLE IF NOT EXISTS ip_bans (
  id serial PRIMARY KEY,
  ip varchar(64) NOT NULL,
  reason varchar(200) NOT NULL DEFAULT '',
  source varchar(16) NOT NULL DEFAULT 'auto',
  banned_until timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  created_by text
);
CREATE UNIQUE INDEX IF NOT EXISTS ip_bans_ip_key ON ip_bans (ip);

CREATE TABLE IF NOT EXISTS ip_ban_settings (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  auto_ban_enabled boolean NOT NULL DEFAULT true,
  auto_ban_minutes integer NOT NULL DEFAULT 10,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Сколько раз адрес попадался: каждый следующий автобан дольше.
ALTER TABLE ip_bans ADD COLUMN IF NOT EXISTS hits integer NOT NULL DEFAULT 0;

-- Уведомления о взломе и лимит страниц для ботов (Чёрный список IP).
ALTER TABLE ip_ban_settings ADD COLUMN IF NOT EXISTS alerts_enabled boolean NOT NULL DEFAULT true;
ALTER TABLE ip_ban_settings ADD COLUMN IF NOT EXISTS bot_limit_enabled boolean NOT NULL DEFAULT true;
ALTER TABLE ip_ban_settings ADD COLUMN IF NOT EXISTS bot_limit_per_minute integer NOT NULL DEFAULT 120;

-- Автоматические письма покупателям (lib/reminders) и фото в отзывах.

-- «Сообщить, когда появится»: одна строка = одно ожидаемое письмо.
CREATE TABLE IF NOT EXISTS stock_alerts (
  id serial PRIMARY KEY,
  product_id integer NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  variant_id integer,
  email varchar(255) NOT NULL,
  locale varchar(5) NOT NULL DEFAULT 'uk',
  created_at timestamptz NOT NULL DEFAULT now(),
  sent_at timestamptz
);
CREATE UNIQUE INDEX IF NOT EXISTS stock_alerts_waiting_key
  ON stock_alerts (product_id, COALESCE(variant_id, 0), lower(email)) WHERE sent_at IS NULL;
CREATE INDEX IF NOT EXISTS stock_alerts_email_idx ON stock_alerts (lower(email));

-- Кто отписался от напоминаний. Письма о заказах это не затрагивает.
CREATE TABLE IF NOT EXISTS mail_optouts (
  email varchar(255) PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE product_reviews ADD COLUMN IF NOT EXISTS images jsonb NOT NULL DEFAULT '[]'::jsonb;
-- Когда по заказу отправлена просьба об отзыве.
ALTER TABLE orders ADD COLUMN IF NOT EXISTS review_request_at timestamptz;
-- Когда о низком остатке сообщили в Telegram; очищается после пополнения.
ALTER TABLE products ADD COLUMN IF NOT EXISTS low_stock_alert_at timestamptz;

-- Онлайн-чат на витрине: переписка, операторы, ответы из Telegram.
ALTER TABLE store_settings ADD COLUMN IF NOT EXISTS chat jsonb NOT NULL DEFAULT '{}'::jsonb;

-- Посетителя узнаём по ключу в cookie; в базе только его хеш.
CREATE TABLE IF NOT EXISTS chat_threads (
  id serial PRIMARY KEY,
  token_hash varchar(64) NOT NULL UNIQUE,
  name varchar(80),
  contact varchar(120),
  locale varchar(5) NOT NULL DEFAULT 'uk',
  page varchar(300),
  closed_at timestamptz,
  seen_at timestamptz NOT NULL DEFAULT now(),
  staff_read_id integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_chat_threads_updated ON chat_threads (updated_at DESC);

-- telegram_update_id: Telegram повторяет доставку, ответ не должен задвоиться.
CREATE TABLE IF NOT EXISTS chat_messages (
  id serial PRIMARY KEY,
  thread_id integer NOT NULL REFERENCES chat_threads(id) ON DELETE CASCADE,
  author varchar(10) NOT NULL,
  staff_name varchar(80),
  body text NOT NULL,
  telegram_update_id bigint UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_chat_messages_thread ON chat_messages (thread_id, id);

-- link_code одноразовый: им оператор привязывает свой Telegram.
CREATE TABLE IF NOT EXISTS chat_operators (
  id serial PRIMARY KEY,
  name varchar(80) NOT NULL,
  link_code varchar(64) UNIQUE,
  telegram_chat_id varchar(32) UNIQUE,
  telegram_name varchar(120),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Какое сообщение бота к какому диалогу относится: оператор отвечает на него.
CREATE TABLE IF NOT EXISTS chat_telegram_messages (
  telegram_chat_id varchar(32) NOT NULL,
  message_id bigint NOT NULL,
  thread_id integer NOT NULL REFERENCES chat_threads(id) ON DELETE CASCADE,
  PRIMARY KEY (telegram_chat_id, message_id)
);
CREATE INDEX IF NOT EXISTS idx_chat_telegram_thread ON chat_telegram_messages (thread_id);

-- Конструктор витрины: черновик, опубликованный вид и прошлые версии.
CREATE TABLE IF NOT EXISTS design_versions (
  id serial PRIMARY KEY,
  state varchar(10) NOT NULL,
  config jsonb NOT NULL DEFAULT '{}'::jsonb,
  author varchar(120),
  updated_at timestamptz NOT NULL DEFAULT now()
);
-- Черновик и опубликованная версия всегда одни.
CREATE UNIQUE INDEX IF NOT EXISTS idx_design_versions_current ON design_versions (state) WHERE state IN ('draft', 'live');

-- Свои шаблоны, сохранённые в конструкторе.
CREATE TABLE IF NOT EXISTS design_templates (
  id serial PRIMARY KEY,
  name varchar(80) NOT NULL,
  config jsonb NOT NULL DEFAULT '{}'::jsonb,
  author varchar(120),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Оформление по расписанию: показывается с первого дня по последний, потом возвращается обычное.
CREATE TABLE IF NOT EXISTS design_plans (
  id serial PRIMARY KEY,
  name varchar(80) NOT NULL,
  config jsonb NOT NULL DEFAULT '{}'::jsonb,
  starts_on varchar(10) NOT NULL,
  ends_on varchar(10) NOT NULL DEFAULT '',
  author varchar(120),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Свои шрифты. Файл хранится в base64, чтобы попадать в резервную копию.
CREATE TABLE IF NOT EXISTS design_fonts (
  id serial PRIMARY KEY,
  name varchar(60) NOT NULL,
  format varchar(10) NOT NULL,
  variable boolean NOT NULL DEFAULT false,
  data text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Сколько раз блок витрины увидели и нажали, по дням.
CREATE TABLE IF NOT EXISTS design_clicks (
  block_id varchar(24) NOT NULL,
  day date NOT NULL,
  views integer NOT NULL DEFAULT 0,
  clicks integer NOT NULL DEFAULT 0,
  PRIMARY KEY (block_id, day)
);
-- Telegram-бот для сотрудников: строка оператора с user_id действует с правами этого сотрудника.
-- pending: какой ответ бот ждёт; report_on: день последней отправленной сводки.
ALTER TABLE chat_operators ADD COLUMN IF NOT EXISTS user_id text REFERENCES "user"(id) ON DELETE CASCADE;
ALTER TABLE chat_operators ADD COLUMN IF NOT EXISTS prefs jsonb NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE chat_operators ADD COLUMN IF NOT EXISTS pending jsonb;
ALTER TABLE chat_operators ADD COLUMN IF NOT EXISTS report_on date;
ALTER TABLE chat_operators ADD COLUMN IF NOT EXISTS link_until timestamptz;
CREATE UNIQUE INDEX IF NOT EXISTS chat_operators_user_key ON chat_operators (user_id);

-- Передзамовлення: термін виготовлення товару в днях і позначка в позиції замовлення.
-- order_items.preorder_days: NULL — звичайна позиція, 0 — під замовлення без терміну.
ALTER TABLE products ADD COLUMN IF NOT EXISTS preorder_days integer;
ALTER TABLE order_items ADD COLUMN IF NOT EXISTS preorder_days integer;

-- Кур'єр магазину й кур'єр Нової Пошти: способи доставки, вимкнені, доки власник не увімкне їх в «Доставка».
-- На порожній базі рядки додають seed.sql і майстер встановлення: там важливі номери id.
INSERT INTO delivery_methods (code, name, is_active, is_removable, config, sort_order)
SELECT 'courier', 'Кур''єр', false, true, '{}'::jsonb, 3
 WHERE EXISTS (SELECT 1 FROM delivery_methods)
ON CONFLICT DO NOTHING;
INSERT INTO delivery_methods (code, name, is_active, is_removable, config, sort_order)
SELECT 'np_courier', 'Кур''єр Нової Пошти', false, true, '{}'::jsonb, 4
 WHERE EXISTS (SELECT 1 FROM delivery_methods)
ON CONFLICT DO NOTHING;
