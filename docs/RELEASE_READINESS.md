# Pen Fight — Release Readiness

## Implemented
- Original two-player physics extracted into a reusable module without changing its movement/collision coefficients.
- Multi-pen pair collision loop.
- Shared match, turn, arena and device-capability foundations.
- Server-authoritative 2–10-player match runtime using the extracted physics module.
- PostgreSQL migrations for profiles, inventory, match history, ledger, rooms, invites and matchmaking queue.
- Discord authorization-code exchange and verified identity API.
- HMAC-signed expiring application sessions.
- Private party REST API, duel/FFA matchmaking queue, WebSocket transport and 30-second disconnect grace.
- Transactional match finalization and idempotent winner coin grant.
- Browser adapters for Discord SDK and online API, plus a UI-independent platform bridge.
- Checksum-verified PostgreSQL migration runner and authenticated account-deletion endpoint.
- Owned pen selection sync, server-owned pen balance stats, and match-time pen stat snapshots.
- Automated tests for match rules, physics, device profiles, turn logic and 10-player runtime simulation.

## Not ready for public release
- No production Discord application, client ID, secret, URL mapping or redirect configuration has been supplied.
- No PostgreSQL instance or backend host has been provisioned; migrations have not been applied to a live database.
- The online 2–10-player snapshot/flick path is connected to the 3D renderer, but the lobby, party and matchmaking controls still need their final UI. Local modes remain two-player.
- Runtime is process-local with PostgreSQL snapshots and restart recovery; a restart can roll back up to roughly one second, and matches without a valid snapshot are aborted. Run one backend process only; multi-instance coordination is not implemented.
- No real-device 10-player performance test has been performed.
- No iOS, desktop Discord, Android Discord Activity or browser matrix has been certified.
- CI currently reports two high-severity npm advisories in the pinned Discord Embedded App SDK dependency tree (SDK/Zod); there is no compatible automatic fix reported. Resolve or mitigate upstream before public release.
- Account deletion is available through the API, but no in-product flow or privacy policy has been completed.
- No external penetration test or backup restore drill has been completed.

## Required release gates
1. Configure Discord Activity and HTTPS client/API hosting.
2. Provision PostgreSQL, run `npm run migrate`, and verify backups/restores.
3. Resolve the remaining SDK/Zod dependency advisories or replace the SDK with a compatible verified release; rerun the audit.
4. Connect lobby, parties, matchmaking and match UI to `PEN_PLATFORM`.
5. Connect authoritative snapshots and inputs to the 3D renderer without changing physics coefficients; verify selected-pen rendering and stat display.
6. Verify snapshot recovery and restore behavior against a live PostgreSQL instance; add shared state/pub-sub before multi-instance scaling.
7. Test room lifecycle, matchmaking, reconnection, account deletion and reward idempotency under concurrency.
8. Run 2–10 player load tests on real low-, mid- and high-tier devices.
9. Complete external security review and backup/restore drills.
10. Publish privacy, retention and support processes; complete accessibility and cross-platform testing.
11. Only then draw the final UI and release.

## UI policy
The final visual redesign remains deferred. The server and client foundations do not replace the need for a complete, tested online interface.
