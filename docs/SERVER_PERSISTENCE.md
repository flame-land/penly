# Pen Fight — Server-Side Persistence

## Implemented backend foundation
The Node API in `server/index.js` connects to PostgreSQL using the `pg` driver. It verifies Discord OAuth identity server-side, maps the Discord user to an internal UUID, initializes a random starter pen, exposes authenticated profile/inventory/match-history reads, and writes match outcomes and Ink Coin ledger entries from the server runtime.

Migrations must be applied in order:
1. `server/migrations/001_initial_schema.sql`
2. `server/migrations/002_seed_pen_catalog.sql`
3. `server/migrations/003_rooms_and_matchmaking.sql`

The service does not run migrations automatically. No production database is provisioned by this repository.

## Data ownership
| Data | Authority | Status |
|---|---|---|
| Discord identity | Discord API + backend OAuth exchange | Implemented in API; credentials/configuration required |
| Internal player UUID | Backend | Implemented |
| Display name/avatar cache | Verified Discord profile | Implemented |
| Starter pen ownership | Backend | Implemented on first authenticated account load |
| Match wins/losses and match history | Server runtime finalization | Implemented for completed online matches |
| Ink Coins | Append-only wallet ledger | +10 for completed match winner; idempotent key |
| Pen catalogue | PostgreSQL seed migration | Implemented |
| Pen ELO / Ink Level progression | Backend | Schema only; rating/progression policy not implemented |
| Selected pen synchronization | Backend | Not implemented; online runtime currently uses neutral baseline stats |

## Implemented endpoints
- `POST /api/discord/token`: exchange Activity authorization code, fetch Discord `/users/@me`, create/load internal player, return short-lived signed Pen Fight session.
- `GET /v1/me`: authenticated profile, Ink Coin balance and owned pen IDs.
- `GET /v1/me/matches`: recent match history.
- `GET /v1/pens`: enabled pen catalogue.
- Room and matchmaking endpoints are documented in `BACKEND_DEPLOYMENT.md`.

## Transaction and security rules
- Match finalization updates only a match still marked active.
- Participant results and profile totals are written in a database transaction.
- Winner coin grants use a unique idempotency key in `wallet_ledger`.
- Starter ownership uses the unique player/pen key to prevent duplicates.
- Client-supplied identity, score, winner, wallet balance and inventory are never accepted as authority.
- PostgreSQL credentials remain server-side; all SQL is parameterized.
- Session tokens are HMAC-signed, expire, and are not stored in localStorage.
- The browser never receives database credentials or the Discord client secret.

## Local progress migration
The existing `pf_owned`, `pf_coins` and `pf_profiles` localStorage values remain untrusted. They are not automatically imported into cloud accounts.

## Deployment and operations still required
- Provision PostgreSQL and apply the three migrations.
- Configure `DATABASE_URL`, `SESSION_SIGNING_KEY`, Discord credentials and exact allowed origins.
- Configure managed backups and test restoration.
- Add shared rate limiting and distributed WebSocket fanout before multi-instance scaling.
- Add retention/deletion workflow, monitoring and alerts.
- Complete security review and concurrency/integration tests.

## Explicit non-claims
The API code and SQL schema are committed, but no cloud database, backend deployment, Discord application, backup system or production account migration has been provisioned or certified.
