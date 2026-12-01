# Startup And DI

## Current Behavior
`Program.cs` builds a .NET 10 ASP.NET Core API and serves the React website from the published `wwwroot`. Startup loads `.env.local`, resolves PostgreSQL, registers EF Core retry-on-failure, camelCase controllers, restrictive configured CORS, ProblemDetails, forwarded-header trust, built-in rate limiting, JWT bearer auth (including the website's HttpOnly access cookie), antiforgery validation, Dedicated Server auth, policies, and persisted sessions/tickets/server registry. Migrations and seed data run only when their explicit configuration flags are enabled; production defaults are disabled.

## Owner Files
- `Program.cs` - startup pipeline, DI registrations, middleware order, static/default files, website SPA fallback, `/vehicles` browser/API content negotiation, Swagger, JWT/CSRF validation setup, admin minimal endpoints, startup migration and seed execution.
- `Infrastructure/LocalEnvFileLoader.cs` - loads `.env.local` into environment variables before configuration values are used.
- `Infrastructure/DatabaseConnectionStringFactory.cs` - resolves `DATABASE_URL` or `ConnectionStrings:DefaultConnection` for Npgsql.
- `Data/SeedData.cs` - idempotent startup seed data.
- `Infrastructure/DedicatedServerAuthenticationHandler.cs` - server-only header authentication scheme.
- `Infrastructure/JwtTokenService.cs` - configured JWT issuance for access and delegated server-session tokens.
- `Infrastructure/ApiExceptionHandler.cs` - generic ProblemDetails response for unhandled exceptions.

## Important Configuration
- `DATABASE_URL` - preferred database setting; accepts PostgreSQL URL or Npgsql keyword connection string.
- `ConnectionStrings:DefaultConnection` / `ConnectionStrings__DefaultConnection` - fallback database setting.
- `Jwt:Key` / `Jwt__Key` - required at startup; missing/blank throws `InvalidOperationException`.
- `Logging:LogLevel` - framework logging levels in `appsettings*.json`.
- `Cors:AllowedOrigins` - explicit browser origins; an empty list allows no CORS origins. Unity is not authenticated by CORS.
- `ForwardedHeaders:KnownProxies` - only these proxy IPs may supply forwarded address/proto values.
- `Database:ApplyMigrationsOnStartup` and `Database:RunSeedOnStartup` - explicit startup switches, both false in base configuration.
- `Database:SeedDevelopmentFixtures` - separately gates the local demo account and match; false by default, including local Development. Enable only for a disposable test database.
- `Database:SslMode` / `Database:RootCertificate` - optional Npgsql TLS verification override and CA path.

## Dependencies
- `Microsoft.EntityFrameworkCore` with `Npgsql.EntityFrameworkCore.PostgreSQL`; retry-on-failure is enabled with 5 retries and 10 second max delay.
- Middleware order in `Program.cs`: exception handler, trusted forwarded headers, configured CORS, rate limiter, `/vehicles` HTML-navigation rewrite, default/static files, conditional Swagger, authentication, unsafe website-cookie request antiforgery validation, authorization, controllers, website SPA fallback, and protected admin minimal routes. Antiforgery validation runs after authentication so tokens are checked against the principal that received them.
- `AddAntiforgery` uses `X-RAV-CSRF` and the `rav_csrf` cookie. The website access/refresh cookie fallback is configured in JWT bearer events and the auth controller.
- Startup calls `db.Database.Migrate()` only when `Database:ApplyMigrationsOnStartup=true`, then seeds maps/vehicles only when `Database:RunSeedOnStartup=true`. The default test account/demo match additionally require `Database:SeedDevelopmentFixtures=true`, which is disabled by default in local Development.
- Dedicated Server registry, user sessions, and connection tickets are EF/PostgreSQL entities, not in-memory state.

## Routes / Contracts
- Controllers are mapped by attributes via `app.MapControllers()`.
- `GET /` and unmatched website paths serve the built `ClientApp` SPA from `wwwroot`; `/admin` and API controller routes remain explicit endpoints.
- Exact `/vehicles` GET/HEAD requests accepting `text/html` are rewritten internally to `/index.html` before static-file and controller routing; requests that do not accept HTML continue to reach the legacy JSON vehicle-catalog controller. This lets browsers refresh the catalog page without changing API clients.
- Minimal routes are documented in `minimal-apis.md`.

## Tests
- No checked-in test project exists; local security smoke scenarios are recorded in `SECURITY_HARDENING_REPORT.md`.

## Notes For Future Changes
- Any startup/middleware/DI change must update this file and any affected system doc.
- Do not add service registrations blindly; follow the explicit `Program.cs` pattern.
- Changing startup migration/seed behavior also requires updating `database-ef-core.md`.


## Stage 2 additions

When DataProtection:KeyDirectory is configured, Data Protection keys are persisted to that directory. Production fails closed unless an encryption PFX and password are configured; Compose mounts them as secrets and stores the key ring in its own writable volume. Staging mounts that volume at `/var/lib/rav-staging/data-protection`; both API Dockerfiles create and chown the exact target to `$APP_UID` before mounting. Existing named volumes keep their owner across image updates, so a root-owned volume requires an in-place one-time ownership repair. Never delete the key ring to fix permissions. Liveness and database-readiness minimal routes are registered anonymously. Readiness returns only a generic status and HTTP 503 when its database check fails.
