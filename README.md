# Penly — Pen Fight

Penly is a 3D pen-flick game with local play and an online foundation for Discord Activities, private parties, matchmaking and 2–10-player matches.

## Current architecture

- Local two-player game modes retain the original physics.
- Online matches use the server-authoritative physics runtime.
- Player identity is verified through Discord OAuth; the backend issues its own signed session.
- Player profiles, owned pens, selected pen, match history and Ink Coins are stored in PostgreSQL.
- Online matches snapshot each player's selected pen and balance stats at match start.
- The 3D renderer consumes online snapshots and sends flick intents; final lobby/menu UI is intentionally left for the UI design pass.

## Backend setup

Requirements: Node.js 20+ and PostgreSQL 14+.

1. Copy `.env.example` to `.env` and fill in server-side values.
2. Create a private PostgreSQL database and set `DATABASE_URL`.
3. Set `SESSION_SIGNING_KEY` to a random secret of at least 32 characters.
4. Set the Discord application ID/secret and exact allowed HTTPS client origins.
5. Run `npm install`.
6. Run `npm run migrate`.
7. Run `npm start`.

Never commit `.env`, OAuth secrets, database credentials or session-signing keys. The backend does not provision cloud resources or apply migrations automatically.

## Commands

- `npm test` — automated physics, match, session, renderer-source and compatibility tests.
- `npm run check:syntax` — JavaScript syntax checks.
- `npm run build:discord` — bundle the official Discord Embedded App SDK.
- `npm run migrate` — apply checksum-tracked SQL migrations in `server/migrations/`.

Only `server/migrations/` is authoritative. The older `database/migrations/` files are deprecated and must not be applied.

## UI integration entry point

The final UI can call `PEN_GAME_ONLINE.initialize({ apiOrigin, onEvent })` after the client is hosted and Discord settings are configured. The returned platform session exposes the internal `playerId`; the online bridge handles pen catalogue loading, room/match subscriptions, snapshot rendering and server flick submission.

Available bridge methods include `queue`, `createParty`, `joinParty`, `subscribeRoom`, `setReady`, `startParty`, `leaveParty` and `close`. These are integration APIs, not finished UI controls.

See [Backend Deployment](docs/BACKEND_DEPLOYMENT.md) and [Release Readiness](docs/RELEASE_READINESS.md) for configuration and remaining launch gates.
