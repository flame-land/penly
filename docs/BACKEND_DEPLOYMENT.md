# Backend Deployment

## Runtime
- Node.js 20+
- PostgreSQL 14+
- WebSocket support on the public API origin
- One application process for the current in-memory authoritative match runtime

## Environment
Required server-only variables:
- `DATABASE_URL`: private PostgreSQL connection string.
- `SESSION_SIGNING_KEY`: random secret of at least 32 characters.
- `DISCORD_CLIENT_ID`: Discord application ID.
- `DISCORD_CLIENT_SECRET`: Discord application secret.
- `ALLOWED_ORIGINS`: comma-separated exact HTTPS origins for the Activity client.
Optional:
- `PORT` (default 3000)
- `DISCORD_REDIRECT_URI` (default `https://127.0.0.1`)
- `SESSION_TTL_SECONDS` (default 7200)
- `ROOM_TTL_SECONDS` (default 21600)
- `PUBLIC_API_ORIGIN` (used to construct invite/share links in future clients)

Never commit secrets or put them in browser configuration.

## Database setup
Apply migrations in order:
1. `server/migrations/001_initial_schema.sql`
2. `server/migrations/002_seed_pen_catalog.sql`
3. `server/migrations/003_rooms_and_matchmaking.sql`
4. `server/migrations/004_account_deletion.sql`
5. `server/migrations/005_selected_pen_stats.sql`
6. `server/migrations/006_match_pen_snapshots.sql`

The service does not automatically run schema migrations at boot. Run `npm run migrate` before starting the API. The runner applies ordered SQL files under `server/migrations/`, records SHA-256 checksums in `schema_migrations`, serializes concurrent migration attempts with a PostgreSQL advisory lock, and refuses edits to already-applied migrations.

## API surface
- `POST /api/discord/token`: exchange Activity authorization code, verify Discord user identity, create/load internal player, return short-lived Pen Fight session.
- `GET /v1/me`: authenticated profile, wallet ledger balance, owned pens and selected pen.
- `POST /v1/me/pen`: select an already-owned pen; server validates ownership.
- `GET /v1/pens`: public catalogue including server-owned mass/power values.
- `POST /v1/me/delete`: delete the authenticated account and its personal data; blocked while the player is in an active match.
- `GET /v1/pens`: public enabled pen catalogue.
- `POST /v1/rooms`: create private room and one-time invite code.
- `POST /v1/rooms/join`: join with invite code.
- `GET /v1/rooms/:id`: member-only room snapshot.
- `POST /v1/rooms/:id/ready`: update own ready state.
- `POST /v1/rooms/:id/settings`: host-only mode/capacity update.
- `POST /v1/rooms/:id/invite/rotate`: host rotates invite code.
- `POST /v1/rooms/:id/start`: host starts when player count and ready checks pass.
- `POST /v1/rooms/:id/leave`: leave lobby and transfer host deterministically.
- `POST /v1/matchmaking/join`, `POST /v1/matchmaking/leave`: public duel/FFA queue.
- WebSocket `/ws`: authenticate with the first `auth` message, then subscribe to rooms/matches and send bounded `match.input` intents. Matchmaking clients receive `match.found`; private-room subscribers receive `room.match_started`.

## Match authority
The server owns turn order, pen state, collision simulation, knockout outcomes, score, match completion and rewards. Clients submit only a flick intent (`offset`, `dx`, `dz`); they cannot submit positions, scores or a winner. The server uses the extracted physics module and the same movement/collision constants. Each match snapshots the player's selected pen ID and its server-owned mass/power values. Clients cannot submit or override these stats.

## Reconnection and process model
A reconnecting player authenticates again through Discord and subscribes to the room/match. The server restores the same seat and sends a fresh snapshot. Disconnected seats are reserved for 30 seconds; after that, the authoritative runtime eliminates that disconnected pen. The live runtime is process-local; a full authoritative snapshot is written to PostgreSQL approximately once per second while a shot is moving. On restart, the service restores the latest valid snapshot and places connected players into a fresh 30-second reconnect grace window. Matches without a usable snapshot are safely aborted and their rooms reopened. This can roll state back by up to roughly one second. Multi-instance WebSocket fanout and shared runtime coordination are not implemented.

## Security controls
- Exact origin allowlist; no wildcard CORS.
- HMAC-signed, expiring application sessions.
- Discord identity fetched from Discord's API; client-supplied user IDs are ignored.
- Parameterized SQL, transaction boundaries and server-side ownership checks.
- High-entropy invite codes stored as SHA-256 hashes.
- In-memory request rate limits; production multi-instance deployments need shared rate limiting.
- WebSocket auth as first message; no session token in URL/query string.
- Input bounds, turn ownership and server-only physics.
- Never trust client-provided match results or rewards.

## Client integration boundary

The UI-facing `PEN_GAME_ONLINE.initialize()` calls the Discord/platform bootstrap, obtains the authenticated internal player ID and pen catalogue, and attaches the online client to the 3D renderer. It exposes `queue("duel"|"ffa")`, `createParty(settings)`, `joinParty(inviteCode)`, `subscribeRoom(roomId)`, `setReady(roomId, ready)`, `startParty(roomId)`, and `leaveParty(roomId)`. The renderer consumes authoritative 2–10-player snapshots and sends bounded flick intents; it does not run local physics during online matches. The existing local modes remain unchanged. This is a renderer/platform integration layer, not a finished lobby or menu UI.

## Operations and release blockers
- Configure managed PostgreSQL backups and test restore.
- Add shared rate limiting, distributed WebSocket fanout, metrics, alerts and log redaction.
- Run external security review and dependency audit.
- Configure the Discord Activity URL mapping and HTTPS hosting.
- Validate 2–10 player load, low-end mobile frame pacing, browser/device matrix and mobile Discord Activity.
- The service code and schema are committed, but no cloud service, database or Discord application has been provisioned by this repository change.
