-- Свои шаблоны, сохранённые в конструкторе.
CREATE TABLE IF NOT EXISTS design_templates (
  id serial PRIMARY KEY,
  name varchar(80) NOT NULL,
  config jsonb NOT NULL DEFAULT '{}'::jsonb,
  author varchar(120),
  updated_at timestamptz NOT NULL DEFAULT now()
);
