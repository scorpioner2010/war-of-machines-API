# API Endpoints

## Current Behavior
The API uses attribute-routed controllers plus protected minimal admin routes. JSON output is camelCase and ignores null values. Player JWT, Dedicated Server credentials, and admin role policies are separate. `GET /unity-server/status` remains public for discovery; server mutations and match mutations are server-only. The public RAV React website is served from `wwwroot`; unmatched browser routes fall back to its `index.html` while API and admin endpoints keep their mapped routes. The root `/vehicles` collision is content-negotiated: browser GET/HEAD requests accepting `text/html` receive the SPA document, while JSON/API requests keep the catalog response.

## Owner Files
- `Program.cs` - maps controllers, website SPA fallback, `/vehicles` browser/API content negotiation, admin minimal routes, Swagger UI, and cookie-auth CSRF validation.
- `Controllers/AuthController.cs` - `/auth` registration and login.
- `Controllers/SiteDataController.cs` - safe website catalog/tree payloads; unrevealed robot identities are redacted.
- `Controllers/PlayersController.cs` - `/players` authenticated profile, live history statistics, and active vehicle routes.
- `Controllers/UserVehiclesController.cs` - `/user-vehicles` authenticated ownership, research, purchase, sell, XP routes.
- `Controllers/VehiclesController.cs` - `/vehicles` catalog and tech tree link routes.
- `Controllers/MatchesController.cs` - `/matches` server-only match start/end and authenticated participant history.
- `Controllers/ConnectionTicketsController.cs` - player ticket issue and server-only ticket redemption.
- `Controllers/MapsController.cs` - `/maps` public map listing.
- `Controllers/LeaderboardController.cs` - `/leaderboard` authenticated rankings.
- `Controllers/UnityServerStatusController.cs` - PostgreSQL-backed server register/heartbeat/unregister and public discovery.

## Important Configuration
- `Jwt:Key` - required for protected endpoints.
- `Cors:AllowedOrigins` - explicit browser origins; empty by default.
- Swagger is available only in Development or when `Swagger:Enabled=true`.
- Login and registration (bearer and website routes), plus bearer-token refresh, use the built-in `auth` rate-limit policy (10 requests/IP/minute). CSRF-token retrieval, website session refresh, and logout routes are excluded so the limiter cannot block session cleanup.

## Dependencies
- Controllers depend directly on `AppDbContext`; server auth uses `DedicatedServerCredentialValidator` and ticket redemption uses `JwtTokenService`.
- `[ApiController]` provides automatic model binding behavior for controller actions.
- `[Authorize]` is set at controller level for players, user vehicles, matches, and leaderboard.

## Routes / Contracts
- GET /health/live — anonymous liveness check; returns only status=live without touching PostgreSQL.
- GET /health/ready — anonymous readiness check; returns status=ready only when PostgreSQL accepts a connection, otherwise status=not_ready with HTTP 503 and no connection details.
- `POST /auth/register` - anonymous/rate-limited; body `{ username, password }`; requires a 4–32 character username and a 4–128 character password, creates a player with starter state, and returns `{ token, refreshToken, expiresAtUtc }` for non-browser clients.
- `POST /auth/login` - anonymous/rate-limited; body `{ username, password }`; requires the same current username/password bounds and returns the same bearer session response for non-browser clients.
- `POST /auth/refresh` - anonymous/rate-limited; rotates an opaque refresh token and returns a new access/refresh pair.
- `POST /auth/logout` - current player JWT; revokes the persisted session; not charged against the credential-attempt rate limit.
- `GET /auth/web/csrf` - anonymous; issues an antiforgery cookie and returns a request token for website forms/API mutations.
- `POST /auth/web/register`, `POST /auth/web/login` - anonymous/rate-limited; accept the normal username/password body and antiforgery header, then set HttpOnly website session cookies instead of returning tokens to JavaScript.
- `POST /auth/web/refresh`, `POST /auth/web/logout` - website cookie flow; refresh rotates the server session, logout revokes it, and both require the antiforgery header; neither consumes the credential-attempt rate limit.
- JWT validation checks the active persisted session and synchronizes the effective `user`/`admin` role from the current player row, so admin grants and revocations apply to existing access tokens immediately.
- `GET /players/me` - JWT required; returns player currencies, active vehicle, owned vehicles, researched vehicles, and active/owned vehicle `enginePower` and `traverseAcceleration` values.
- `GET /players/me/statistics` - JWT required; aggregates the current player's persisted `MatchParticipant` history into overall battles/wins/losses/draws, win rate, kills, damage, reward totals, current account values, and per-played-vehicle statistics.
- `PUT /players/me/active/{vehicleId}` - JWT required; sets active owned vehicle.
- `GET /user-vehicles/me` - JWT required; returns free XP, owned vehicles, and each vehicle's `enginePower` and `traverseAcceleration`.
- `PUT /user-vehicles/me/active/{vehicleId}` - JWT required; sets active owned vehicle.
- `POST /user-vehicles/me/buy/{code}` - JWT required; buys a researched visible vehicle by catalog code using Bolts; hidden development-tree vehicles return `400`.
- `POST /user-vehicles/me/sell/{vehicleId}` - JWT required; sells owned vehicle for half purchase cost.
- `POST /user-vehicles/research/{vehicleId}` - JWT required; unlocks a visible vehicle, spending predecessor XP when required; hidden development-tree vehicles return `400`.
- `POST /user-vehicles/me/add-by-code/{code}` - JWT required; debug/free add by code for visible vehicles; hidden development-tree vehicles return `400`.
- `DELETE /user-vehicles/me/{vehicleId}` - JWT required; removes owned vehicle without refund.
- `GET /user-vehicles/xp` - JWT required; returns owned vehicle XP, `enginePower`, `traverseAcceleration`, and free XP.
- `POST /user-vehicles/{vehicleId}/convert-freexp` - JWT required; body `{ amount }`; moves free XP to an owned vehicle.
- `GET /vehicles?faction=&branch=` - public; JSON/API requests return the vehicle catalog filter, including `enginePower`, `traverseAcceleration`, and `isVisible`; hidden development-tree vehicles are included. Requests accepting `text/html` receive the RAV SPA document for direct catalog navigation/refresh.
- `GET /vehicles/{id}` - public; vehicle details, including `enginePower` and `traverseAcceleration`.
- `GET /vehicles/by-code/{code}` - public; vehicle details by code, including `enginePower` and `traverseAcceleration`.
- `GET /vehicles/{id}/research-from` - public; predecessor requirements for successor vehicle.
- `POST /vehicles/links` - admin policy required; creates tech tree link.
- `DELETE /vehicles/links/{id}` - admin policy required; deletes tech tree link.
- `GET /vehicles/graph?faction=` - public; visible and hidden tech tree nodes, including `enginePower`, `traverseAcceleration`, and `isVisible`, plus edges.
- `GET /site-data/catalog` - public website catalog; returns faction descriptions and visible robots with all catalog stats, image codes, descriptions, and predecessor XP requirements. Hidden robot identities are omitted.
- `GET /site-data/tree?faction={code}` - public website research graph; returns full visible nodes, redacted hidden node identities (only id/level/branch/faction), and research edges.
- `POST /matches/start` - Dedicated Server policy required; body `{ map, participants: [{ userId, vehicleId, team }] }`; the API validates users/owned vehicles and binds the match to the authenticated server.
- `POST /matches/{matchId}/end` - Dedicated Server policy required; server ownership and the stored roster are checked, rewards are transactional, and repeated calls return the already-finalized result without double rewards.
- `GET /matches/{matchId}/participants` - JWT required; lists the same stored participant-result fields. A `rewardsCalculated: false` item has no authoritative per-match currency breakdown and must not be displayed as a zero reward.
- `GET /maps` - public; lists maps.
- `GET /leaderboard/mmr?top=10` - JWT required; top players by MMR.
- `GET /leaderboard/free-xp?top=10` - JWT required; top players by free XP.
- `GET /leaderboard/vehicle-xp?top=10` - JWT required; top user vehicles by XP.
- `GET /unity-server/status` - anonymous; returns registered servers whose heartbeat is within `DedicatedServers:HeartbeatTimeoutSeconds`.
- `POST /unity-server/register` - Dedicated Server policy; creates/updates only the authenticated server record.
- `PUT /unity-server/{serverId}/heartbeat` - Dedicated Server policy; route id must match the authenticated server id.
- `POST /unity-server/{serverId}/unregister` - Dedicated Server policy; marks only the authenticated server offline.
- `GET /` and website deep links - public; serve the React website.
- `GET /admin`, `GET /admin/logs`, `GET /admin/logs/stream`, `GET /admin/logs/snapshot`, `POST /admin/logs/clear` - admin role required.
- `GET /admin/users` - admin role required; serves a standalone user-management page by direct URL only. It is intentionally absent from public navigation.
- `GET /admin-api/users?search=&page=1&pageSize=25` - admin role required; searches users by username or exact numeric ID and returns only account ID/name, creation date, admin flag, MMR, balances, and owned-machine count. Page size is 1–50; search length is capped at 64.
- `GET /admin-api/users/{userId}` - admin role required; returns the selected player's balances, MMR, battle count, owned machines and XP, and the 15 most recent admin adjustments.
- `GET /admin-api/users/vehicles` - admin role required; returns only visible catalog vehicles eligible for admin grants.
- `GET /admin-api/users/actions?take=50` - admin role required; returns the latest 1–100 audited account/role/vehicle actions.
- `POST /admin-api/users/{userId}/role` - admin role and website CSRF required for cookie sessions; body `{ isAdmin, reason }`; grants/revokes admin access, protects the current admin and last administrator, serializes role changes, and audits the action.
- `POST /admin-api/users/{userId}/vehicles` - admin role and website CSRF required for cookie sessions; body `{ vehicleId, reason }`; grants one visible catalog vehicle for free, records its research as unlocked, and makes it active if it is the player's first vehicle.
- `DELETE /admin-api/users/{userId}/vehicles/{vehicleId}` - admin role and website CSRF required for cookie sessions; body `{ reason }`; removes owned vehicle but keeps research, chooses an XP-highest replacement if the removed vehicle was active, and prevents removal of the last vehicle.
- `DELETE /admin-api/users/{userId}` - admin role and website CSRF required for cookie sessions; body `{ confirmationUsername, reason }`; requires exact username confirmation, disallows self/last-admin deletion and deletion during an active match, deletes user sessions/tickets and cascaded player/game records, and preserves a no-FK audit snapshot. Match participant history is deleted with the player.
- `POST /admin-api/users/{userId}/adjustments` - admin role and website CSRF required for cookie sessions; body `{ resource, amountDelta, vehicleId?, reason }`. Supported resources are `bolts`, `adamant`, `freeXp`, `mmr`, and `vehicleXp` (the last requires a machine already owned by the target). Non-zero deltas are bounded to ±1,000,000, balances cannot become negative or exceed Int32, and a 3–240 character reason is required. Successful changes and their before/after values are committed with a durable audit record in the same database transaction.

## Tests
- No checked-in test project exists. Local integration smoke checks cover the security-sensitive contracts and are listed in `SECURITY_HARDENING_REPORT.md`.

## Notes For Future Changes
- Public route changes require updating this file and the matching domain doc.
- `/players/me/statistics` is read-only and current-user scoped; it does not create an aggregate table because `MatchParticipant` is the source of truth.
- Unity is not a browser client; CORS is not an authentication mechanism. Keep server credentials and player tokens on their intended sides of the contract.
