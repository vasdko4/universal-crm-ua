-- Закрытие пунктов аудита 2026-12-30: 2FA, автоповтор чеков, IP посетителей.
-- Идемпотентно, данные заказов и товаров не трогает.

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
