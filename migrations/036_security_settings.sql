-- Уведомления о взломе и лимит страниц для ботов (Чёрный список IP).
ALTER TABLE ip_ban_settings ADD COLUMN IF NOT EXISTS alerts_enabled boolean NOT NULL DEFAULT true;
ALTER TABLE ip_ban_settings ADD COLUMN IF NOT EXISTS bot_limit_enabled boolean NOT NULL DEFAULT true;
ALTER TABLE ip_ban_settings ADD COLUMN IF NOT EXISTS bot_limit_per_minute integer NOT NULL DEFAULT 120;
