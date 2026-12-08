-- Stable catalog IDs for the 24 regular collection pens.
-- game_data_key must match the corresponding stable key in game-data.js.
INSERT INTO pens (pen_id, display_name, game_data_key, enabled) VALUES
  ('crystal-ballpoint', 'Crystal Ballpoint', 'crystal-ballpoint', TRUE),
  ('fountain-pen', 'Fountain Pen', 'fountain-pen', TRUE),
  ('gel-click-pen', 'Gel Click Pen', 'gel-click-pen', TRUE),
  ('highlighter', 'Highlighter', 'highlighter', TRUE),
  ('mechanical-pencil', 'Mechanical Pencil', 'mechanical-pencil', TRUE),
  ('permanent-marker', 'Permanent Marker', 'permanent-marker', TRUE),
  ('clear-demonstrator', 'Clear Demonstrator', 'clear-demonstrator', TRUE),
  ('wooden-pencil', 'Wooden Pencil', 'wooden-pencil', TRUE),
  ('pocket-ballpoint', 'Pocket Ballpoint', 'pocket-ballpoint', TRUE),
  ('carbon-fiber', 'Carbon Fiber', 'carbon-fiber', TRUE),
  ('soft-grip-gel', 'Soft Grip Gel', 'soft-grip-gel', TRUE),
  ('vintage-rollerball', 'Vintage Rollerball', 'vintage-rollerball', TRUE),
  ('twin-marker', 'Twin Marker', 'twin-marker', TRUE),
  ('multi-color-clicker', 'Multi-Color Clicker', 'multi-color-clicker', TRUE),
  ('slim-needlepoint', 'Slim Needlepoint', 'slim-needlepoint', TRUE),
  ('chunky-paint-marker', 'Chunky Paint Marker', 'chunky-paint-marker', TRUE),
  ('twist-mechanic', 'Twist Mechanic', 'twist-mechanic', TRUE),
  ('glass-dip-pen', 'Glass Dip Pen', 'glass-dip-pen', TRUE),
  ('brass-executive', 'Brass Executive', 'brass-executive', TRUE),
  ('neon-tube', 'Neon Tube', 'neon-tube', TRUE),
  ('calligraphy-fountain', 'Calligraphy Fountain', 'calligraphy-fountain', TRUE),
  ('camo-field-pen', 'Camo Field Pen', 'camo-field-pen', TRUE),
  ('prism-roller', 'Prism Roller', 'prism-roller', TRUE),
  ('tactical-stylus', 'Tactical Stylus', 'tactical-stylus', TRUE)
ON CONFLICT (pen_id) DO UPDATE SET
  display_name = EXCLUDED.display_name,
  game_data_key = EXCLUDED.game_data_key,
  enabled = EXCLUDED.enabled;
