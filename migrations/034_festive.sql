-- Праздничные эффекты и игры: 'effects' — оформление витрины, остальные строки — игры.
CREATE TABLE IF NOT EXISTS festive_settings (
  id varchar(32) PRIMARY KEY,
  config jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Призы рулетки и игр хранятся вместе; старые строки — рулетка.
ALTER TABLE wheel_spins ADD COLUMN IF NOT EXISTS game varchar(32) NOT NULL DEFAULT 'wheel';
