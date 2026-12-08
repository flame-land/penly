# Pen Fight — Multiplayer Architecture

## Current implementation
The repository now includes a Node HTTP/WebSocket backend, signed player sessions, PostgreSQL room/match persistence, a server-authoritative match runtime and a browser online-client adapter. The live client UI has deliberately not been redesigned or connected to these controls yet.

## Authority model
- The server creates matches and owns player seats, turn order, physics simulation, knockouts, scores, completion and rewards.
- Clients send bounded flick intent only: `offset`, `dx`, `dz`.
- The server rejects input from the wrong player/turn, out-of-range vectors, stale message sequences and non-member players.
- Client positions, winner declarations, scores, currency and inventory changes are never accepted.
- Online simulation uses the extracted physics module with the existing movement and collision equations. It currently uses a neutral shared pen mass/power profile because selected-pen synchronization is not implemented.

## Implemented runtime
- `server/match-runtime.js` supports 2-player duels and 3–10-player FFA.
- Adaptive arena dimensions and spawn positions come from `shared/arena-layout.js`.
- The runtime steps the physics module at 60 Hz with six substeps per server tick.
- First-to-three round points; last surviving pen wins a round; simultaneous knockout is a replay.
- Match results are finalized transactionally; winner receives 10 Ink Coins with an idempotency key.
- WebSocket snapshots are published to subscribed match members.
- The browser adapter is `platform/online-client.js`.

## Rooms and matchmaking
Private party room creation/join/readiness/start and a duel/FFA queue are implemented in the API. The full lifecycle and current limitations are documented in `PARTIES_AND_PRIVATE_MATCHES.md` and `BACKEND_DEPLOYMENT.md`.

## Reconnection
- Reconnecting users authenticate again through Discord and re-subscribe using their internal player identity.
- The server preserves their seat and returns a fresh snapshot.
- A disconnected pen is reserved for 30 seconds; expiry forfeits that participant.
- If all participants disconnect, the match aborts.
- Current runtime is process-local. A process restart aborts unfinished matches and reopens rooms. Snapshots are stored periodically for diagnostics, not seamless recovery.

## Deployment limits
- Run one backend process for the current in-memory match runtime.
- Multi-instance deployment needs shared runtime state, pub/sub fanout and distributed rate limiting.
- No public client UI is connected to the online adapter yet.
- No production server/database/Discord Activity has been deployed.

## Release requirements
- Client lobby and match controls.
- Restart-safe match state and multi-instance coordination.
- Load tests and external security review.
- Real Discord Activity launch, Android/iOS/desktop validation and 10-player physical-device profiling.
