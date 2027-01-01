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
