-- Preserve the pen and balance values used when each match began.
ALTER TABLE match_players
  ADD COLUMN pen_id VARCHAR(64) REFERENCES pens(pen_id) ON DELETE SET NULL,
  ADD COLUMN pen_mass DOUBLE PRECISION CHECK (pen_mass IS NULL OR pen_mass BETWEEN 0.5 AND 2.5),
  ADD COLUMN pen_power DOUBLE PRECISION CHECK (pen_power IS NULL OR pen_power BETWEEN 2.0 AND 4.5);
