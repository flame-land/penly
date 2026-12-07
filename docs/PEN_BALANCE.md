# Pen Stats and Competitive Balance

## Current implementation

Each regular pen in `game-data.js` has two gameplay values:

- `m`: mass. Used by the rigid-body response and inertia calculations.
- `p`: flick power. Used to scale the impulse applied by a flick.

The collection screen also derives its Mass, Power, and Agility bars from these values. They are not cosmetic labels.

Current regular-pen ranges:

| Attribute | Minimum | Maximum | Competitive impact |
|---|---:|---:|---|
| Mass | 0.70 | 1.60 | Changes response to collisions and flicks |
| Power | 2.60 | 3.90 | Changes flick impulse |
| Displayed agility | Derived from mass | Derived from mass | Currently a presentation metric, not a separate physics variable |

## Problem

The first starter pen is randomized. Because the roster has different mass and power values, two new players can begin with different gameplay performance before either has made a meaningful choice.

A pen collection can still have distinct visual designs, but ownership and rarity must not create an automatic competitive advantage.

## Balance policy

1. **Casual / The Bench:** preserve the current physics and pen values for now. Do not silently rebalance or rewrite the existing feel.
2. **Ranked / competitive ruleset:** every pen must use the same standardized gameplay mass and flick power. Pen selection is cosmetic in this ruleset.
3. **Visual identity stays distinct:** barrel shape, materials, grip, clip, tip, and animation can differ without changing competitive hitboxes or gameplay stats.
4. **No pay-to-win:** rarity, unlock method, and Ink Coin price must never improve ranked performance.
5. **Bosses and AI:** special opponents may have separate tuning in non-ranked modes, but must never enter a fair player-versus-player ranked match with an undisclosed advantage.
6. **Versioned rules:** the server must identify the active physics/balance ruleset for each online match so all clients simulate the same values.

## Before ranked release

- Add an explicit ruleset selector to match configuration (casual vs. competitive).
- Apply standardized stats only when the competitive ruleset is active.
- Test all 24 visual models against the same collision body and physics profile.
- Run deterministic test scenarios across supported devices and compare outcomes.
- Record any balance change in a versioned ruleset; do not patch physics ad hoc.

## Scope of this step

This document records the current imbalance and the policy. It intentionally does not change gameplay values or the existing physics. The competitive ruleset will be implemented with the match-rules system before ranked multiplayer is released.
