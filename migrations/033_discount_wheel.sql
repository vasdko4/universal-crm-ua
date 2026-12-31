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
