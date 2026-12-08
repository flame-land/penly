-- Pen Fight PostgreSQL schema, migration 001.
-- Apply only to a new/private PostgreSQL database using a migration runner.

CREATE TABLE players (
  id UUID PRIMARY KEY,
  discord_user_id TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE player_profiles (
  player_id UUID PRIMARY KEY REFERENCES players(id) ON DELETE CASCADE,
  display_name TEXT NOT NULL,
  avatar_url TEXT,
  matches_played INTEGER NOT NULL DEFAULT 0 CHECK (matches_played >= 0),
  wins INTEGER NOT NULL DEFAULT 0 CHECK (wins >= 0),
  losses INTEGER NOT NULL DEFAULT 0 CHECK (losses >= 0),
  round_wins INTEGER NOT NULL DEFAULT 0 CHECK (round_wins >= 0),
  round_losses INTEGER NOT NULL DEFAULT 0 CHECK (round_losses >= 0),
  current_win_streak INTEGER NOT NULL DEFAULT 0 CHECK (current_win_streak >= 0),
  best_win_streak INTEGER NOT NULL DEFAULT 0 CHECK (best_win_streak >= current_win_streak),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE pens (
  id TEXT PRIMARY KEY,
  display_name TEXT NOT NULL,
  content_version INTEGER NOT NULL CHECK (content_version > 0),
  enabled BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE player_pens (
  player_id UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  pen_id TEXT NOT NULL REFERENCES pens(id),
  acquired_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  acquisition_source TEXT NOT NULL CHECK (
    acquisition_source IN ('starter', 'match_reward', 'event', 'admin_migration')
  ),
  PRIMARY KEY (player_id, pen_id)
);

CREATE TABLE wallets (
  player_id UUID PRIMARY KEY REFERENCES players(id) ON DELETE CASCADE,
  ink_coins BIGINT NOT NULL DEFAULT 0 CHECK (ink_coins >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE matches (
  id UUID PRIMARY KEY,
  mode TEXT NOT NULL CHECK (mode IN ('private_1v1', 'private_ffa', 'ranked_1v1', 'ranked_ffa')),
  status TEXT NOT NULL CHECK (status IN ('created', 'active', 'completed', 'cancelled')),
  protocol_version INTEGER NOT NULL CHECK (protocol_version > 0),
  ruleset_version INTEGER NOT NULL CHECK (ruleset_version > 0),
  physics_version INTEGER NOT NULL CHECK (physics_version > 0),
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  result_key TEXT UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (
    (status = 'completed' AND completed_at IS NOT NULL AND result_key IS NOT NULL)
    OR status <> 'completed'
  )
);

CREATE TABLE match_players (
  match_id UUID NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  player_id UUID NOT NULL REFERENCES players(id),
  seat SMALLINT NOT NULL CHECK (seat BETWEEN 1 AND 10),
  score_for INTEGER NOT NULL DEFAULT 0 CHECK (score_for >= 0),
  score_against INTEGER NOT NULL DEFAULT 0 CHECK (score_against >= 0),
  result TEXT CHECK (result IN ('win', 'loss', 'draw', 'abandoned')),
  pen_id TEXT REFERENCES pens(id),
  PRIMARY KEY (match_id, player_id),
  UNIQUE (match_id, seat)
);

CREATE INDEX match_players_player_recent
  ON match_players (player_id, match_id);

CREATE TABLE coin_ledger (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  player_id UUID NOT NULL REFERENCES players(id),
  amount BIGINT NOT NULL CHECK (amount <> 0),
  reason TEXT NOT NULL CHECK (
    reason IN ('match_win', 'collection_complete', 'duplicate_conversion', 'admin_adjustment', 'spend')
  ),
  idempotency_key TEXT NOT NULL UNIQUE,
  match_id UUID REFERENCES matches(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX coin_ledger_player_recent
  ON coin_ledger (player_id, created_at DESC);

-- Seed the 24 stable catalogue IDs in a separate content-versioned seed migration.
-- Do not generate player ownership or balances from client localStorage.
