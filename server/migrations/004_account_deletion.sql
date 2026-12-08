-- Support full player-data deletion while preserving other participants' match records.
ALTER TABLE matches DROP CONSTRAINT IF EXISTS matches_winner_player_id_fkey;
ALTER TABLE matches ADD CONSTRAINT matches_winner_player_id_fkey
  FOREIGN KEY (winner_player_id) REFERENCES players(id) ON DELETE SET NULL;

ALTER TABLE match_players DROP CONSTRAINT IF EXISTS match_players_player_id_fkey;
ALTER TABLE match_players ADD CONSTRAINT match_players_player_id_fkey
  FOREIGN KEY (player_id) REFERENCES players(id) ON DELETE CASCADE;
