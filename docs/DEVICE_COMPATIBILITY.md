# Pen Fight — Device Compatibility

## Target
The client should run on current Android/iOS phones and tablets, desktop browsers, and Discord Activity surfaces. A device must not be classified by brand or user-agent string; capability detection is the source of truth.

## Implemented foundation
- `platform/device-compat.js` detects WebGL support, viewport dimensions, DPR and touch capability.
- It provides conservative renderer settings for small/mobile viewports and caps high-resolution rendering at 1.5 DPR.
- It does not collect device identifiers, user-agent strings, location, or transmit/store capability data.
- Automated tests cover unsupported WebGL, touch devices, high-DPR caps and identifier minimization.

## Still required before claiming broad compatibility
- Test real devices and browsers: Android Chrome, iOS Safari, desktop Chrome/Firefox/Safari/Edge, Discord desktop and mobile Activity.
- Test portrait/landscape, safe areas, browser zoom, resize/orientation changes and virtual keyboard behavior.
- Validate pointer capture, touch cancellation, multi-touch gestures and mouse input.
- Exercise WebGL context loss/restoration, memory pressure, tab backgrounding and audio suspension.
- Benchmark 2-player and 10-player scenes on low-, mid- and high-tier devices.
- Provide a visible unsupported-browser message and a recovery path if WebGL is unavailable.
- Verify every viewport keeps controls reachable and no HUD/menu content is clipped.

## Performance policy
- Preserve pen dimensions and physics constants across devices.
- Adapt rendering quality and arena dimensions, not gameplay strength or collision scale.
- Prefer stable frame pacing over maximum visual effects on constrained hardware.
- Avoid creating one high-resolution render target per pen on low-memory devices.

## Explicit non-claims
The capability module and automated tests are not a physical-device certification. No cross-device multiplayer or 10-player renderer is declared complete by this file.
