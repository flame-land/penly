# Pen Fight — FFA and 10-Player Foundation

## Implemented foundations
- A platform-neutral match-core module validates 2–10 unique participants, scores rounds, rotates turns and produces standings.
- A separate turn-control module supports turn wrapping, skipping eliminated seats and resolving draw / continue / winner states.
- The live two-player match loop now uses the shared turn-rotation and knockout helpers without changing the two-player result rules.
- The extracted physics engine checks every unique active pen pair. With exactly two pens, the original pair order and collision equations are retained.
- Adaptive arena specifications provide dimensions and spawn positions for 2–10 players.
- The current scene uses the adaptive 2-player arena specification, which remains exactly 7 × 11.

## Critical limitation
The complete playable FFA mode is not finished. The current match setup still creates only two pens. Match scoring, scoreboard rendering, AI behavior, replay serialization, and parts of the match-end reward flow still assume two seats. Arena dimensions and spawn points for 3–10 players are calculated by the shared module but are not yet applied to the live scene, camera, table boundary physics or full 3D environment.

## Remaining implementation before live FFA
1. Generalize match creation and pen assignment for 3–10 human players.
2. Generalize score arrays, match-end results, standings UI and replay frames.
3. Route aiming/input and active turns to any surviving seat.
4. Define FFA round rules for elimination, multiple survivors and simultaneous elimination.
5. Apply adaptive arena geometry, spawn positions and camera framing to the actual scene.
6. Remove AI-only assumptions from the online FFA path.
7. Add server-authoritative validation, reconnect handling and 10-player performance tests.

## Match policy
- Maximum 10 human players.
- 2-player duel remains the baseline.
- FFA supports 3–10 participants.
- One round winner receives one point; first to the configured target score wins.
- A simultaneous full-table knockout is a draw/replay.
- Server authority is required for online results and rewards.
