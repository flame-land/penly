-- Stable catalog IDs for the 24 regular collection pens.
-- game_data_key currently maps to the exact CH[].n value in game-data.js.
-- Add explicit stable IDs to game-data.js before renaming any display names.
INSERT INTO pens (pen_id, display_name, game_data_key, enabled) VALUES
  ('crystal-ballpoint', 'Crystal Ballpoint', 'Crystal Ballpoint', TRUE),
  ('fountain-pen', 'Fountain Pen', 'Fountain Pen', TRUE),
  ('gel-click-pen', 'Gel Click Pen', 'Gel Click Pen', TRUE),
  ('highlighter', 'Highlighter', 'Highlighter', TRUE),
  ('mechanical-pencil', 'Mechanical Pencil', 'Mechanical Pencil', TRUE),
  ('permanent-marker', 'Permanent Marker', 'Permanent Marker', TRUE),
  ('clear-demonstrator', 'Clear Demonstrator', 'Clear Demonstrator', TRUE),
  ('wooden-pencil', 'Wooden Pencil', 'Wooden Pencil', TRUE),
  ('pocket-ballpoint', 'Pocket Ballpoint', 'Pocket Ballpoint', TRUE),
  ('carbon-fiber', 'Carbon Fiber', 'Carbon Fiber', TRUE),
  ('soft-grip-gel', 'Soft Grip Gel', 'Soft Grip Gel', TRUE),
  ('vintage-rollerball', 'Vintage Rollerball', 'Vintage Rollerball', TRUE),
  ('twin-marker', 'Twin Marker', 'Twin Marker', TRUE),
  ('multi-color-clicker', 'Multi-Color Clicker', 'Multi-Color Clicker', TRUE),
  ('slim-needlepoint', 'Slim Needlepoint', 'Slim Needlepoint', TRUE),
  ('chunky-paint-marker', 'Chunky Paint Marker', 'Chunky Paint Marker', TRUE),
  ('twist-mechanic', 'Twist Mechanic', 'Twist Mechanic', TRUE),
  ('glass-dip-pen', 'Glass Dip Pen', 'Glass Dip Pen', TRUE),
  ('brass-executive', 'Brass Executive', 'Brass Executive', TRUE),
  ('neon-tube', 'Neon Tube', 'Neon Tube', TRUE),
  ('calligraphy-fountain', 'Calligraphy Fountain', 'Calligraphy Fountain', TRUE),
  ('camo-field-pen', 'Camo Field Pen', 'Camo Field Pen', TRUE),
  ('prism-roller', 'Prism Roller', 'Prism Roller', TRUE),
  ('tactical-stylus', 'Tactical Stylus', 'Tactical Stylus', TRUE)
ON CONFLICT (pen_id) DO UPDATE SET
  display_name = EXCLUDED.display_name,
  game_data_key = EXCLUDED.game_data_key,
  enabled = EXCLUDED.enabled;
