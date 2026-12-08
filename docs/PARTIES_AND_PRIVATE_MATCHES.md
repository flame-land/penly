# Pen Fight — Parties, Invites and Private Matches

## Scope

This document defines how private party rooms behave before online matchmaking is implemented. It does not add a live lobby, invite system, Discord Activity, server, or UI.

A party is a pre-match lobby. A match is a separate server-owned session created from a valid party when the host starts it.

## Core room model

Each room has:

- A server-generated, unguessable room ID.
- A short, human-shareable invite code that is separate from the room ID.
- A host player ID verified by the server.
- A selected mode and player limit.
- A room status: `open`, `locked`, `starting`, `in_match`, or `closed`.
- A roster of members with stable server-assigned seats and ready state.
- Creation, last-activity and expiry timestamps.

Default room visibility is private. There is no public room browser in this phase.

## Player capacity and modes

- Private 1v1: exactly two occupied seats are required to start.
- Private FFA: 3–10 occupied seats are required to start.
- The host chooses the mode and player limit when creating the room.
- The player limit cannot exceed 10.
- A room cannot start with fewer than the mode's minimum players.
- The selected player count determines arena dimensions and spawn allocation; it does not rescale pen models or silently change physics.
- Spectator slots are not included in the initial room capacity.

## Party lifecycle

1. **Create:** an authenticated player requests a private room. The server validates mode and capacity, creates the room, and assigns the creator as host.
2. **Invite:** the server creates a high-entropy invite code. The host shares the Activity/room invite through supported Discord sharing surfaces or copies the code. The game does not need permission to read or send private messages.
3. **Join:** a friend submits the invite code. The server validates that it exists, has not expired or been revoked, and that the room is open and below capacity. The server verifies identity before adding the member.
4. **Ready:** each member sets their own ready state. Joining or changing room settings resets readiness where appropriate.
5. **Configure:** the host may change mode or player limit while the room is open. The server validates that the current roster still fits; all members are returned to not-ready after a material settings change.
6. **Start:** the host requests start. The server checks minimum players, capacity, all-ready status, member identity, and compatible protocol/rules/physics versions. The server locks the room and creates a new match ID.
7. **Play:** room membership is frozen for the active match. The match server owns seats, turns, results and rewards.
8. **Finish:** the server records the match result once. The party may return to a lobby for another match or close.
9. **Close/expire:** the host may close an open room. Idle rooms and unused invites expire automatically according to server-configured lifetimes.

## Host permissions and host departure

The host may:

- Change allowed room settings while the room is open.
- Start a match when all start conditions pass.
- Remove a member from an open lobby, subject to server-side rate limits and audit logging.
- Close the room.

The host may not:

- Assign themselves another player's identity or seat.
- Mark another player ready.
- force-start while required players are not ready.
- Edit match results, rewards, inventory, or ELO.
- Remove players from an active match to manipulate its result.

If the host leaves an open lobby, the server transfers host to the earliest-joined remaining member. If no members remain, the room closes. Host transfer does not grant any special authority over an active match; match authority remains with the server.

## Invite-code security

- Invite codes must be generated with cryptographically secure randomness and sufficient entropy; they must not be sequential room IDs.
- Codes are scoped to one room, can be revoked, and expire.
- Joining is rate-limited per account and network source; repeated invalid attempts are throttled.
- Responses should not reveal whether a guessed code belongs to a particular person or disclose private room rosters.
- A code grants permission to request entry, not permission to bypass identity verification, capacity, bans, or room status checks.
- Do not put Discord access tokens, reconnect credentials, or personal data in invite URLs.
- Avoid logging full invite codes. Store a verifier/hash where practical and redact codes from diagnostics.

## Disconnects and seat reservation

- A disconnected member keeps their seat during a configurable grace period.
- The server marks them disconnected and allows rejoining through verified identity plus a short-lived reconnect credential.
- A reserved disconnected seat still counts toward room capacity.
- If the grace period expires before match start, the server releases the seat and resets readiness.
- During a match, the match reconnection policy in MULTIPLAYER_ARCHITECTURE.md applies; the host cannot take over the disconnected player's identity or seat.

## State transitions

| Current state | Event | Next state |
|---|---|---|
| open | Host locks room | locked |
| locked | Host reopens room | open |
| open/locked | Valid host start request and all checks pass | starting |
| starting | Match created successfully | in_match |
| starting | Match creation fails | open |
| in_match | Match ends | open or closed |
| open/locked | Host closes or idle expiry | closed |

The server rejects events that are invalid for the current state. A client cannot set room status directly.

## Initial protocol operations

These operations extend the message families in MULTIPLAYER_ARCHITECTURE.md:

- `room.create`: mode and player limit.
- `room.join`: invite code.
- `room.leave`: leave the lobby.
- `room.ready`: own ready state only.
- `room.settings.update`: host-only mode/player-limit update.
- `room.invite.revoke`: host revokes an invite code.
- `room.member.remove`: host removes a member from an open lobby.
- `room.lock` / `room.unlock`: host controls whether new members may join.
- `room.start`: host requests server validation and match creation.
- `room.state`: server broadcasts the authoritative lobby snapshot.
- `room.closed`: server confirms closure and reason.

Every operation is authenticated, schema-validated, rate-limited and checked against the room's current state and caller permissions.

## Abuse prevention and privacy

- Default to invite-only rooms; no public discovery in the first release.
- Provide a leave action at all times before a match begins.
- Limit repeated room creation, invite generation, invalid joins and host removals.
- Keep room display data minimal: verified Discord display name/avatar and readiness are sufficient.
- Do not request private-message access or scrape friends lists. Use supported Discord invite/share surfaces and explicit user action.
- Provide a clear report/block path in the eventual product design; do not expose a reporter's private details to other party members.
- Define room and moderation-event retention before release.

## Acceptance checks before implementation is considered complete

- A room cannot exceed its configured capacity or the global 10-player limit.
- Invalid, expired, revoked and repeatedly guessed invite codes are rejected safely.
- Only verified members can occupy seats.
- Only the host can change room settings, lock/unlock, remove lobby members or request start.
- A start request fails unless player count and ready-state requirements pass.
- Material settings changes reset readiness.
- Host departure transfers host deterministically or closes an empty room.
- Disconnected seats obey the grace period and cannot be impersonated.
- The server, not the client, controls every room-state transition.

## Explicit non-claims

This is a product and server contract only. Parties, invite codes, Discord sharing, private rooms, host controls, and online matches are not implemented by this document. They require the server and Activity integration work.
