# Pen Fight — FFA and 10-Player Foundation

## Implemented
- Platform-neutral match core supports 2–10 unique players.
- Turn-control helpers support turn wrapping, skipping eliminated seats and winner/draw resolution.
- The extracted physics engine checks every unique active pen pair.
- The server runtime now simulates 2-player duels and 3–10-player FFA using the same extracted physics equations.
- Server input is limited to a bounded flick intent; client-supplied positions and results are not accepted.
- Adaptive arena dimensions and spawn positions are used by the server runtime.
- First-to-three round scoring, last-survivor round wins, simultaneous-knockout replay, 30-second disconnect grace and server-side result finalization are implemented.
- Automated Node tests cover all player counts and a repeated 10-player simulation.

## Still incomplete
The existing local Three.js renderer and local match loop still create two pens. The new online runtime is not yet connected to a lobby/match UI. The browser adapter exists, but the game page does not automatically authenticate, create parties, join matchmaking or render online snapshots.

Online simulation currently uses a neutral shared pen mass/power profile. Player-selected pen synchronization, per-pen inventory selection, replay presentation and a complete FFA scoreboard are not yet connected.

## Remaining before public FFA release
1. Connect lobby and match UI to `PEN_ONLINE_CLIENT`.
2. Add client snapshot interpolation and reconnect presentation.
3. Add persistent runtime recovery and multi-instance WebSocket fanout.
4. Add real 10-player device/browser performance tests.
5. Complete Discord app configuration, backend deployment and external security review.

## Rules
- Maximum 10 human players.
- Duel requires exactly two participants; FFA requires 3–10.
- One surviving player wins a round; first to three points wins the match.
- Simultaneous full-table knockout is a replay.
- Server is authoritative for input validation, simulation, score and rewards.
