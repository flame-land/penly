-- Store the authoritative collection stats and each player's selected pen.
ALTER TABLE pens ADD COLUMN mass DOUBLE PRECISION NOT NULL DEFAULT 1
  CHECK (mass BETWEEN 0.5 AND 2.5);
ALTER TABLE pens ADD COLUMN power DOUBLE PRECISION NOT NULL DEFAULT 3.2
  CHECK (power BETWEEN 2.0 AND 4.5);

UPDATE pens SET mass = CASE pen_id
  WHEN 'crystal-ballpoint' THEN 1.0 WHEN 'fountain-pen' THEN 1.2
  WHEN 'gel-click-pen' THEN 1.0 WHEN 'highlighter' THEN 1.4
  WHEN 'mechanical-pencil' THEN 0.7 WHEN 'permanent-marker' THEN 1.6
  WHEN 'clear-demonstrator' THEN 1.0 WHEN 'wooden-pencil' THEN 0.85
  WHEN 'pocket-ballpoint' THEN 0.9 WHEN 'carbon-fiber' THEN 1.05
  WHEN 'soft-grip-gel' THEN 0.95 WHEN 'vintage-rollerball' THEN 1.1
  WHEN 'twin-marker' THEN 1.25 WHEN 'multi-color-clicker' THEN 1.15
  WHEN 'slim-needlepoint' THEN 0.8 WHEN 'chunky-paint-marker' THEN 1.35
  WHEN 'twist-mechanic' THEN 1.0 WHEN 'glass-dip-pen' THEN 0.9
  WHEN 'brass-executive' THEN 1.2 WHEN 'neon-tube' THEN 0.95
  WHEN 'calligraphy-fountain' THEN 1.15 WHEN 'camo-field-pen' THEN 1.1
  WHEN 'prism-roller' THEN 1.0 WHEN 'tactical-stylus' THEN 1.05
  ELSE 1.0 END,
power = CASE pen_id
  WHEN 'crystal-ballpoint' THEN 3.2 WHEN 'fountain-pen' THEN 3.0
  WHEN 'gel-click-pen' THEN 3.4 WHEN 'highlighter' THEN 2.7
  WHEN 'mechanical-pencil' THEN 3.9 WHEN 'permanent-marker' THEN 2.6
  WHEN 'clear-demonstrator' THEN 3.2 WHEN 'wooden-pencil' THEN 3.1
  WHEN 'pocket-ballpoint' THEN 3.3 WHEN 'carbon-fiber' THEN 3.25
  WHEN 'soft-grip-gel' THEN 3.35 WHEN 'vintage-rollerball' THEN 3.05
  WHEN 'twin-marker' THEN 2.95 WHEN 'multi-color-clicker' THEN 3.05
  WHEN 'slim-needlepoint' THEN 3.4 WHEN 'chunky-paint-marker' THEN 2.9
  WHEN 'twist-mechanic' THEN 3.25 WHEN 'glass-dip-pen' THEN 3.15
  WHEN 'brass-executive' THEN 3.1 WHEN 'neon-tube' THEN 3.3
  WHEN 'calligraphy-fountain' THEN 3.15 WHEN 'camo-field-pen' THEN 3.2
  WHEN 'prism-roller' THEN 3.25 WHEN 'tactical-stylus' THEN 3.25
  ELSE 3.2 END;

ALTER TABLE player_profiles
  ADD COLUMN selected_pen_id VARCHAR(64) REFERENCES pens(pen_id) ON DELETE SET NULL;
