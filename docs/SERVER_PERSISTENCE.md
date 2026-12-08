# Pen Fight — Server-Side Persistence

## Goal

Move player identity, profiles, pen ownership, Ink Coins, match history and future Pen ELO out of browser localStorage and into a server-owned PostgreSQL database.

The current local profile/collection system remains a development fallback. It is not authoritative and must not be merged into a verified online account automatically without an explicit, validated migration policy.

## Database

Initial target: PostgreSQL. The schema migration is stored at `server/migrations/001_initial_schema.sql`.

The database is private to the backend. The browser must never connect directly to PostgreSQL or receive database credentials.

## Data ownership

| Data | Authority | Notes |
|---|---|---|
| Player identity | Backend | Internal UUID mapped to a verified Discord user ID |
| Display name/avatar | Discord identity adapter | Cache only what the UI needs; refresh from verified identity |
| Wins/losses and match history | Backend | Written only from a validated, finalized match |
| Pen ownership | Backend | Unique player/pen pair prevents duplicate ownership |
| Ink Coins | Backend ledger | Every grant/spend is an immutable transaction |
| Pen ELO | Backend | Future competitive rating; not enabled by the first schema |
| Pen catalogue | Versioned game content | Static definitions are not player-owned records |
| Local AI/Pass & Play progress | Device | Remains local until a deliberate account migration exists |

## Schema overview

- `players`: internal player ID and unique verified Discord ID.
- `player_profiles`: display cache and aggregate statistics.
- `pens`: stable pen catalogue IDs and content version.
- `player_pens`: unique ownership records and acquisition source.
- `wallets`: current Ink Coin balance.
- `coin_ledger`: append-only coin transactions with idempotency keys.
- `matches`: server-created match, mode, rules/physics versions and final status.
- `match_players`: seat, score and result for each participant.

The SQL migrations in `server/migrations/` define the pen catalogue seed plus foreign keys, uniqueness and basic range checks. Application-level transactions must still enforce valid match transitions and reward policy.

## Transaction rules

1. A match result is finalized by the match server, not accepted from a client.
2. Finalization runs in one database transaction.
3. A unique match/result key prevents the same match from paying rewards twice.
4. The transaction writes the match result, participant stats, pen unlock (if earned), and coin-ledger entry together.
5. Wallet balance is derived/maintained consistently with the ledger; a client cannot set it directly.
6. A unique `(player_id, pen_id)` constraint prevents duplicate ownership even if two reward requests race.
7. If a player already owns the reward pen, the server applies the documented fallback reward instead of inserting a duplicate.
8. Any failure rolls back the whole reward transaction; no partial win or currency grant is allowed.

## API boundary (planned)

- `GET /v1/me`: return the authenticated player's profile, wallet and owned pen IDs.
- `GET /v1/me/matches`: return paginated recent match history.
- `GET /v1/pens`: return the versioned public pen catalogue.
- Match finalization and reward writes are internal server operations, not public client endpoints.
- No endpoint accepts arbitrary wallet balances, ownership arrays, win counts, ELO values or match outcomes from a client.

Every protected endpoint requires a valid Pen Fight session issued after Discord identity verification.

## Privacy and operational requirements

- Store the verified Discord user ID only as needed for account identity and uniqueness.
- Do not store Discord access tokens in profile tables.
- Never log secrets, authorization codes, session credentials or full database connection strings.
- Use TLS, parameterized queries, least-privilege database credentials and regular backups.
- Define retention/deletion behavior before release. Account deletion must handle foreign-key relationships and legal/operational retention requirements explicitly.
- Do not expose email, IP address, device identifiers or other unnecessary personal data in public profile responses.

## Migration from localStorage

Do not blindly upload `pf_owned`, `pf_coins`, or `pf_profiles` as trusted online data. Those values are user-editable.

If local progress import is ever offered:
- Make it an explicit user choice.
- Treat the imported collection as an unverified claim.
- Apply a clearly documented starter-only or capped migration policy.
- Never import local wins, match history, currency or competitive rating as authoritative.

## Implementation checklist

- [ ] Choose backend hosting and managed PostgreSQL.
- [ ] Apply the SQL migration in a private database.
- [ ] Implement server repository methods with parameterized queries.
- [ ] Add authenticated profile and inventory read endpoints.
- [ ] Add transactional match finalization and idempotent rewards.
- [ ] Add backup/restore and deletion tests.
- [ ] Add integration tests for duplicate grants, concurrent unlocks and rollback.
- [ ] Connect the Activity session from DISCORD_ACTIVITY.md.
- [ ] Switch online profile/inventory reads to the backend; keep local mode isolated.

## Explicit non-claims

This schema is not a running database. No backend API, database instance, migrations, authentication, cloud profile sync or online reward processing is deployed by adding these files.
