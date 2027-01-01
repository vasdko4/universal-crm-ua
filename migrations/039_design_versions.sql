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
