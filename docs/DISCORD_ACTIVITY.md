# Pen Fight — Discord Activity Integration

## Implemented client/server pieces
- The official `@discord/embedded-app-sdk` package is pinned in `package.json` and bundled through `platform/discord-sdk-entry.js`.
- `platform/discord-activity.js` waits for SDK readiness, requests only `identify`, exchanges the returned authorization code with the backend and authenticates the SDK using the resulting Discord access token.
- The backend calls Discord's token endpoint and `/users/@me`, then maps the verified Discord ID to an internal player UUID.
- The backend issues a short-lived HMAC-signed Pen Fight session. The client keeps it in memory only.
- The client checks that the SDK-authenticated Discord user ID matches the backend-verified ID.
- `platform/online-client.js` uses the in-memory session for API and WebSocket calls.

## Configuration still required
- Fill the public `discord-client-id` meta value in `index.html`.
- Fill the public `pen-fight-api-origin` meta value.
- Set server-only `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET`, `SESSION_SIGNING_KEY`, `DATABASE_URL` and `ALLOWED_ORIGINS`.
- Create/configure the Discord Activity and URL mapping in the Developer Portal.
- Deploy the HTTPS client and API and test inside Discord desktop/mobile.

## Security
- Client secret and database credentials stay on the backend.
- Discord access token is used only for SDK authentication and is not written to localStorage or the database.
- Pen Fight session expires and is not placed in the WebSocket URL.
- The WebSocket authenticates using its first message.
- Only the `identify` scope is requested; no message, email, friends or guild-member scope.

## Limitations
No Discord application has been configured and no Activity is deployed. The HTML configuration placeholders are empty until an application ID and API origin are supplied. The UI does not yet invoke the login/lobby flow automatically.
