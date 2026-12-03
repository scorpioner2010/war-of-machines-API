# Authentication And Authorization

## Current Behavior
Users register and login with username/password over the HTTPS API. Passwords are hashed with BCrypt. Successful auth creates a persisted `UserSession`, returns a short-lived access JWT plus a rotating opaque refresh token, and includes a session id (`sid`). JWT validation requires signature, issuer, audience, lifetime, and an active matching PostgreSQL session; logout revokes the session. Refresh tokens are stored only as SHA-256 verification hashes.

The website uses separate `/auth/web/*` routes. It submits login/register data with an antiforgery request token, then receives short-lived access and rotating refresh tokens only as `HttpOnly`, `SameSite=Strict` cookies (`rav_access`, `rav_refresh`). The JWT bearer handler reads `rav_access` only when no `Authorization` header is present, so Unity/bearer clients keep their existing contract. On each validated JWT, the API checks the active server-side session and synchronizes the `user`/`admin` role claim from the current player row, so role grants and revocations apply to existing sessions without waiting for token expiry. The refresh cookie is path-limited to `/auth/web`; the website obtains a fresh request token from `GET /auth/web/csrf` and keeps that request token only in page memory. Unsafe requests carrying either website session cookie must include `X-RAV-CSRF`; existing bearer-only clients are unaffected. Global antiforgery middleware runs after cookie authentication so the authenticated principal matches the one associated with the issued request token. Website logout revokes the session by its refresh token even if the access cookie has expired.

Newly registered players start with MMR `0`, `1,000` Bolts, `500` Free XP, and `0` Adamant; registration also assigns the IA Skirmisher starter vehicle. Changing these defaults affects future registrations only, not persisted accounts.

Dedicated Servers use a separate `DedicatedServer` authentication scheme with `X-Server-Id` and `X-Server-Credential` headers. Server credentials are validated against a stored hash or protected bootstrap configuration and receive a `dedicatedServer` policy, never a player role. Connection tickets are opaque, 32-byte random values, stored only as hashes, bound to user/session/server, short-lived, and atomically redeemed once. Redemption returns a delegated player token to the server over HTTPS for profile, vehicle, and match-session API calls. Each token lasts 20 minutes; the server renews it before expiry through the dedicated-server-only endpoint, bound to an active player session and a ticket redeemed by that same server. Every API request still checks that the underlying player session is active, so logout revokes access immediately. The token does not grant server-only policy access.

## Owner Files
- `Program.cs` - JWT bearer registration/validation, website access-cookie fallback, antiforgery registration/validation, active-session check, auth schemes and policies.
- `Controllers/AuthController.cs` - bearer and website register/login, refresh rotation, logout, cookie lifecycle, DTO bounds, BCrypt password handling, starter vehicle auto-heal.
- `ClientApp/src/app/api.ts` - same-origin antiforgery request-token lifecycle and bounded retry for the website when the API explicitly rejects a stale token pair.
- `Controllers/ConnectionTicketsController.cs` - issue and atomic redeem of server-bound tickets.
- `Infrastructure/DedicatedServerAuthenticationHandler.cs` and `DedicatedServerCredentialValidator.cs` - separate server identity validation.
- `Infrastructure/JwtTokenService.cs` - configured access/delegated JWT issuance.
- `Models/Player.cs` - user auth/account fields: `Username`, `PasswordHash`, `IsAdmin`, currencies, profile state.
- `Data/AppDbContext.cs` - `Players` DbSet.

## Important Configuration
- `Jwt:Key` / `Jwt__Key` - startup-required signing key in `Program.cs`.
- Website cookie names and antiforgery header are fixed in `AuthController.cs` and `Program.cs`; no new secret or configuration value is required.
- There is no hardcoded JWT fallback. Startup fails when `Jwt:Key` is absent or shorter than 32 characters.
- `RequireHttpsMetadata = true`; issuer, audience, signature, lifetime, and signing key are all validated with 30-second clock skew.
- `Authentication:RefreshTokenLifetimeDays`, `Authentication:ConnectionTicketLifetimeSeconds`, and `Authentication:ServerDelegatedTokenMinutes` bound session/ticket lifetimes. Delegated player tokens default to 20 minutes (configurable 5–20) and are renewed for active server sessions before expiry.

## Dependencies
- `BCrypt.Net-Next` hashes and verifies passwords.
- `System.IdentityModel.Tokens.Jwt` creates tokens.
- `Microsoft.AspNetCore.Authentication.JwtBearer` validates bearer tokens.
- Database tables/entities: `Players`, `UserVehicles`, `UserVehicleResearches`, `Vehicles`.

## Routes / Contracts
- `POST /auth/register` and `POST /auth/login` return `{ token, refreshToken, expiresAtUtc }` for non-browser clients; both are rate-limited and validate username/password bounds (username 4–32, password 4–128).
- `POST /auth/refresh` rotates the refresh token and is rate-limited; the previous value is rejected. `POST /auth/logout` revokes the current `sid` session and is not charged against the credential-attempt rate limit.
- `GET /auth/web/csrf` returns a request token and stores the antiforgery cookie. `POST /auth/web/register` and `/auth/web/login` accept the same credentials and set website cookies without returning either secret in JSON. `POST /auth/web/refresh` rotates cookies; `POST /auth/web/logout` revokes the session and clears both cookies. All website auth posts require `X-RAV-CSRF`.
- The 10 requests/IP/minute `auth` limiter applies only to bearer and website login/registration, plus bearer-token refresh. CSRF-token retrieval, website session refresh/logout, and logout are deliberately excluded so session maintenance and cleanup remain available during login bursts.
- The React client coalesces concurrent CSRF token fetches and retries a website auth POST at most once only after the explicit `Invalid anti-forgery token.` response; it refreshes the token/cookie pair first. This does not relax server-side validation or retry ordinary API errors.
- All unsafe API requests authenticated by the website cookies require the antiforgery header; `SameSite=Strict` is defense in depth, not a replacement for this check. Do not place access or refresh tokens in `localStorage`, `sessionStorage`, page URLs, or logs.
- `POST /connection-tickets` requires a player JWT. `POST /connection-tickets/redeem` requires the Dedicated Server policy.
- `POST /connection-tickets/renew` is restricted to an authenticated Dedicated Server and renews a delegated token only for an active player session with a ticket already redeemed by that server.
- `/matches/start`, `/matches/{id}/end`, and Dedicated Server register/heartbeat/unregister require the Dedicated Server policy; player JWTs are rejected.
- Admin pages/log endpoints and `/admin-api/users/*` require the `admin` role. The standalone `/admin/users` page is served only through its protected direct URL and is not linked from public navigation. Account role changes, deletion, vehicle grants/removals, and balance/progression adjustments also require the `admin` policy; website-cookie POST/DELETE requests include `X-RAV-CSRF` through the existing global validation middleware. Role changes immediately affect subsequent requests because JWT validation reloads the role from the player row. Role changes and account deletions protect the current administrator and last administrator; account deletion is explicitly confirmed and rejected while the player is in an active match.

## Tests
- No checked-in test project exists. Local smoke coverage for register/profile, refresh rotation, logout revocation, server identity, ticket replay/concurrency, and server-only match access is recorded in `SECURITY_HARDENING_REPORT.md`.

## Notes For Future Changes
- Do not change JWT validation, token lifetime, claims, or protected/public route boundaries without updating this doc and `api-endpoints.md`.
- Login logs contain only the submitted username; passwords, JWTs, refresh tokens, tickets, and server credentials must never be logged.
- Website CSRF token generation depends on a writable ASP.NET Core Data Protection key ring. A key-directory permissions failure returns HTTP 500 from `GET /auth/web/csrf`, so login and registration cannot reach their POST endpoints; repair directory ownership without deleting keys.
