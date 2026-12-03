# RAV Website Frontend

## Current Behavior
The public React website is hosted by RavApi from `wwwroot`. Its only maintained source lives in canonical `RavApi/ClientApp`. The repository-root Dockerfile selected by the Unity Development Control Panel builds that source directly. The staging bundle packager copies the same source into the bundle's `api/ClientApp` directory and verifies every copied file hash; the staging Dockerfile builds that generated snapshot so the deployed bundle remains self-contained. `RavApi.csproj` publishes the built client into `wwwroot`. `Program.cs` serves the `wwwroot` beside the loaded API assembly so the Unity Development Control Panel can run its isolated build while retaining the project folder as its configuration working directory. The project file copies existing admin static files into that output too. `UseDefaultFiles`, `UseStaticFiles`, and the SPA fallback serve `/` and browser deep links. Because the public API also owns `GET /vehicles`, its HTML-navigation rewrite must execute before endpoint routing: GET/HEAD document requests accepting `text/html` serve the SPA, while JSON requests keep the legacy catalog API contract. Verify both `Accept: text/html` (HTML) and `Accept: application/json` (JSON) after API pipeline changes. `/admin` and all other API controller routes remain explicit.

Faction and vehicle names, descriptions, characteristics, prices, and visible roster come from `GET /site-data/catalog`. The research tree comes from `GET /site-data/tree?faction={code}`; hidden nodes are identity-redacted by the API. Existing images are mapped by stable vehicle code in the canonical `ClientApp/src/data/vehicleImages.json`; the build helper validates those files and generates the browser helper at `public/assets/vehicle-image-map.js`. New codes without an image use the neutral icon. The shared mapping is used in catalog cards, the home faction/roster views, visible tree nodes, vehicle detail and research-neighbor links, profile active/owned/researched/per-vehicle-stat rows, and the standalone admin users page (owned vehicles and image previews in vehicle pickers). No faction count, visible roster size, or graph links are hardcoded in the page components.

The About page reads the current map list from `GET /maps`. Vehicle detail pages place the robot image beside a compact, two-column specification list and display research requirements, then use existing account routes to research, buy, and select a machine. The player profile reads `/players/me` and `/players/me/statistics`, and can set an active machine or convert Free XP using existing endpoints. Profile and per-vehicle statistic thumbnails are keyed directly from API vehicle codes so they render independently of catalog request timing. The website does not offer sell/remove actions.

The vehicle catalog opens in compact, width-limited rows whose thumbnail and height closely match their contents, with faction, level, class, description, and available HP/damage/speed values. On narrow screens, rows use the full available width. The grid toggle remains available; search, faction/level filters, and detail links work in either view.

The research tree keeps its bottom-up, orthogonal API links. Robot nodes use compact 224×64 px landscape cards with the supplied image on the left and the machine name, level, and detail link on the right. Locked nodes use the shared `public/assets/locked-machine-silhouette.png` icon; visible machines continue to use the stable-code image mapping. The 32 px vertical gap gives each connector longer, clearer vertical runs while keeping a five-level branch shorter overall than the former portrait-card layout; the 30 px column gap and built-in zoom controls remain available when a larger catalog needs more room.

Login and registration call `/auth/web/*`. The API keeps access/refresh secrets in HttpOnly cookies and checks `X-RAV-CSRF` for website auth posts and unsafe cookie-authenticated requests. The browser keeps only the antiforgery request token in memory, shares concurrent token fetches, and retries an unsafe request once only when the API returns the explicit invalid-antiforgery response. Other API errors are returned without retry; JWTs are never stored in web storage.

The shared header uses the square RAV app icon at `/assets/icon.png` rather than the small-text wordmark, so the brand remains recognizable at desktop and compact mobile widths. The full wordmark remains available in the Media gallery.

The site supports English, Ukrainian, and Russian. API robot descriptions for the current visible catalog and known API labels are translated in `src/app/Language.tsx`. Player/vehicle/faction names remain as authored proper names. Media, roadmap, legal, and contact content remain local because there are no corresponding public APIs; the legal pages state that final studio-approved policy text is pending.

API-backed views show an accessible spinner/status message while data is pending. The profile waits for `/players/me` before showing account values and derives its combat-statistics loading state from the current player ID, so the first profile render does not flash placeholder zeroes before the request starts. Statistics results are tagged with that player ID and stale responses are ignored after the account changes. The home page, vehicle catalog, game map list, research tree, and vehicle research branch also expose loading and retry states. Login, registration, logout, profile refresh, vehicle actions, active-vehicle changes, and Free XP conversion show pending feedback and prevent duplicate submissions while an operation is running. Logout and clipboard failures are surfaced to the player.

## Owner Files
- `ClientApp/src/app/api.ts` - same-origin API client, CSRF token handling, and one-time website session refresh after 401.
- `ClientApp/src/components/SiteShell.tsx` - shared header/sidebar, compact brand icon, global search, locale selector, and logout action/error state.
- `ClientApp/src/app/Auth.tsx` - current-player session state and login/register/logout actions.
- `ClientApp/src/app/SiteData.tsx` - shared API catalog state, stable-code image lookup, and dynamic faction/vehicle mapping.
- `ClientApp/src/data/vehicleImages.ts` - typed stable-code lookup and neutral fallback; not a roster source.
- `ClientApp/src/data/vehicleImages.json` and `ClientApp/scripts/prepare-vehicle-images.mjs` - canonical icon map and validated static helper generator shared by the React site and admin HTML page.
- `RavApi/AdminPages/users.html` - user search, safe account inspection, resource/role/vehicle controls, and catalog-backed machine icon previews.
- `ClientApp/src/pages/HomePage.tsx` - faction visual cards and API-backed current roster.
- `ClientApp/src/pages/TechTreePage.tsx` - live graph rendering, dynamic faction tabs, and orthogonal bottom-up links.
- `ClientApp/src/pages/VehiclesPage.tsx`, `VehicleDetailPage.tsx` - catalog browsing, characteristics, research/buy actions, and active selection.
- `ClientApp/src/pages/ProfilePage.tsx` - current player data, aggregate/per-vehicle statistics, owned/researched vehicles, active selection, Free XP conversion.
- `ClientApp/src/pages/GamePage.tsx` - API map list and game-mechanics information.
- `ClientApp/src/app/Language.tsx` - EN/UK/RU dictionaries and persisted language selection.
- `ClientApp/src/components/Ui.tsx` and `src/styles.css` - shared accessible loading status/panel and animated spinner presentation.
- `RavApi.csproj` - copies built client files into publish `wwwroot` when `ClientApp/dist/index.html` exists.
- `../Dockerfile` - Unity-panel/API repository build; Node stage builds canonical `RavApi/ClientApp` and passes its `dist` to .NET publish.
- `../deploy/staging/api/Dockerfile` - builds the generated `ClientApp` included in a self-contained staging bundle.
- `../deploy/staging/package-staging-bundle.ps1` - copies the canonical website source into the staging bundle and SHA-256 verifies the copy.

## Development and Build
- Run `npm ci` and `npm run build` from canonical `RavApi/ClientApp` to produce the static bundle. Do not maintain a second frontend source tree in `deploy/staging`.
- Run `npm run lint` for the frontend lint pass. There is no checked-in browser/component test project; use a browser interaction pass for route navigation, search/filter/view controls, tree zoom/tabs, profile tabs, media lightbox, and non-mutating form controls.
- `npm run dev` proxies `/auth`, `/site-data`, `/vehicles`, `/user-vehicles`, `/players`, `/maps`, and `/leaderboard` to `http://localhost:5220` by default. Set `RAV_API_PROXY_TARGET` to a different local API origin when needed.
- For the integrated application, build the client, start RavApi from its project folder, and browse `/`; the project file picks up the local client bundle or the staging sibling bundle. An API host must be reachable for catalog/profile features. The site and API share an origin, so CORS configuration is not needed for the integrated site.
- The staging packager generates `api/ClientApp` from the canonical source in its temporary bundle workspace; `node_modules` and `dist` are excluded from that copy and the Docker build generates `dist`.

## Dependencies / Limits
- Public catalog and research graph use existing `Factions`, `Vehicles`, and `VehicleResearchRequirements` tables. Website login/profile/actions use existing session, player, ownership, research, and match participant tables.
- This integration adds no database migration or new API secret/configuration.
- API vehicle descriptions are stable-code keyed copy in `SiteDataController`; future catalog codes may use the translated generic class/branch fallback until reviewed copy is added.
- The API exposes aggregate match history, not a recent-match list, awards, or social login. The website does not invent these values.
- No automated frontend test suite is present. Validate with `npm run build`, `npm run lint`, `dotnet build`, and a browser interaction pass; these checks do not substitute for a real account login or safe verification of currency-spending/account-mutating actions.

## Staging Runtime Verification — 2026-11-30
- The Unity Development Control Panel builds from the repository-root `Dockerfile`, so that Dockerfile now runs the Node 22 frontend build and includes the resulting `wwwroot` in the API image.
- The API-only Netcup staging activation completed successfully. `GET /`, `/profile`, `/assets/icon.png`, the generated JavaScript and CSS bundles, and `/health/live` returned HTTP 200. The embedded browser rendered the home page and the signed-out profile route.
- The Dedicated Server, production environment, and database configuration were not changed by this website release.
