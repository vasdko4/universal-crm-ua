-- Universal Magazine — full schema (auto-generated)
-- Postgres 15+

CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE TABLE IF NOT EXISTS "account" (
  "id" text NOT NULL,
  "accountId" text NOT NULL,
  "providerId" text NOT NULL,
  "userId" text NOT NULL,
  "accessToken" text,
  "refreshToken" text,
  "idToken" text,
  "accessTokenExpiresAt" timestamptz,
  "refreshTokenExpiresAt" timestamptz,
  "scope" text,
  "password" text,
  "createdAt" timestamptz DEFAULT now() NOT NULL,
  "updatedAt" timestamptz DEFAULT now() NOT NULL,
  PRIMARY KEY ("id")
);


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


CREATE TABLE IF NOT EXISTS "article_categories" (
  "id" serial NOT NULL,
  "name" varchar(150) NOT NULL,
  "slug" varchar(150) NOT NULL,
  "description" text,
  "sort_order" integer DEFAULT 0 NOT NULL,
  "created_at" timestamptz DEFAULT now(),
  PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS article_categories_slug_key ON public.article_categories USING btree (slug);

CREATE TABLE IF NOT EXISTS "articles" (
  "id" serial NOT NULL,
  "title" varchar(255) NOT NULL,
  "title_ru" varchar(255),
  "slug" varchar(255) NOT NULL,
  "category_id" integer,
  "excerpt" text,
  "excerpt_ru" text,
  "content" text,
  "content_ru" text,
  "cover_image" varchar(500),
  "author" varchar(150),
  "tags" jsonb DEFAULT '[]'::jsonb NOT NULL,
  "status" varchar(20) DEFAULT 'draft'::character varying NOT NULL,
  "is_featured" boolean DEFAULT false NOT NULL,
  "views_count" integer DEFAULT 0 NOT NULL,
  "reading_minutes" integer DEFAULT 1 NOT NULL,
  "meta_title" varchar(255),
  "meta_description" text,
  "published_at" timestamptz,
  "created_at" timestamptz DEFAULT now(),
  "updated_at" timestamptz DEFAULT now(),
  PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS articles_slug_key ON public.articles USING btree (slug);

CREATE TABLE IF NOT EXISTS "categories" (
  "id" serial NOT NULL,
  "name_uk" varchar(255) NOT NULL,
  "name_ru" varchar(255) NOT NULL,
  "slug" varchar(255) NOT NULL,
  "description_uk" text,
  "description_ru" text,
  "type" varchar(20) DEFAULT 'general'::character varying,
  "parent_id" integer,
  "image" varchar(255),
  "is_visible" boolean DEFAULT true,
  "sort_order" integer DEFAULT 0,
  "created_at" timestamptz DEFAULT now(),
  "updated_at" timestamptz DEFAULT now(),
  PRIMARY KEY ("id")
);


CREATE TABLE IF NOT EXISTS "customer_contacts" (
  "id" serial NOT NULL,
  "customer_id" integer NOT NULL,
  "type" varchar(30) NOT NULL,
  "value" varchar(255) NOT NULL,
  "sort_order" integer DEFAULT 0,
  "created_at" timestamptz DEFAULT now(),
  PRIMARY KEY ("id")
);


CREATE TABLE IF NOT EXISTS "customers" (
  "id" serial NOT NULL,
  "first_name" varchar(150) NOT NULL,
  "last_name" varchar(150),
  "phone" varchar(50) NOT NULL,
  "email" varchar(255),
  "reliability_score" integer DEFAULT 100 NOT NULL,
  "orders_count" integer DEFAULT 0 NOT NULL,
  "total_turnover" numeric(12,2) DEFAULT 0 NOT NULL,
  "last_order_date" timestamptz,
  "tags" jsonb DEFAULT '[]'::jsonb NOT NULL,
  "note" text,
  "created_at" timestamptz DEFAULT now(),
  "updated_at" timestamptz DEFAULT now(),
  "deleted_at" timestamptz,
  PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS customers_phone_live_unique
  ON public.customers (phone)
  WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS "delivery_methods" (
  "id" serial NOT NULL,
  "code" varchar(30) NOT NULL,
  "name" varchar(100) NOT NULL,
  "is_active" boolean DEFAULT true,
  "is_removable" boolean DEFAULT true,
  "config" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "sort_order" integer DEFAULT 0,
  "created_at" timestamptz DEFAULT now(),
  "updated_at" timestamptz DEFAULT now(),
  PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS delivery_methods_code_key ON public.delivery_methods USING btree (code);

CREATE TABLE IF NOT EXISTS "discounts" (
  "id" serial NOT NULL,
  "name_uk" varchar(255) NOT NULL,
  "name_ru" varchar(255) NOT NULL,
  "type" varchar(20) DEFAULT 'percentage'::character varying,
  "value" numeric(10,2) NOT NULL,
  "start_date" timestamptz,
  "end_date" timestamptz,
  "is_active" boolean DEFAULT true,
  "created_at" timestamptz DEFAULT now(),
  "updated_at" timestamptz DEFAULT now(),
  PRIMARY KEY ("id")
);


CREATE TABLE IF NOT EXISTS "marketplace_categories" (
  "id" serial NOT NULL,
  "name_uk" varchar(255) NOT NULL,
  "name_ru" varchar(255) NOT NULL,
  "parent_id" integer,
  "is_active" boolean DEFAULT true,
  "created_at" timestamptz DEFAULT now(),
  "updated_at" timestamptz DEFAULT now(),
  PRIMARY KEY ("id")
);


CREATE TABLE IF NOT EXISTS "order_history" (
  "id" serial NOT NULL,
  "order_id" integer NOT NULL,
  "type" varchar(30) NOT NULL,
  "message" text NOT NULL,
  "actor" varchar(150),
  "created_at" timestamptz DEFAULT now(),
  PRIMARY KEY ("id")
);


CREATE TABLE IF NOT EXISTS "order_items" (
  "id" serial NOT NULL,
  "order_id" integer NOT NULL,
  "product_id" integer,
  "variant_id" integer,
  "variant_label" varchar(255),
  "name" varchar(255) NOT NULL,
  "sku" varchar(100),
  "image" varchar(500),
  "price" numeric(12,2) DEFAULT 0 NOT NULL,
  "quantity" integer DEFAULT 1 NOT NULL,
  "total" numeric(12,2) DEFAULT 0 NOT NULL,
  "cost_price" numeric(12,2),
  "preorder_days" integer,
  "created_at" timestamptz DEFAULT now(),
  PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON public.order_items (order_id);

CREATE TABLE IF NOT EXISTS "orders" (
  "id" serial NOT NULL,
  "order_number" varchar(30) NOT NULL,
  "status" varchar(20) DEFAULT 'new'::character varying NOT NULL,
  "customer_id" integer,
  "customer_name" varchar(255),
  "customer_phone" varchar(50),
  "customer_email" varchar(255),
  "delivery_method" varchar(40),
  "delivery_city" varchar(255),
  "delivery_city_ref" varchar(64),
  "delivery_branch" varchar(255),
  "delivery_warehouse_ref" varchar(64),
  "delivery_address" text,
  "tracking_number" varchar(100),
  "delivery_status" varchar(100),
  "payment_method" varchar(40),
  "payment_status" varchar(20) DEFAULT 'unpaid'::character varying NOT NULL,
  "items_total" numeric(12,2) DEFAULT 0 NOT NULL,
  "delivery_cost" numeric(12,2) DEFAULT 0 NOT NULL,
  "delivery_free" boolean DEFAULT false NOT NULL,
  "discount_total" numeric(12,2) DEFAULT 0 NOT NULL,
  "total" numeric(12,2) DEFAULT 0 NOT NULL,
  "items_count" integer DEFAULT 0 NOT NULL,
  "currency" varchar(10) DEFAULT 'UAH'::character varying NOT NULL,
  "tags" jsonb DEFAULT '[]'::jsonb NOT NULL,
  "note" text,
  "created_by" text,
  "created_at" timestamptz DEFAULT now(),
  "updated_at" timestamptz DEFAULT now(),
  "user_id" text,
  "promo_code" varchar(80),
  "auto_discount_id" integer,
  "auto_discount_amount" numeric(12,2),
  "stock_restored" boolean DEFAULT false NOT NULL,
  "utm_source" varchar(150),
  "utm_medium" varchar(150),
  "utm_campaign" varchar(150),
  "utm_term" varchar(150),
  "utm_content" varchar(150),
  PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS orders_order_number_key ON public.orders USING btree (order_number);

CREATE TABLE IF NOT EXISTS "stock_movements" (
  "id" serial NOT NULL,
  "product_id" integer NOT NULL,
  "variant_id" integer,
  "delta" integer NOT NULL,
  "quantity_after" integer,
  "reason" varchar(40) NOT NULL,
  "order_id" integer,
  "actor" varchar(255),
  "note" text,
  "created_at" timestamptz DEFAULT now(),
  PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS idx_stock_movements_product ON stock_movements (product_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_stock_movements_order ON stock_movements (order_id);

CREATE TABLE IF NOT EXISTS "pages" (
  "id" serial NOT NULL,
  "title" varchar(255) NOT NULL,
  "title_ru" varchar(255),
  "slug" varchar(255) NOT NULL,
  "content" text,
  "content_ru" text,
  "excerpt" text,
  "excerpt_ru" text,
  "cover_image" varchar(500),
  "template" varchar(30) DEFAULT 'default'::character varying NOT NULL,
  "status" varchar(20) DEFAULT 'draft'::character varying NOT NULL,
  "show_in_menu" boolean DEFAULT false NOT NULL,
  "menu_title" varchar(150),
  "sort_order" integer DEFAULT 0 NOT NULL,
  "meta_title" varchar(255),
  "meta_description" text,
  "published_at" timestamptz,
  "created_at" timestamptz DEFAULT now(),
  "updated_at" timestamptz DEFAULT now(),
  PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS pages_slug_key ON public.pages USING btree (slug);

CREATE TABLE IF NOT EXISTS "payment_events" (
  "id" serial NOT NULL,
  "payment_id" integer NOT NULL,
  "type" varchar(30) NOT NULL,
  "status" varchar(20),
  "amount" numeric(12,2),
  "message" text,
  "payload" jsonb,
  "created_at" timestamptz DEFAULT now(),
  PRIMARY KEY ("id")
);


CREATE TABLE IF NOT EXISTS "payment_gateways" (
  "id" serial NOT NULL,
  "code" varchar(30) NOT NULL,
  "name" varchar(100) NOT NULL,
  "is_active" boolean DEFAULT false,
  "is_test_mode" boolean DEFAULT true,
  "config" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "sort_order" integer DEFAULT 0,
  "created_at" timestamptz DEFAULT now(),
  "updated_at" timestamptz DEFAULT now(),
  PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS payment_gateways_code_key ON public.payment_gateways USING btree (code);

CREATE TABLE IF NOT EXISTS "payment_methods" (
  "id" serial NOT NULL,
  "code" varchar(30) NOT NULL,
  "name" varchar(100) NOT NULL,
  "is_active" boolean DEFAULT true,
  "config" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "sort_order" integer DEFAULT 0,
  "created_at" timestamptz DEFAULT now(),
  "updated_at" timestamptz DEFAULT now(),
  PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS payment_methods_code_key ON public.payment_methods USING btree (code);

CREATE TABLE IF NOT EXISTS "payments" (
  "id" serial NOT NULL,
  "gateway_code" varchar(30) NOT NULL,
  "order_reference" varchar(100) NOT NULL,
  "invoice_id" varchar(150),
  "amount" numeric(12,2) NOT NULL,
  "currency" varchar(10) DEFAULT 'UAH'::character varying NOT NULL,
  "status" varchar(20) DEFAULT 'created'::character varying NOT NULL,
  "description" text,
  "customer_name" varchar(255),
  "customer_email" varchar(255),
  "customer_phone" varchar(50),
  "payment_url" text,
  "refunded_amount" numeric(12,2) DEFAULT 0 NOT NULL,
  "raw_response" jsonb,
  "created_at" timestamptz DEFAULT now(),
  "updated_at" timestamptz DEFAULT now(),
  PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS payments_order_reference_key ON public.payments USING btree (order_reference);

CREATE TABLE IF NOT EXISTS "product_category" (
  "id" serial NOT NULL,
  "product_id" integer NOT NULL,
  "category_id" integer NOT NULL,
  "created_at" timestamptz DEFAULT now(),
  PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS product_category_product_id_category_id_key ON public.product_category USING btree (product_id, category_id);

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


CREATE TABLE IF NOT EXISTS "product_group_items" (
  "id" serial NOT NULL,
  "product_id" integer NOT NULL,
  "group_id" integer NOT NULL,
  "sort_order" integer DEFAULT 0,
  "created_at" timestamptz DEFAULT now(),
  PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS product_group_items_product_id_group_id_key ON public.product_group_items USING btree (product_id, group_id);

CREATE TABLE IF NOT EXISTS "product_groups" (
  "id" serial NOT NULL,
  "name_uk" varchar(255) NOT NULL,
  "name_ru" varchar(255) NOT NULL,
  "slug" varchar(255) NOT NULL,
  "description_uk" text,
  "description_ru" text,
  "sort_order" integer DEFAULT 0,
  "is_active" boolean DEFAULT true,
  "created_at" timestamptz DEFAULT now(),
  "updated_at" timestamptz DEFAULT now(),
  PRIMARY KEY ("id")
);


CREATE TABLE IF NOT EXISTS "product_images" (
  "id" serial NOT NULL,
  "product_id" integer NOT NULL,
  "image_url" varchar(500) NOT NULL,
  "is_primary" boolean DEFAULT false,
  "sort_order" integer DEFAULT 0,
  "created_at" timestamptz DEFAULT now(),
  PRIMARY KEY ("id")
);


CREATE TABLE IF NOT EXISTS "product_questions" (
  "id" serial NOT NULL,
  "product_id" integer NOT NULL,
  "author_name" varchar(150) NOT NULL,
  "author_email" varchar(255),
  "question" text NOT NULL,
  "answer" text,
  "status" varchar(20) DEFAULT 'pending'::character varying NOT NULL,
  "answered_at" timestamptz,
  "created_at" timestamptz DEFAULT now(),
  "updated_at" timestamptz DEFAULT now(),
  PRIMARY KEY ("id")
);


CREATE TABLE IF NOT EXISTS "product_reviews" (
  "id" serial NOT NULL,
  "product_id" integer NOT NULL,
  "author_name" varchar(150) NOT NULL,
  "author_email" varchar(255),
  "rating" integer DEFAULT 5 NOT NULL,
  "title" varchar(255),
  "body" text NOT NULL,
  "pros" text,
  "cons" text,
  "status" varchar(20) DEFAULT 'pending'::character varying NOT NULL,
  "is_verified_purchase" boolean DEFAULT false NOT NULL,
  "admin_reply" text,
  "helpful_count" integer DEFAULT 0 NOT NULL,
  "created_at" timestamptz DEFAULT now(),
  "updated_at" timestamptz DEFAULT now(),
  PRIMARY KEY ("id")
);


CREATE TABLE IF NOT EXISTS "products" (
  "id" serial NOT NULL,
  "name_uk" varchar(255),
  "name_ru" varchar(255),
  "slug" varchar(255),
  "description_uk" text,
  "description_ru" text,
  "search_vector" tsvector GENERATED ALWAYS AS (to_tsvector('simple', coalesce("name_uk", '') || ' ' || coalesce("name_ru", '') || ' ' || coalesce("sku", '') || ' ' || coalesce("description_uk", '') || ' ' || coalesce("description_ru", ''))) STORED,
  "private_notes" text,
  "sales_type" varchar(20) DEFAULT 'retail'::character varying,
  "sku" varchar(100),
  "barcode" varchar(100),
  "prom_id" bigint,
  "price" numeric(10,2) DEFAULT 0 NOT NULL,
  "price_from" boolean DEFAULT false,
  "currency" varchar(10) DEFAULT 'UAH'::character varying,
  "old_price" numeric(10,2),
  "cost_price" numeric(10,2),
  "quantity" integer DEFAULT 0 NOT NULL,
  "unit" varchar(50) DEFAULT 'шт'::character varying,
  "stock_status" varchar(50) DEFAULT 'В наявності'::character varying,
  "site_group_id" integer,
  "marketplace_category_id" integer,
  "width" numeric(10,2),
  "height" numeric(10,2),
  "length" numeric(10,2),
  "weight" numeric(10,3),
  "image" varchar(500),
  "images" jsonb DEFAULT '[]'::jsonb,
  "sizes" jsonb DEFAULT '[]'::jsonb,
  "options" jsonb DEFAULT '[]'::jsonb,
  "variants_enabled" boolean DEFAULT false NOT NULL,
  "is_visible" boolean DEFAULT true,
  "is_in_stock" boolean DEFAULT true,
  "availability_mode" varchar(20) DEFAULT 'default'::character varying NOT NULL,
  "preorder_days" integer,
  "is_popular" boolean DEFAULT false,
  "sort_order" integer DEFAULT 0,
  "views_count" integer DEFAULT 0,
  "orders_count" integer DEFAULT 0,
  "purchases_boost" integer DEFAULT 0 NOT NULL,
  "meta_title_uk" varchar(255),
  "meta_title_ru" varchar(255),
  "meta_description_uk" text,
  "meta_description_ru" text,
  "created_at" timestamptz DEFAULT now(),
  "updated_at" timestamptz DEFAULT now(),
  "deleted_at" timestamptz,
  PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_products_slug ON public.products ("slug");

-- Full-text search (Block C): GIN over the generated tsvector + trigram
-- indexes on the bilingual names for the typo-tolerant similarity() fallback.
CREATE INDEX IF NOT EXISTS idx_products_search_vector ON public.products USING GIN ("search_vector");
CREATE INDEX IF NOT EXISTS idx_products_name_uk_trgm ON public.products USING GIN ((coalesce("name_uk", '')) gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_products_name_ru_trgm ON public.products USING GIN ((coalesce("name_ru", '')) gin_trgm_ops);

CREATE TABLE IF NOT EXISTS "product_variants" (
  "id" serial NOT NULL,
  "product_id" integer NOT NULL REFERENCES "products"("id") ON DELETE CASCADE,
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

CREATE INDEX IF NOT EXISTS product_variants_product_id_idx ON public.product_variants USING btree (product_id);

CREATE TABLE IF NOT EXISTS "admin_logs" (
  "id" serial NOT NULL,
  "user_id" text,
  "user_name" varchar(255),
  "user_email" varchar(255),
  "action" varchar(30) NOT NULL,
  "entity" varchar(50) NOT NULL,
  "entity_id" varchar(100),
  "details" text,
  "ip" varchar(100),
  "created_at" timestamptz DEFAULT now(),
  PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS admin_logs_created_at_idx ON public.admin_logs USING btree (created_at DESC);
CREATE INDEX IF NOT EXISTS admin_logs_entity_idx ON public.admin_logs USING btree (entity);

CREATE TABLE IF NOT EXISTS "modal_ads" (
  "id" serial NOT NULL,
  "name" varchar(255) NOT NULL,
  "title" varchar(255) NOT NULL,
  "body" text,
  "image_url" varchar(500),
  "button_text" varchar(120),
  "button_url" varchar(500),
  "button_color" varchar(20) DEFAULT '' NOT NULL,
  "target_pages" jsonb DEFAULT '["all"]'::jsonb NOT NULL,
  "trigger_type" varchar(20) DEFAULT 'delay'::character varying NOT NULL,
  "trigger_value" integer DEFAULT 5 NOT NULL,
  "frequency" varchar(20) DEFAULT 'session'::character varying NOT NULL,
  "frequency_days" integer DEFAULT 7 NOT NULL,
  "size" varchar(20) DEFAULT 'medium'::character varying NOT NULL,
  "theme" varchar(20) DEFAULT 'classic'::character varying NOT NULL,
  "starts_at" timestamptz DEFAULT now() NOT NULL,
  "ends_at" timestamptz,
  "is_active" boolean DEFAULT true NOT NULL,
  "views_count" integer DEFAULT 0 NOT NULL,
  "clicks_count" integer DEFAULT 0 NOT NULL,
  "closes_count" integer DEFAULT 0 NOT NULL,
  "created_at" timestamptz DEFAULT now(),
  "updated_at" timestamptz DEFAULT now(),
  PRIMARY KEY ("id")
);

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
  created_at timestamptz NOT NULL DEFAULT now(),
  game varchar(32) NOT NULL DEFAULT 'wheel'
);
CREATE INDEX IF NOT EXISTS wheel_spins_visitor_idx ON wheel_spins (visitor_hash, created_at DESC);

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

-- Праздничные эффекты и игры: 'effects' — оформление витрины, остальные строки — игры.
CREATE TABLE IF NOT EXISTS festive_settings (
  id varchar(32) PRIMARY KEY,
  config jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "promotion_usages" (
  "id" serial NOT NULL,
  "promotion_id" integer NOT NULL,
  "order_reference" varchar(100),
  "order_amount" numeric(12,2) DEFAULT 0 NOT NULL,
  "discount_amount" numeric(12,2) DEFAULT 0 NOT NULL,
  "created_at" timestamptz DEFAULT now(),
  PRIMARY KEY ("id")
);


CREATE TABLE IF NOT EXISTS "promotions" (
  "id" serial NOT NULL,
  "type" varchar(20) DEFAULT 'promocode'::character varying NOT NULL,
  "name" varchar(255) NOT NULL,
  "discount_type" varchar(20) DEFAULT 'percentage'::character varying NOT NULL,
  "discount_value" numeric(12,2) DEFAULT 0 NOT NULL,
  "promo_code" varchar(80),
  "target_type" varchar(20) DEFAULT 'all'::character varying NOT NULL,
  "target_group_ids" jsonb DEFAULT '[]'::jsonb NOT NULL,
  "target_product_ids" jsonb DEFAULT '[]'::jsonb NOT NULL,
  "usage_limit" integer,
  "min_order_amount" numeric(12,2),
  "no_stacking" boolean DEFAULT false NOT NULL,
  "exclude_wholesale" boolean DEFAULT false NOT NULL,
  "starts_at" timestamptz DEFAULT now() NOT NULL,
  "ends_at" timestamptz,
  "is_active" boolean DEFAULT true NOT NULL,
  "used_count" integer DEFAULT 0 NOT NULL,
  "total_orders_amount" numeric(14,2) DEFAULT 0 NOT NULL,
  "total_discount_amount" numeric(14,2) DEFAULT 0 NOT NULL,
  "created_at" timestamptz DEFAULT now(),
  "updated_at" timestamptz DEFAULT now(),
  PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS promotions_promo_code_unique
  ON promotions (UPPER(promo_code))
  WHERE type = 'promocode' AND promo_code IS NOT NULL AND btrim(promo_code) <> '';


CREATE TABLE IF NOT EXISTS "roles" (
  "id" serial NOT NULL,
  "code" varchar(40) NOT NULL,
  "name" varchar(120) NOT NULL,
  "description" text,
  "permissions" jsonb DEFAULT '[]'::jsonb NOT NULL,
  "is_system" boolean DEFAULT false NOT NULL,
  "created_at" timestamptz DEFAULT now(),
  "updated_at" timestamptz DEFAULT now(),
  PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS roles_code_key ON public.roles USING btree (code);

CREATE TABLE IF NOT EXISTS "session" (
  "id" text NOT NULL,
  "expiresAt" timestamptz NOT NULL,
  "token" text NOT NULL,
  "createdAt" timestamptz DEFAULT now() NOT NULL,
  "updatedAt" timestamptz DEFAULT now() NOT NULL,
  "ipAddress" text,
  "userAgent" text,
  "userId" text NOT NULL,
  PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS session_token_key ON public.session USING btree (token);

CREATE TABLE IF NOT EXISTS "site_groups" (
  "id" serial NOT NULL,
  "name_uk" varchar(255) NOT NULL,
  "name_ru" varchar(255) NOT NULL,
  "slug" varchar(255) NOT NULL,
  "is_active" boolean DEFAULT true,
  "sort_order" integer DEFAULT 0,
  "created_at" timestamptz DEFAULT now(),
  "updated_at" timestamptz DEFAULT now(),
  PRIMARY KEY ("id")
);


CREATE TABLE IF NOT EXISTS "store_settings" (
  "id" integer DEFAULT 1 NOT NULL,
  "store_name" varchar(255) DEFAULT 'Мій магазин'::character varying NOT NULL,
  "store_description" text,
  "logo_url" varchar(500),
  "favicon_url" varchar(500),
  "open_cart_after_add" boolean DEFAULT true NOT NULL,
  "storefront_cache_enabled" boolean DEFAULT false NOT NULL,
  "default_locale" varchar(5) DEFAULT 'uk'::character varying NOT NULL,
  "locale_prompt_mode" varchar(20) DEFAULT 'browser'::character varying NOT NULL,
  "active_template" varchar(30) DEFAULT 'classic'::character varying NOT NULL,
  "admin_theme" varchar(20) DEFAULT 'teal'::character varying NOT NULL,
  "social" jsonb DEFAULT '{"viber": {"url": "", "enabled": false}, "tiktok": {"url": "", "enabled": false}, "telegram": {"url": "", "enabled": false}, "instagram": {"url": "", "enabled": false}}'::jsonb NOT NULL,
  "google_ads" jsonb DEFAULT '{"enabled": false, "conversionId": "", "conversionLabel": ""}'::jsonb NOT NULL,
  "merchant_feed" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "email_settings" jsonb DEFAULT '{"enabled": false, "fromName": "", "provider": "gmail", "smtpHost": "", "smtpPort": "587", "smtpUser": "", "fromEmail": "", "smtpPassword": "", "dkimSelector": "", "dkimPrivateKey": ""}'::jsonb NOT NULL,
  "contact" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "seo" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "notifications" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "google_auth" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "home_hero" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "home_benefits" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "ads_spend" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "updated_at" timestamptz DEFAULT now(),
  PRIMARY KEY ("id")
);


CREATE TABLE IF NOT EXISTS "user" (
  "id" text NOT NULL,
  "name" text NOT NULL,
  "email" text NOT NULL,
  "emailVerified" boolean DEFAULT false NOT NULL,
  "image" text,
  "role" text DEFAULT 'manager'::text NOT NULL,
  "is_active" boolean DEFAULT true NOT NULL,
  "createdAt" timestamptz DEFAULT now() NOT NULL,
  "updatedAt" timestamptz DEFAULT now() NOT NULL,
  "phone" varchar(50),
  "locale" varchar(5) DEFAULT 'uk'::character varying NOT NULL,
  "two_factor_secret" varchar(255),
  "two_factor_enabled" boolean DEFAULT false NOT NULL,
  "two_factor_pending_secret" varchar(255),
  PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS user_email_key ON public."user" USING btree (email);

CREATE TABLE IF NOT EXISTS "verification" (
  "id" text NOT NULL,
  "identifier" text NOT NULL,
  "value" text NOT NULL,
  "expiresAt" timestamptz NOT NULL,
  "createdAt" timestamptz DEFAULT now() NOT NULL,
  "updatedAt" timestamptz DEFAULT now() NOT NULL,
  PRIMARY KEY ("id")
);


CREATE TABLE IF NOT EXISTS "import_tasks" (
  "id" serial NOT NULL,
  "file_name" varchar(255) NOT NULL,
  "source_type" varchar(20) DEFAULT 'local'::character varying NOT NULL,
  "status" varchar(20) DEFAULT 'pending'::character varying,
  "total_items" integer DEFAULT 0,
  "processed_items" integer DEFAULT 0,
  "success_items" integer DEFAULT 0,
  "failed_items" integer DEFAULT 0,
  "error_log" text,
  "started_at" timestamptz,
  "completed_at" timestamptz,
  "created_at" timestamptz DEFAULT now(),
  "updated_at" timestamptz DEFAULT now(),
  "source_url" text,
  "state" jsonb,
  PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "rate_limits" (
  "key" varchar(200) NOT NULL,
  "count" integer DEFAULT 0 NOT NULL,
  "reset_at" timestamptz NOT NULL,
  PRIMARY KEY ("key")
);


-- Storefront customer favorites (wishlist). One row per (user, product).
CREATE TABLE IF NOT EXISTS "user_favorites" (
  "id" serial NOT NULL,
  "user_id" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
  "product_id" integer NOT NULL REFERENCES "products"("id") ON DELETE CASCADE,
  "created_at" timestamptz DEFAULT now() NOT NULL,
  PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS user_favorites_user_product_key
  ON public."user_favorites" USING btree ("user_id", "product_id");
CREATE INDEX IF NOT EXISTS user_favorites_user_idx
  ON public."user_favorites" USING btree ("user_id");


-- Saved delivery addresses for storefront customers.
CREATE TABLE IF NOT EXISTS "user_addresses" (
  "id" serial NOT NULL,
  "user_id" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
  "label" varchar(120),
  "first_name" varchar(150) NOT NULL,
  "last_name" varchar(150),
  "phone" varchar(50) NOT NULL,
  "delivery_method" varchar(30) NOT NULL DEFAULT 'nova_poshta',
  "city" varchar(255),
  "city_ref" varchar(120),
  "branch" varchar(255),
  "branch_type" varchar(20) DEFAULT 'branch',
  "post_index" varchar(20),
  "is_default" boolean DEFAULT false NOT NULL,
  "created_at" timestamptz DEFAULT now() NOT NULL,
  "updated_at" timestamptz DEFAULT now() NOT NULL,
  PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS user_addresses_user_idx
  ON public."user_addresses" USING btree ("user_id");



-- Performance indexes for analytics and order queries
CREATE INDEX IF NOT EXISTS idx_ae_product_type_created ON public.analytics_events (product_id, type, created_at);
CREATE INDEX IF NOT EXISTS idx_ae_type_created ON public.analytics_events (type, created_at);
CREATE INDEX IF NOT EXISTS idx_order_items_product ON public.order_items (product_id);
CREATE INDEX IF NOT EXISTS idx_orders_created ON public.orders (created_at);
CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders (status);
CREATE INDEX IF NOT EXISTS idx_orders_payment_status ON public.orders (payment_status);
CREATE INDEX IF NOT EXISTS idx_orders_user_id ON public.orders (user_id);
CREATE INDEX IF NOT EXISTS idx_orders_customer_id ON public.orders (customer_id);
CREATE INDEX IF NOT EXISTS idx_order_history_order_id ON public.order_history (order_id);
CREATE INDEX IF NOT EXISTS idx_payments_invoice_id ON public.payments (invoice_id);
CREATE INDEX IF NOT EXISTS idx_promotion_usages_promotion_id ON public.promotion_usages (promotion_id);
CREATE INDEX IF NOT EXISTS idx_product_characteristics_product_id ON public.product_characteristics (product_id);
CREATE INDEX IF NOT EXISTS idx_categories_parent_id ON public.categories (parent_id);
CREATE INDEX IF NOT EXISTS idx_products_visible ON public.products (is_visible) WHERE deleted_at IS NULL;

-- Hot storefront paths that were missing an index, causing full table/index
-- scans on category pages and every product page (reviews/questions tabs)
-- once data grows — noticeable on a weak/low-CPU VPS.
CREATE INDEX IF NOT EXISTS idx_product_category_category_id ON public.product_category (category_id);
CREATE INDEX IF NOT EXISTS idx_product_reviews_product_status ON public.product_reviews (product_id, status);
CREATE INDEX IF NOT EXISTS idx_product_reviews_status_created ON public.product_reviews (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_product_questions_product_status ON public.product_questions (product_id, status);
CREATE INDEX IF NOT EXISTS idx_product_questions_status_created ON public.product_questions (status, created_at DESC);

-- Schema drift fixes: columns expected by the Drizzle schema
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS promo_code varchar(80);
ALTER TABLE public.store_settings ADD COLUMN IF NOT EXISTS contact jsonb NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE public.store_settings ADD COLUMN IF NOT EXISTS seo jsonb NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE public.store_settings ADD COLUMN IF NOT EXISTS notifications jsonb NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE public.store_settings ADD COLUMN IF NOT EXISTS home_hero jsonb NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE public.store_settings ADD COLUMN IF NOT EXISTS home_benefits jsonb NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE public.modal_ads ADD COLUMN IF NOT EXISTS button_color varchar(20) NOT NULL DEFAULT '';
ALTER TABLE public.modal_ads ADD COLUMN IF NOT EXISTS theme varchar(20) NOT NULL DEFAULT 'classic';

-- Abandoned carts: visitors who started checkout but never placed the order
CREATE TABLE IF NOT EXISTS "abandoned_carts" (
  "id" serial PRIMARY KEY,
  "token" varchar(64) NOT NULL UNIQUE,
  "customer_name" varchar(255),
  "customer_phone" varchar(50),
  "customer_email" varchar(255),
  "items" jsonb DEFAULT '[]'::jsonb NOT NULL,
  "items_total" numeric(12,2) DEFAULT 0 NOT NULL,
  "items_count" integer DEFAULT 0 NOT NULL,
  "status" varchar(20) DEFAULT 'open'::character varying NOT NULL,
  "reminded_at" timestamptz,
  "recovered_order_number" varchar(100),
  "created_at" timestamptz DEFAULT now(),
  "updated_at" timestamptz DEFAULT now()
);
CREATE INDEX IF NOT EXISTS abandoned_carts_status_idx ON public.abandoned_carts USING btree (status, updated_at DESC);

-- Минимальная сумма заказа: включение/выключение + порог (Настройки → Общие)
ALTER TABLE public.store_settings ADD COLUMN IF NOT EXISTS min_order jsonb NOT NULL DEFAULT '{}'::jsonb;
-- Manual ad spend for the ROAS report (Admin → Campaigns & ROAS), see lib/analytics/roas.ts
ALTER TABLE public.store_settings ADD COLUMN IF NOT EXISTS ads_spend jsonb NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE public.store_settings ADD COLUMN IF NOT EXISTS storefront_cache_enabled boolean NOT NULL DEFAULT false;

-- Реальный URL фискального чека от эквайринга (WayForPay/Monobank), если API
-- шлюза его вернул. NULL — чек заказа показывает нефискальный QR на магазин.
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS receipt_url text;

-- Запоминаем выбор языка витрины по IP посетителя, чтобы не переспрашивать
-- его повторно в другом браузере/устройстве с той же сети (см. app/actions/locale.ts).
-- Осознанное ограничение: IP может быть общим для нескольких людей (офис,
-- семья, мобильный оператор) и меняться при смене сети — это подсказка по
-- умолчанию, а не точная персональная привязка.
CREATE TABLE IF NOT EXISTS "locale_by_ip" (
  "ip" varchar(64) PRIMARY KEY,
  "locale" varchar(5) NOT NULL,
  "updated_at" timestamptz DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.schema_migrations (
  id integer PRIMARY KEY,
  migrate_sql_sha256 varchar(64) NOT NULL,
  applied_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT schema_migrations_single_row CHECK (id = 1)
);

-- ---------- Дополнения из db/migrate.sql ----------
-- Чтобы пустая база по одному schema.sql получала полную схему (совпадение
-- с migrate.sql проверяет tests/schema-complete.test.ts). Всё идемпотентно:
-- db-setup применяет этот файл и к существующим базам, до migrate.sql.
ALTER TABLE analytics_events ADD COLUMN IF NOT EXISTS user_agent text;
ALTER TABLE analytics_events ADD COLUMN IF NOT EXISTS is_bot boolean NOT NULL DEFAULT false;
ALTER TABLE analytics_events ADD COLUMN IF NOT EXISTS country varchar(2);
ALTER TABLE analytics_events ADD COLUMN IF NOT EXISTS region varchar(120);
ALTER TABLE analytics_events ADD COLUMN IF NOT EXISTS city varchar(120);
CREATE INDEX IF NOT EXISTS idx_analytics_events_is_bot ON analytics_events (is_bot);
CREATE INDEX IF NOT EXISTS idx_analytics_events_country ON analytics_events (country);
CREATE INDEX IF NOT EXISTS idx_analytics_events_region ON analytics_events (region);
ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "idempotency_key" varchar(64);
ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "locale" varchar(5);
ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "guest_access_token_hash" varchar(64);
ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "fiscal_receipt_id" varchar(64);
ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "fiscal_status" varchar(20);
ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "fiscal_code" varchar(64);
ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "fiscal_url" varchar(500);
ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "fiscal_attempts" integer DEFAULT 0 NOT NULL;
ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "fiscal_retry_at" timestamptz;
CREATE INDEX IF NOT EXISTS "idx_orders_fiscal_retry" ON "orders" ("fiscal_retry_at") WHERE "fiscal_retry_at" IS NOT NULL;
ALTER TABLE pages ADD COLUMN IF NOT EXISTS show_in_footer boolean NOT NULL DEFAULT false;
ALTER TABLE "payments" ADD COLUMN IF NOT EXISTS "pending_refund_amount" numeric(12, 2) NOT NULL DEFAULT '0';
ALTER TABLE "payments" ADD COLUMN IF NOT EXISTS "pending_refund_at" timestamp with time zone;
ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "feed_title_uk" varchar(150);
ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "feed_title_ru" varchar(150);
ALTER TABLE "store_settings" ADD COLUMN IF NOT EXISTS "prom" jsonb DEFAULT '{}'::jsonb NOT NULL;
ALTER TABLE store_settings ADD COLUMN IF NOT EXISTS session_binding_enabled boolean NOT NULL DEFAULT true;
ALTER TABLE "store_settings" ADD COLUMN IF NOT EXISTS "storage" jsonb DEFAULT '{}'::jsonb NOT NULL;
ALTER TABLE "store_settings" ADD COLUMN IF NOT EXISTS "checkbox" jsonb DEFAULT '{}'::jsonb NOT NULL;
ALTER TABLE "store_settings" ADD COLUMN IF NOT EXISTS "require_staff_2fa" boolean DEFAULT false NOT NULL;
ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "two_factor_last_step" bigint;
ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "two_factor_recovery_codes" jsonb DEFAULT '[]'::jsonb NOT NULL;
ALTER TABLE "modal_ads" ALTER COLUMN "is_active" SET DEFAULT false;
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
CREATE TABLE IF NOT EXISTS geo_cache (
  ip_hash varchar(64) PRIMARY KEY,
  country varchar(2),
  region varchar(120),
  city varchar(120),
  resolved_at timestamptz NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS cron_jobs (
  id text PRIMARY KEY,
  enabled boolean NOT NULL DEFAULT true,
  last_run_at timestamptz,
  last_status text,
  last_error text,
  updated_at timestamptz NOT NULL DEFAULT NOW()
);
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
CREATE TABLE IF NOT EXISTS "media_library" (
  "id" serial PRIMARY KEY,
  "url" varchar(500) NOT NULL UNIQUE,
  "alt_uk" varchar(500) NOT NULL DEFAULT '',
  "alt_ru" varchar(500) NOT NULL DEFAULT '',
  "created_at" timestamptz DEFAULT now()
);

-- На старой базе здесь могут быть дубли. Их чистит migrate.sql, который идёт
-- следом и сам создаёт индекс, поэтому нарушение уникальности не ошибка.
DO $$ BEGIN
  CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_idempotency_key ON orders (idempotency_key) WHERE idempotency_key IS NOT NULL;
EXCEPTION WHEN unique_violation THEN NULL;
END $$;
DO $$ BEGIN
  CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_tracking_number ON public.orders (tracking_number);
EXCEPTION WHEN unique_violation THEN NULL;
END $$;
DO $$ BEGIN
  CREATE UNIQUE INDEX IF NOT EXISTS idx_categories_slug ON public.categories (slug);
EXCEPTION WHEN unique_violation THEN NULL;
END $$;
DO $$ BEGIN
  CREATE UNIQUE INDEX IF NOT EXISTS idx_product_groups_slug ON public.product_groups (slug);
EXCEPTION WHEN unique_violation THEN NULL;
END $$;
DO $$ BEGIN
  CREATE UNIQUE INDEX IF NOT EXISTS idx_user_addresses_one_default_per_user
  ON "user_addresses" (user_id) WHERE is_default;
EXCEPTION WHEN unique_violation THEN NULL;
END $$;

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

-- IP blacklist: auto-bans for attack attempts (10 minutes by default,
-- extended on repeat) and manual bans from the admin center
-- (banned_until NULL = permanent). Enforced in proxy.ts via
-- lib/security/ip-bans.ts.
CREATE TABLE IF NOT EXISTS "ip_bans" (
  "id" serial NOT NULL,
  "ip" varchar(64) NOT NULL,
  "reason" varchar(200) NOT NULL DEFAULT '',
  "source" varchar(16) NOT NULL DEFAULT 'auto',
  "banned_until" timestamptz,
  "created_at" timestamptz DEFAULT now() NOT NULL,
  "created_by" text,
  "hits" integer DEFAULT 0 NOT NULL,
  PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS ip_bans_ip_key ON public."ip_bans" USING btree ("ip");

-- Auto-ban switch and duration (single row, id = 1).
CREATE TABLE IF NOT EXISTS "ip_ban_settings" (
  "id" integer PRIMARY KEY DEFAULT 1 CHECK ("id" = 1),
  "auto_ban_enabled" boolean NOT NULL DEFAULT true,
  "auto_ban_minutes" integer NOT NULL DEFAULT 10,
  "alerts_enabled" boolean NOT NULL DEFAULT true,
  "bot_limit_enabled" boolean NOT NULL DEFAULT true,
  "bot_limit_per_minute" integer NOT NULL DEFAULT 120,
  "updated_at" timestamptz NOT NULL DEFAULT now()
);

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
  created_at timestamptz NOT NULL DEFAULT now(),
  -- Сотрудник, с правами которого работает бот; пусто = только чат.
  user_id text REFERENCES "user"(id) ON DELETE CASCADE,
  prefs jsonb NOT NULL DEFAULT '{}'::jsonb,
  pending jsonb,
  report_on date,
  link_until timestamptz
);
-- An old table gets the column here: the index below cannot wait for migrate.sql.
ALTER TABLE chat_operators ADD COLUMN IF NOT EXISTS user_id text REFERENCES "user"(id) ON DELETE CASCADE;
CREATE UNIQUE INDEX IF NOT EXISTS chat_operators_user_key ON chat_operators (user_id);

-- Какое сообщение бота к какому диалогу относится: оператор отвечает на него.
CREATE TABLE IF NOT EXISTS chat_telegram_messages (
  telegram_chat_id varchar(32) NOT NULL,
  message_id bigint NOT NULL,
  thread_id integer NOT NULL REFERENCES chat_threads(id) ON DELETE CASCADE,
  PRIMARY KEY (telegram_chat_id, message_id)
);
CREATE INDEX IF NOT EXISTS idx_chat_telegram_thread ON chat_telegram_messages (thread_id);
