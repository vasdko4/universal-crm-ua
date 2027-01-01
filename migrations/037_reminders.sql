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
