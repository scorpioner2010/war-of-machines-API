# Admin Minimal APIs

## Current Behavior
The app serves the React player website from the `wwwroot/index.html` SPA and static admin HTML from `wwwroot/admin`. Minimal routes serve the admin landing page and log viewer; `/` is now the public website instead of an admin redirect. Admin routes require the `admin` authorization policy. The logs page uses server-sent events to stream in-memory log entries.

## Owner Files
- `Program.cs` - maps website fallback plus `/admin`, `/admin/logs`, `/admin/logs/stream`, `/admin/logs/snapshot`, `/admin/logs/clear`.
- `wwwroot/admin/index.html` - static admin landing page; fetches `/unity-server/status`.
- `wwwroot/admin/logs.html` - static log viewer page; opens `EventSource('/admin/logs/stream')`.
- `ClientApp` - website React source; the staging Dockerfile runs its production build and the project publishes its `dist` files into `wwwroot`.
- `Logging/InMemoryLogSink.cs` - in-memory log event store used by admin log routes.

## Important Configuration
- Static files are enabled by `app.UseStaticFiles()`.
- Admin routes use `app.Environment.WebRootPath` or `AppContext.BaseDirectory/wwwroot` fallback to locate HTML files.
- Every admin route uses `.RequireAuthorization("admin")`; CORS is deny-by-default unless explicit origins are configured.

## Dependencies
- `InMemoryLogStore` supplies log snapshots and deltas.
- Browser `EventSource` consumes `/admin/logs/stream`.
- Admin landing page depends on `/unity-server/status` for server status display.

## Routes / Contracts
- `GET /` serves the public RAV website `index.html`.
- Website deep links with no matching file/controller route fall back to `wwwroot/index.html` for React Router.
- `GET /admin` serves `wwwroot/admin/index.html` or returns `404` text if missing.
- `GET /admin/logs` serves `wwwroot/admin/logs.html` or returns `404` text if missing.
- `GET /admin/logs/stream` returns `text/event-stream`; sends recent 200 logs once, then deltas every second.
- `GET /admin/logs/snapshot` returns recent 200 logs as JSON.
- `POST /admin/logs/clear` clears the buffer, records a "Log buffer cleared." event, and returns `{ ok = true, cleared = true }`.

## Tests
- No checked-in admin UI test project exists; local authorization smoke checks are listed in `SECURITY_HARDENING_REPORT.md`.

## Notes For Future Changes
- If admin routes become protected, update auth, endpoint, and deployment docs.
- Keep log JSON camelCase expectations aligned with `logging-observability.md`.
