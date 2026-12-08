# Pen Fight — Device Compatibility

## Implemented foundation
- Capability detection for WebGL, viewport, DPR and touch input.
- Conservative renderer recommendations for mobile/small screens and a 1.5 DPR cap for high-resolution displays.
- No user-agent, device ID, location or hardware identifier collection.
- Automated unit tests for unsupported WebGL, touch devices, high-DPR settings and data minimization.
- Server-side 2–10-player simulation stress test added to the Node test suite.

## Not certified
The 10-player test is a Node simulation test, not a physical-device benchmark. It does not prove that ten 3D pen models, camera framing, audio and browser rendering will maintain acceptable frame pacing on a phone.

## Required manual matrix
- Android Chrome and Discord mobile Activity.
- iOS Safari and Discord mobile Activity.
- Desktop Chrome, Firefox, Safari and Edge.
- Discord desktop Activity.
- Portrait/landscape, safe areas, orientation changes, pointer capture and touch cancellation.
- WebGL context loss/restoration, memory pressure, background/resume and audio suspension.
- 2-player and 10-player scene performance on low-, mid- and high-tier devices.
- Input latency, reconnect behavior and HUD reachability at small viewports.

## Performance policy
- Preserve pen scale and physics constants across devices.
- Adapt render quality and arena dimensions, not gameplay strength or collision scale.
- Prefer stable frame pacing over maximum visual effects.
- Measure the real 3D scene separately from the server physics benchmark.

## Release claim
Cross-device compatibility is not certified until the manual matrix and real-device performance targets pass.
