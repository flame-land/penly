# Pen Fight — Discord Activity Integration

## Goal

Run Pen Fight as a Discord Embedded App (Activity) without turning Discord into the owner of game logic or player data. The same game services and protocol must remain reusable by a future standalone client.

## Current repository status

The current repository is a static Three.js game. It has no package manifest, server process, Discord Embedded App SDK dependency, HTTPS deployment, Discord application configuration, or backend authentication endpoint. Therefore this document is an integration contract and setup plan, not a claim that the Activity is already launchable.

## Required Discord-side setup

1. Create or select the Pen Fight application in the Discord Developer Portal.
2. Enable the Activity / Embedded App capability supported by the application.
3. Configure the Activity URL mapping to the deployed HTTPS client origin.
4. Configure the OAuth2 redirect URL(s) required by the selected Embedded App SDK authentication flow.
5. Enable only the minimum required scopes/capabilities for identifying the current user and launching the Activity.
6. Test in a Discord development server before making the Activity available more broadly.

The exact portal labels and supported SDK flow must be checked against the current Discord documentation at implementation time; do not copy obsolete portal instructions.

## Client integration boundary

Create a platform adapter (planned path: `platform/discord-activity.js`) that:

- Initializes the official `@discord/embedded-app-sdk` only when running inside Discord.
- Waits for SDK readiness before calling SDK commands.
- Obtains the short-lived authorization code/access material through the SDK's supported authorization flow.
- Sends the authorization result to the Pen Fight backend over HTTPS for verification/exchange.
- Receives a short-lived Pen Fight session credential from the backend.
- Exposes a small platform-neutral interface to the game: readiness, verified player profile, and supported invite/share actions.
- Provides a clear unsupported-environment state for ordinary browser testing; local AI and Pass & Play must continue to work without Discord.

Do not make the game core, renderer, or physics import Discord SDK APIs directly.

## Server authentication boundary

The backend must:

1. Accept the SDK authorization result only over HTTPS.
2. Validate the OAuth authorization code using the configured Discord application credentials and redirect URI, following Discord's current documented flow.
3. Fetch/validate the authenticated Discord identity using the resulting access token.
4. Map the verified Discord user ID to an internal Pen Fight player UUID.
5. Issue a short-lived, audience-scoped Pen Fight session credential.
6. Store no Discord access token unless a later documented feature genuinely requires it; never send the Discord client secret to the browser.
7. Re-check session expiry and authorization on every protected API/WebSocket connection.

A display name, avatar URL, user ID, or client-provided profile object is not proof of identity. Never trust identity values supplied only by the browser.

## Configuration

Client-visible configuration:
- `DISCORD_CLIENT_ID` — public application identifier, embedded in the client build where the SDK requires it.
- `PEN_FIGHT_API_ORIGIN` — public HTTPS API origin.

Server-only configuration:
- `DISCORD_CLIENT_SECRET` — secret used only by the backend.
- `DATABASE_URL` — private PostgreSQL connection string.
- `SESSION_SIGNING_KEY` — high-entropy secret for Pen Fight sessions.
- `ALLOWED_ORIGINS` — exact allowed client origins.

Never commit real values. Use the deployment provider's secret/environment-variable settings. Do not paste secrets into chat, GitHub source files, screenshots, or client JavaScript.

## Activity launch and invite behavior

- Launching the Activity establishes the authenticated player session before party operations are enabled.
- A party invite uses the server-issued room invite described in PARTIES_AND_PRIVATE_MATCHES.md.
- Use Discord's supported Activity invite/share surface and explicit user action. Do not scrape a user's friends list or request private-message access.
- The backend remains responsible for room membership and permissions; Discord launch context is not a substitute for server validation.

## Compatibility and graceful fallback

- Keep the local AI and Pass & Play paths usable outside Discord.
- Do not assume desktop-only input. The client must support touch, mouse and keyboard, and responsive viewport changes.
- The Activity client must show a clear connection/authentication error instead of silently creating a fake online identity.
- Record the SDK version and client build version for diagnostics, without logging authorization codes or tokens.

## Implementation checklist

- [ ] Confirm Discord application ID and Activity capability.
- [ ] Choose and configure HTTPS client/API hosting.
- [ ] Add the official SDK dependency and pinned version.
- [ ] Implement the platform adapter.
- [ ] Implement backend authorization-code exchange and identity verification.
- [ ] Issue and validate Pen Fight sessions.
- [ ] Configure Activity URL mapping and redirect URLs.
- [ ] Test launch, refresh, expired session, unsupported browser, and mobile viewport.
- [ ] Verify no client bundle or logs contain the client secret or session signing key.

## Explicit non-claims

No Discord Activity can be launched from the current repository yet. There is no SDK integration, Discord app configuration, deployed client/API, verified Discord login, or party invite UI in this step.
