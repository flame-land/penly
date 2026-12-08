# Match Rules and Progression

## Ruleset version

The current rules configuration is version `1`, stored in `game-rules.js`. It is data-only and does not own physics, rendering, or interface code.

## Shared match flow

- A match is won by reaching the mode's target score.
- The current round starter is selected randomly.
- Players alternate turns after each completed round.
- If both pens leave the arena in the same round, that round is replayed without awarding a point.

## Current modes

| Mode | Players | Opponent | Target | Competitive |
|---|---:|---|---:|---|
| The Bench | 2 | AI | 3 points | No |
| Pass & Play | 2 | Local second player | 3 points | No |

## Progression

### The Bench
- A player win awards 10 Ink Coins.
- Beating a regular opponent can unlock that opponent's pen if it is not already owned.
- Completing the 24-pen collection awards a one-time 100 Ink Coin bonus.
- Defeating the final Trimax opponent awards the normal match coins but does not create a regular-pen unlock.

### Pass & Play
- No Ink Coins are awarded.
- No pen ownership is changed.
- The winner keeps the selected pen locally; this is not an online inventory transfer.

## Current implementation boundaries

- The current game is still a two-pen, two-player local game. The configuration does not claim that online multiplayer, FFA, parties, or ranked play exist.
- The existing first-to-three scoring, random round starter, alternating turns, simultaneous-knockout replay, and reward amounts are preserved.
- Competitive rules remain a future ruleset. This version does not equalize pen stats or alter physics.
- The client-side localStorage progression is temporary. Online rewards, ownership, and match results must later be validated and persisted by the server.
- UI and visual design are intentionally unchanged.
