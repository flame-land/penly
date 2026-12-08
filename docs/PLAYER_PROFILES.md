# Player Profiles and Statistics

## Current local profile model

The first profile implementation is device-local and is not a Discord account system. Profiles are stored under the `pf_profiles` localStorage key through `player-profile.js`.

Each profile records:
- Stable local profile ID and display name
- Matches played, wins, and losses
- Rounds won and lost
- Current and best consecutive win streak
- Recent match history (up to 25 records)
- Creation and last-updated timestamps

Each match-history record stores its mode, result, opponent label, final score, and timestamp.

## Current profile identities

- The Bench uses one local profile: `local-player`.
- Pass & Play uses two local device profiles: `local-player-1` and `local-player-2`.

These IDs are local placeholders. They are not Discord user IDs and must not be treated as authenticated identities.

## Integrity and scope

- Statistics are recorded only after a match reaches its final score.
- Round wins/losses are copied from the completed match score.
- The recent history is capped at 25 records to keep local storage bounded.
- This client-side data can be edited or cleared by the device owner; it is not authoritative or suitable for leaderboards, ranked rating, rewards validation, or anti-cheat.
- Online profiles must be keyed by verified platform identity and written by the server after validating the match result.
- Pen ELO, Ink Level, MVP awards, global leaderboards, avatars, and public profile cards are not implemented in this step. They belong to the online profile and multiplayer work.

## UI

No profile screen or statistics UI is added here. The data layer is prepared first; profile presentation remains part of the final UI phase.
