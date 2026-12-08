# Pen Fight — Multiplayer Architecture

## Purpose and scope

This document defines the multiplayer boundary before a network server is implemented. It does not add online play, change the current physics, or redesign the interface.

The first online target is a Discord Activity, but the protocol and game services must not depend on Discord so a later standalone client can reuse them.

## Authority model

Use a server-authoritative model:

- The server creates rooms, assigns seats, starts and ends matches, advances authoritative match state, and validates every accepted action.
- A client sends an input intent; it never submits a claimed score, winner, reward, inventory change, or final pen position as truth.
- The server validates the sender's seat, turn, phase, rate, input bounds, and ruleset before applying an action.
- The server alone records match outcomes and grants Ink Coins, pen unlocks, Pen ELO, Ink Level, and inventory changes.
- A party host may configure a room and request that it starts, but cannot override server validation or award results.

This prevents clients from simply declaring that they won. It does not, by itself, eliminate all cheating; server-side simulation and validation are required.

## System boundaries

| Component | Responsibility |
|---|---|
| Game client | Rendering, audio, touch/mouse/keyboard input, local presentation |
| Shared game core | Versioned turn rules, scoring, match phases, legal-action validation |
| Shared physics | Pen movement, collisions, friction and arena boundaries; extracted and tested before authoritative online simulation |
| Match server | Room lifecycle, seats, authoritative simulation, timers, snapshots and results |
| Identity adapter | Verifies Discord Activity identity on the server; platform-neutral player IDs inside game services |
| Persistence | Server-owned profiles, inventory, currency, rating and match history |
| Transport adapter | WebSocket initially; protocol messages remain transport-independent |

The current index.html still combines rendering, input, physics and local match state. These boundaries are the target architecture, not a claim that those systems have already been separated.

## Match and player limits

- A match supports 2–10 human players.
- Initial online modes: private 1v1 and FFA; party rooms are the lobby mechanism.
- The server allocates a stable seat and player ID for each participant.
- Arena dimensions and spawn positions are selected from the player count. Pen model scale and the existing physics profile do not change merely because the arena grows.
- Existing AI and Pass & Play remain local modes and must continue to work during the migration.

## Protocol envelope

Every client/server message uses a versioned envelope:

    {
      "protocolVersion": 1,
      "messageId": "unique-message-id",
      "type": "message.type",
      "matchId": "server-issued-match-id",
      "sequence": 12,
      "clientTime": 0
    }

Rules:

- protocolVersion is required; incompatible clients are rejected with a clear version error.
- messageId supports duplicate detection for retried requests.
- matchId is server-issued and required for match-scoped messages.
- sequence is monotonically increasing per sender and used to reject stale or repeated inputs.
- Client timestamps are hints only. The server clock and simulation tick are authoritative.
- Server messages include an authoritative serverTick and the active rulesetVersion and physicsVersion.

## Initial message families

| Direction | Message | Purpose |
|---|---|---|
| Client → server | room.create | Request a private room with mode and allowed player count |
| Client → server | room.join | Join by invite code |
| Client → server | room.leave | Leave a room safely |
| Client → server | room.ready | Set ready state |
| Client → server | room.start | Host requests match start |
| Server → client | room.state | Full lobby snapshot: members, seats, settings and readiness |
| Server → client | match.started | Server confirms match ID, seats, arena and versions |
| Client → server | match.input | Submit a bounded flick/turn input intent |
| Server → client | match.snapshot | Authoritative state snapshot at a server tick |
| Server → client | match.event | Turn change, round result, elimination or match completion |
| Client → server | match.resync | Request a fresh state after a gap or reconnect |
| Server → client | error | Structured rejection with a safe reason code |

The exact JSON schemas and input units must be finalized alongside the extracted game-core and physics APIs. Do not invent a network payload that assumes the current inline physics has already been made deterministic.

## Authoritative simulation and synchronization

1. Clients render locally and send input intent, not outcomes.
2. The server checks the player's seat, current turn, match phase, rate limits and input bounds.
3. The server runs the versioned physics/game rules and publishes authoritative snapshots/events.
4. Clients interpolate between snapshots for presentation. Any temporary client-side prediction is visual only and is reconciled to server state.
5. If a client misses messages or detects a sequence gap, it requests a full authoritative resync.
6. The server finalizes the match once, then writes the result and rewards idempotently.

Before real-time multiplayer ships, the physics module must be extracted from the current page and tested for deterministic server execution. If exact deterministic simulation across runtimes proves impractical, the server remains the sole simulator and clients treat snapshots as truth; clients must not independently decide collisions or results.

## Reconnection and room lifecycle

- Each room and match has a server-generated ID.
- A reconnect credential is short-lived, scoped to one player and one room/match, and stored securely by the client.
- Reconnection revalidates identity and credential, restores the same seat when available, and sends a full room or match snapshot.
- A reconnect token is not a Discord access token and must never be logged.
- Define a server-side disconnect grace period and an explicit timeout outcome before public matchmaking is enabled.
- The server, not the host client, decides whether a disconnected player can resume or the match should end.

## Identity, privacy and security

- Verify Discord identity server-side using the Activity's supported identity flow. Never trust a Discord user ID or display name supplied only in a client message.
- Use an internal platform-neutral player ID after verification.
- Request only the Discord capabilities/scopes needed for the Activity. Do not request private-message access.
- Validate message shape, size, type, sequence, ownership, phase and rate on every request.
- Use encrypted transport in production; keep secrets and signing keys on the server.
- Do not expose reconnect credentials, session tokens or private server data in logs.
- Persist only necessary profile, inventory and match data; document retention and deletion behavior.

## Version compatibility

Every online match is pinned to explicit protocolVersion, rulesetVersion and physicsVersion values. A server must not silently mix incompatible clients or physics builds in one match. Clients that cannot support the required version must be prevented from joining that match.

## Implementation order after this design

1. Extract match state transitions and legal-action checks from index.html into a shared game-core module.
2. Extract physics behind a testable API without changing its constants or feel.
3. Add deterministic tests for turns, collisions, simultaneous knockouts, scoring and match completion.
4. Define and validate concrete message schemas against those APIs.
5. Choose the server runtime and hosting provider; then implement room creation, identity verification and WebSocket transport.
6. Add server-owned persistence and reconnect handling.
7. Test 2-player online matches before enabling 3–10 player FFA.
8. Add cross-device compatibility tests before broad release.

## Explicit non-claims

This design does not mean parties, online matches, FFA, Discord authentication, server persistence, anti-cheat, or reconnects are implemented. Those require the later implementation steps and deployment.
