# Pen Fight — Parties, Invites and Private Matches

## Implemented server capabilities
The API now supports:
- Create a private duel (2 players) or FFA lobby (3–10 players).
- Generate a cryptographically random invite code; only its SHA-256 hash is stored.
- Join by invite code with capacity and expiry checks.
- Read member-only room snapshots.
- Set your own ready state.
- Host-only mode/capacity changes; all ready flags reset after settings change.
- Host-only start after minimum-player, capacity and all-ready validation.
- Host leave with deterministic host transfer; empty rooms close.
- Rotate the invite code.
- Reconnect an authenticated member to their existing seat.
- Start a server-authoritative match from the lobby and return to the room after completion.

The room API is backed by PostgreSQL migration `003_rooms_and_matchmaking.sql`.

## Party rules
- Private by default; no public room browser.
- Duel requires exactly two players.
- FFA requires at least three and supports up to ten.
- The host cannot mark another member ready, edit match results or award rewards.
- Joining requires a valid, unexpired invite and a verified Pen Fight session.
- A disconnected member keeps their seat; reconnect requires Discord re-authentication and membership validation.

## Not yet implemented
- Lobby UI and in-game invite/share controls.
- Discord-native Activity invite/share surface.
- Host kick, lock/unlock and moderation controls.
- Room expiry cleanup worker.
- Multi-instance shared room event fanout.
- Seamless recovery of an active match after backend process restart.

## Acceptance and security
- Room capacity and global 10-player limit are checked server-side.
- Invite codes are high-entropy and hashed at rest.
- Room and host permissions are checked on each operation.
- Match start is performed under a database transaction and room row lock.
- The match server owns results and rewards.
- No private-message or friends-list permission is requested.

## Deployment note
The API is implemented but requires PostgreSQL migrations, Discord app credentials, HTTPS hosting, an exact origin allowlist and a client lobby UI before users can play private matches in Discord.
