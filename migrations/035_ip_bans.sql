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
