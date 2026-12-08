# Pen Fight — Physics Extraction

## What moved
The original inline `collide(A, B)`, `step(dt)` and `moving()` functions now live in `physics/pen-physics.js`. The page creates the engine with callbacks for arena bounds, hit effects, sound and camera shake. The renderer and game loop call the extracted engine through the same `collide`, `step` and `moving` interfaces.

## Baseline preservation
- Pen mass, inverse mass and inverse inertia are still created from the same pen data.
- Flick impulse calculation remains in the original game code.
- Movement integration, gravity, bounce, rolling friction, angular damping, out-of-bounds handling and impact response retain their existing coefficients.
- For a two-pen match, collision pair order remains pen 0 against pen 1.
- No pen scale or physics constants were changed by the extraction.

## Multi-pen extension
The physics step now checks each unique active pair in stable index order. Fallen pens are excluded from pair collisions. This is the physics foundation for matches with more than two pens; it does not by itself make FFA playable.

## Verification
- Node tests cover two-pen damping, collision response, multi-pen pair checks, fallen-pen exclusion and non-finite-state recovery.
- Browser inline-script syntax and local script references are checked by the validation workflow.
- Actual gameplay feel still requires a browser/device playtest against the previous build. Automated unit tests do not prove visual or tactile equivalence.
