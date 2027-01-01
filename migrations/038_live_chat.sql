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
