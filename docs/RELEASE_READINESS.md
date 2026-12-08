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
- Browser adapters for Discord SDK and online API, plus a UI-independent platform bridge.\n- Checksum-verified PostgreSQL migration runner and authenticated account-deletion endpoint.
- Automated tests for match rules, physics, device profiles, turn logic and 10-player runtime simulation.

## Not ready for public release
- No production Discord application, client ID, secret, URL mapping or redirect configuration has been supplied.
- No PostgreSQL instance or backend host has been provisioned; migrations have not been applied to a live database.
- The platform bridge is loaded, but lobby/match UI is not wired to it. The local renderer still simulates only two players.
- Runtime state is process-local; restart recovery is not implemented. Run one backend process only; multi-instance coordination is not implemented.
- No real-device 10-player performance test has been performed.
- No iOS, desktop Discord, Android Discord Activity or browser matrix has been certified.
- CI currently reports two high-severity npm advisories in the pinned Discord Embedded App SDK dependency tree (SDK/Zod); there is no compatible automatic fix reported. Resolve or mitigate upstream before public release.
- No external penetration test, backup restore drill or privacy/deletion workflow is complete.

## Required release gates
1. Configure Discord Activity and HTTPS client/API hosting.
2. Provision PostgreSQL, apply migrations and verify backups/restores.
3. Connect lobby and match UI to `PEN_ONLINE_CLIENT`.
4. Add shared runtime state/pub-sub and distributed rate limiting before horizontal scaling.
5. Test party lifecycle, matchmaking, reconnection, simultaneous knockouts and reward idempotency under concurrency.
6. Resolve the high-severity Discord SDK/Zod dependency advisories and run a fresh dependency audit.
7. Run 2–10 player load tests on low-, mid- and high-tier devices.
8. Complete dependency/secret/permission audit and external security review.
9. Publish privacy, retention, account deletion and support processes.
10. Complete accessibility and cross-platform testing.
11. Only then finalize the UI redesign and release.

## UI policy
The final visual redesign remains deferred. The server and client foundations do not replace the need for a complete, tested online interface.
