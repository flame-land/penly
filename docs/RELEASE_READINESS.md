# Pen Fight — Release Readiness

## Built foundations
- Versioned match rules and local profile adapter.
- Documented Discord Activity and PostgreSQL persistence boundaries.
- Initial SQL schema and 24-pen catalogue seed.
- Pure match-core and adaptive arena modules with automated tests.
- Capability-based device profile with conservative rendering recommendations.
- CI workflow for deterministic tests.

## Not ready for public online release
- No deployed backend, database, Discord OAuth exchange, WebSocket match server or session issuer.
- No live parties, invites, matchmaking, reconnect implementation or server-owned rewards.
- The existing renderer/physics still supports only two pens in a match.
- Device capability tests are not real-device certification.
- Security review, dependency audit, abuse controls, operational monitoring and backups remain outstanding.

## Release gates
1. Extract and test the current physics without altering the established feel.
2. Generalize the simulation to 2–10 pens and benchmark on low-tier mobile hardware.
3. Deploy a backend with verified Discord identity, private PostgreSQL, session handling and rate limits.
4. Implement server-authoritative rooms, invites, WebSocket transport and reconnect.
5. Test transactional rewards, duplicate prevention, account deletion and data retention.
6. Complete a dependency/secret/permission audit and external abuse/security review.
7. Validate Android, iOS, desktop browsers and Discord Activity environments.
8. Only then finalize the interface and public release checklist.

## UI policy
The final UI redesign remains deferred until the game rules, multiplayer behavior, device targets and release constraints are validated. No new UI has been introduced by the foundation work.
