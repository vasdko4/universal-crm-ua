-- Telegram-бот для сотрудников: строка оператора с user_id действует с правами этого сотрудника.
-- pending: какой ответ бот ждёт; report_on: день последней отправленной сводки.
ALTER TABLE chat_operators ADD COLUMN IF NOT EXISTS user_id text REFERENCES "user"(id) ON DELETE CASCADE;
ALTER TABLE chat_operators ADD COLUMN IF NOT EXISTS prefs jsonb NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE chat_operators ADD COLUMN IF NOT EXISTS pending jsonb;
ALTER TABLE chat_operators ADD COLUMN IF NOT EXISTS report_on date;
ALTER TABLE chat_operators ADD COLUMN IF NOT EXISTS link_until timestamptz;
CREATE UNIQUE INDEX IF NOT EXISTS chat_operators_user_key ON chat_operators (user_id);
