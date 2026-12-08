-- Private rooms, invites, matchmaking queue and reconnect state.
CREATE TABLE rooms (
  id UUID PRIMARY KEY,
  host_player_id UUID NOT NULL REFERENCES players(id),
  mode VARCHAR(8) NOT NULL CHECK (mode IN ('duel','ffa')),
  max_players SMALLINT NOT NULL CHECK (max_players BETWEEN 2 AND 10),
  status VARCHAR(16) NOT NULL CHECK (status IN ('open','locked','in_match','closed')),
  invite_code_hash CHAR(64) NOT NULL UNIQUE,
  active_match_id UUID REFERENCES matches(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL
);
CREATE TABLE room_members (
  room_id UUID NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  player_id UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  seat SMALLINT NOT NULL CHECK (seat BETWEEN 1 AND 10),
  ready BOOLEAN NOT NULL DEFAULT FALSE,
  connected BOOLEAN NOT NULL DEFAULT TRUE,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  disconnected_at TIMESTAMPTZ,
  PRIMARY KEY (room_id, player_id),
  UNIQUE (room_id, seat)
);
CREATE INDEX room_members_player_idx ON room_members(player_id);
CREATE INDEX rooms_expiry_idx ON rooms(expires_at) WHERE status <> 'closed';
CREATE TABLE matchmaking_queue (
  player_id UUID PRIMARY KEY REFERENCES players(id) ON DELETE CASCADE,
  mode VARCHAR(8) NOT NULL CHECK (mode IN ('duel','ffa')),
  queued_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX matchmaking_queue_mode_time_idx ON matchmaking_queue(mode, queued_at);
CREATE TABLE match_runtime_snapshots (
  match_id UUID PRIMARY KEY REFERENCES matches(id) ON DELETE CASCADE,
  snapshot JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
