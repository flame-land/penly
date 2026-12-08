# Pen Fight — FFA and 10-Player Foundation

## Implemented in this change
- A platform-neutral match-core module validates 2–10 unique participants.
- Duel mode requires exactly two participants; FFA requires 3–10.
- Turn rotation supports every seat.
- Round scoring, target-score completion, standings and simultaneous-knockout replay are deterministic and unit-tested.
- Adaptive arena specifications preserve the original 7 × 11 duel dimensions and select larger table dimensions by player-count tier.
- Spawn positions are generated for every supported player count.
- Pen dimensions and physics constants are not changed by arena selection.

## Critical limitation
The existing playable renderer and physics in `index.html` are still a two-pen simulation: collision resolution, pointer targeting, AI, round resolution, replay and HUD all assume `pens[0]` and `pens[1]`. This foundation is deliberately not wired into the live match loop yet. Exposing an FFA button before extracting and generalizing those systems would produce a misleading or broken mode.

## Required next implementation before live FFA
1. Extract the existing physics step and pairwise collision solver without changing coefficients.
2. Generalize collision checks to every active pen pair.
3. Generalize input selection, turn ownership, replay recording and knockout resolution to N players.
4. Add server-authoritative simulation, seat validation and reconnect handling.
5. Integrate adaptive arena geometry/spawns with the actual renderer and camera.
6. Run 10-player performance and deterministic simulation tests before release.

## Match policy
- Maximum 10 human players.
- 2-player duel remains the baseline.
- FFA uses 3–10 participants.
- One round winner receives one point; first to the configured target score wins the match.
- Simultaneous all-player knockout replays the round and awards no point.
- Server authority is required for online results and rewards.
