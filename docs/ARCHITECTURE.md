# Pen Fight — Technical Architecture

## Current baseline

The current game is a single-page Three.js application in `index.html`. It contains:

- DOM/CSS menus, HUD, lab panel and touch controls.
- Three.js scene, camera, lighting, classroom and desk construction.
- Procedural pen geometry and the current six-pen roster.
- Match state, turn handling, scoring, AI bench behavior and pass-and-play.
- Pen movement, collision response, friction and out-of-bounds handling.
- Web Audio sound effects, vibration, particles and replay recording.
- Local persistence for the existing single-player progression.

The current physics and gameplay are the baseline. Do not rewrite them as part of the platform migration.

## Target boundaries

The codebase will be separated into these systems:

| System | Responsibility |
|---|---|
| `game-core` | Deterministic match rules, turns, scoring and win conditions |
| `physics` | Pen state, movement, collision, friction and arena boundaries |
| `content` | Pen definitions, 3D model assets, materials and arena definitions |
| `presentation` | Three.js scene, camera, rendering, particles and animation |
| `audio` | Sound effects, music, volume settings and spatial audio |
| `ui` | Menus, HUD, party screens, collection and player cards |
| `platform` | Discord Embedded App SDK integration and platform identity |
| `network` | Rooms, authoritative match state, input validation and reconnects |
| `persistence` | Player profiles, inventory, ELO, Ink Level, coins and match history |

## Migration rules

1. Preserve the current playable `index.html` while extracting systems in small steps.
2. Do not change physics constants, collision math, input force, friction or turn rules during structural extraction.
3. Keep the game core independent of Discord APIs and browser UI.
4. The server, not the client, must validate match results, ELO changes, currency and pen ownership.
5. Treat the Discord Activity as the first platform adapter, not as the owner of game rules or player data.
6. Keep all player data collection minimal and document what is stored.
7. Test each extraction against the existing local AI and Pass & Play modes before proceeding.

## Multiplayer target

- Maximum 10 human players in a match.
- Arena dimensions and spawn positions scale with player count.
- Pen dimensions and physics behavior remain consistent as the arena grows.
- Initial online modes: private party, 1v1 and free-for-all.
- AI and local Pass & Play remain available as development/test modes.

## Collection and progression target

- At least 20 distinct 3D pen models at initial collection release.
- Each new player receives one randomized starter pen from a balanced starter pool.
- A player cannot receive a duplicate pen they already own.
- Pen appearance/rarity must not silently create a competitive stat advantage.
- Competitive rating: Pen ELO.
- Account progression: Ink Level.
- Match currency: Ink Coins.

## First implementation sequence

1. Record and protect the current baseline.
2. Extract shared game constants and pen definitions into a data-only module, without changing behavior.
3. Extract physics and match rules behind stable functions.
4. Extract presentation and audio.
5. Add automated baseline checks and browser testing.
6. Add the Discord Activity shell and SDK initialization.
7. Add authoritative rooms and synchronized multiplayer.
8. Add persistent profiles, inventory and progression.

## Non-goals for the first migration

- No rewrite of the existing physics.
- No immediate replacement of the renderer.
- No ranked matchmaking before stable online matches exist.
- No paid random loot mechanics.
- No requirement for players to install an APK.
