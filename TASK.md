## 2026-11-26 — Netcup VPS staging deployment — IN_PROGRESS
- User request: deploy the RAV staging API and PostgreSQL integration to the newly active Netcup VPS alongside the Unity Dedicated Server; preserve production and all pre-existing changes.
- Scope: verify current API image/config and staging migrations, deploy only staging, keep PostgreSQL and API internal port private, preserve TLS and secrets handling.
- Acceptance: reachable HTTPS staging API, database readiness and auth/ticket/server registration/heartbeat integration, with limits documented.
- Current checkpoint: VPS SSH is reachable after host fingerprint match; Debian 13.8 x86_64, 4 vCPU, 8 GiB RAM; no API deployed. Existing working-tree changes must be preserved.
- Status: IN_PROGRESS; next inspect git state and current staging compose/image config before selecting deployment method.

### Ubuntu post-install access checkpoint — 2026-11-26
- Verified a password-authenticated SSH session to `root@62.83.120.40` using strict host-key checking and the dedicated known_hosts file.
- Remote output confirms `root`, `x86_64`, Ubuntu 24.04.5 LTS. Post-install SCP fingerprint had already matched the scanned ED25519 host key.
- Local Netcup Ed25519 private/public key pair is present inside the DPAPI vault JSON (`NetcupSshPrivateKey` / `NetcupSshPublicKey`); values were not displayed. This key is available for bootstrap admin access.
- No application deployment has run. Before host changes: verify keypair, patch the known placeholder in `prepare-host.sh` to consume the actual staging address/region, validate package/compose, then bootstrap and verify `ravadmin` key login before SSH hardening.
- **Status:** IN_PROGRESS.

### Runtime smoke cleanup checkpoint — 2026-11-26
- Dedicated Server now runs from the verified x86-64 staging release and listens on UDP 7770; service startup and initial health validation were separated to diagnose the first deployment rollback.
- Public HTTPS live/ready, PostgreSQL TLS, server register/heartbeat/status, temporary auth/profile/starter loadout, ticket issue/redeem/replay rejection, and backend match creation all passed.
- The smoke script EXIT cleanup then failed because it referenced undefined `RAV_STAGING_BOOTSTRAP_USER` and `RAV_STAGING_POSTGRES_DB` shell variables. The test user/match may still exist; remove only rows matching the generated `rav-smoke-<UTC timestamp>-<random>` pattern, verify zero remain, then fix script to use validated staging DB settings and rerun a cleanup validation.
- Remaining explicit skips: compatible FishNet DTLS probe and automated Unity gameplay client harness.
- Status: IN_PROGRESS.
- Follow-up: confirmed the failed smoke EXIT cleanup left exactly one `rav-smoke-*` test player and one match; removed only that temporary account's dependent rows and its match in a transaction. Post-cleanup database counts returned to Players=0 and Matches=0. The API/catalog tables remain.
- Fixed `smoke-test.sh` cleanup to derive the bootstrap role/database from staging configuration and to identify test match rows through the temporary player's participant rows, so cleanup does not depend on parsed match ID.
- Unity logger still reports a write failure for its relative `Logs/GameplayRuntimeDiagnostics.log` under the read-only release tree. Next route `Logs` to the existing writable staging log area and make the Unity release installer create this link for future releases.
- Fixed smoke test now passes end-to-end, including automatic cleanup: liveness/readiness HTTPS, PostgreSQL TLS, Unity UDP socket check, API server register/heartbeat/status, temporary account registration/login/JWT/starter profile, tickets and replay rejection, backend match creation, and player/match row removal. Explicit skips remain DTLS handshake and Unity client gameplay harness.
- Unity service is active after its release logs were routed through `/var/log/rav-staging/unity`; startup diagnostics now write successfully. The process is stable with UDP 7770 bound and no systemd restarts.
- Release-script validation caught a Windows CRLF line ending in the SCP copy: bash received a trailing carriage return in an executable argument and aborted before moving/switching the release. The active current symlink and running server were left untouched; normalize the shell script to LF, re-upload, and rerun the same-release deployment check.
- Release rollout with the LF-normalized script correctly staged a writable `Logs` symlink, but its health check queried UDP immediately after systemd restart and rolled back before Unity finished starting. The rollback restored the prior symlink and restarted the prior known-good release. Update `health-check-unity.sh` to wait a bounded interval for the UDP socket while failing immediately if systemd stops; then retry release validation.
- Backup/restore check passed: took a TLS-verified custom-format dump of the live staging DB, restored it with PostgreSQL 17 into a `--network none` container backed only by tmpfs, verified 13 public tables, Vehicles=21, Factions=2, Players=0, Matches=0, then allowed the disposable container to be removed.
- External UDP reachability is confirmed at the VPS NIC: a one-off uniquely marked datagram from the Windows host to 62.83.120.40:7770 was captured on eth0. This is not a DTLS handshake.
- The newly deployed Unity build emitted `gameplay_spawner_server_started` with active scene `Server`; `UnityTransport` bound 0.0.0.0:7770. After the process started, the public API status showed the real Unity server's `Unity server running` heartbeat. Map/gameplay client flow remains unverified.
- A 30-minute passive stability monitor is running; next prepare the client launcher and documentation, then collect the monitor result and final service/database state.
- Prepared a staging-only Unity Editor launcher that supplies only the verified HTTPS API URL, server certificate common name, and public CA path. Created a client guide; no Unity source/gameplay files or private credentials were changed.
- The bundle packager still writes `Runtime deployment: NOT STARTED` into generated BUNDLE-INFO. Since this staging environment is now live, make the generated note state that deployment status is tracked in the external progress document before creating the final refreshed bundle.
- Refreshed the full staging deployment archive with updated smoke/release/health-check scripts. Packager validated the 189-file Linux Unity payload, exact API source/snapshot hashes, archive manifest extraction, and SHA-256; sensitive-filename scan passed. Archive: `deploy/staging/artifacts/RAV-Staging-3B-20261125T194757Z.tar.gz` (SHA-256 recorded in Desktop docs).
- Existing API repo deployment plan/progress/checklist still end with the historical Altare-only state; append a dated Netcup live checkpoint so repository docs no longer report that no runtime is deployed.

## 2026-11-26 — Netcup staging deployment closeout — COMPLETED WITH CLIENT TESTS PENDING

- Completed isolated Netcup staging deployment: Ubuntu 24.04.5 x86-64, key-only ravadmin, firewall, Docker/systemd/logging/monitoring, HTTPS API, PostgreSQL 17, Unity Linux Dedicated Server.
- Created a fresh staging database with the current 9 EF Core migrations and system/game catalog seed only. No legacy players, profiles, progression, balances, vehicles, match history, or statistics were imported. Disposable test account and match rows were removed and zero counts verified.
- Verified PostgreSQL TLS/private network, API live/ready, server registration/heartbeat, auth/JWT/starter profile, connection ticket issue/redemption/replay rejection, backend match record, PG17 backup/restore, external UDP datagram arrival, 30-minute stability, and recovery after a controlled reboot.
- PostgreSQL/API ports are not public. No production endpoint/database or credentials were used. No paid add-on or destructive operation on an old database occurred.
- Remaining NOT VERIFIED: FishNet DTLS handshake, real Unity client ticket connection, live Map/match/gameplay (vehicles/bots/physics), and 20-slot performance. Server is left running.
- Bundle: deploy/staging/artifacts/RAV-Staging-3B-20261125T194757Z.tar.gz; SHA-256 d2b30525f7e940bf9aa887e1d3177613ffcef7e9a5e62b3fd520ce469ae595ee.
- Final operational status: deployment completed; staging runtime active; client/gameplay acceptance still requires an owner Unity Play test.

## 2026-11-26 — Commit readiness review — IN_PROGRESS
- User asks whether the current pending API and Unity changes can be committed manually.
- Scope: inspect both working trees and diff contents for intended staging changes, secrets, generated artifacts, and whitespace issues; do not commit, stage, reset, clean, or edit implementation.
- Acceptance: identify safe commit scope and any files that should be excluded or split; report tests/checks already available and remaining caveats.- Review result: branch main has no staged changes; 28 tracked paths are modified, with untracked deploy/staging/api/entrypoint.sh (required by the staging Dockerfile) and root TASK.md (local task journal). High-confidence secret-pattern scan found no matches. Production Compose uses the same secret filenames required by the shared root Dockerfile entrypoint, but that Dockerfile changes future production image builds and should be included only intentionally.
- Recommendation: commit the API staging implementation as a reviewed set, including deploy/staging/api/entrypoint.sh; omit root TASK.md unless the journal should be versioned. Build, Compose validation and staging smoke checks are recorded as passed. No commit or staging action was performed.
- Status: COMPLETED. Remaining caution: preserve review of shared Dockerfile behavior before any production image release.
## 2026-11-26 — Reinitialize local RAV database from zero — IN_PROGRESS
- User request: completely clear the local RAV development database and make it a fresh start comparable to a production first install.
- Scope: only the local PostgreSQL database used by the local RAV API. Recreate current schema through the supported EF Core migration path and retain only required catalog/system seed data; remove old local user/game records. No production, Netcup, other Docker databases/volumes, or source/config secrets may be touched.
- Acceptance: confirm exact local container/database/API target, initialize from current migrations and required system seeds, verify user/player/match tables are empty, and keep local API connected to that database. Do not launch Unity Client.
- Start: 2026-11-26 (Asia/Manila).
- Status: IN_PROGRESS. Next read database system docs, inspect local Compose/API startup and migration/seed behavior without displaying secret values, then reset only the verified local database.
- Discovery: the exact local Compose project is `war-of-machines-local`, service `postgres`, bound only to `127.0.0.1:5433`, and backed by named volume `war-of-machines-local_war_of_machines_postgres_data`. The current RAV API Compose file resolves to the same project name and volume. The old container is stopped; local API/server processes and local listeners are absent. Separate exited `rav-local-*` staging containers exist and will remain untouched.
- Seed finding: local Development currently enables migrations, catalog seeding, and the predictable demo fixture account/match. To keep a clean production-like reset after API restart, disable only `SeedDevelopmentFixtures`; migrations and required system catalog seed remain enabled.
- Configuration decision implemented: changed only the local `Database:SeedDevelopmentFixtures` default to false; preserved Development migrations and catalog seeding. Updated startup, database and configuration system docs so a restart will not recreate a demo account or match.
- Before reset: API and Dedicated Server processes were absent; local Postgres container was exited. Current RAV Compose config confirms the exact named volume identity of that local DB and loopback-only host binding. The separate `rav-local-*` staging containers/volumes are explicitly excluded.
- Next: start the verified local Compose PostgreSQL service, verify database/role identity and existing schema, then drop/recreate only `war_of_machines_local`, start the local API with current Development migrations/catalog seed, and verify zero user/game rows.
### Completion checkpoint — 2026-11-26 (Asia/Manila)
- Recreated only local `war_of_machines_local` using the existing loopback-only Compose PostgreSQL 16.15 service. The existing Docker volume was retained; no other database/container was stopped, deleted, or changed.
- API startup applied all 9 migrations present in the current `RavApi/Migrations` source and ran only the normal system/game catalog seed. Final counts: Factions=2, Maps=2, Vehicles=21, VehicleResearchRequirements=19; Players=0, Matches=0, MatchParticipants=0, UserVehicles=0, UserVehicleResearches=0, UserSessions=0, ConnectionTickets=0, DedicatedServers=0.
- Disabled `Database:SeedDevelopmentFixtures` in local Development so later API restarts do not recreate the demo user/match. Updated the API startup/database/configuration system docs; migration and catalog seeding remain enabled.
- The local API remains running from `Start-LocalPostgresApi.ps1`; `/health/live` and `/health/ready` both returned HTTPS 200 without skipping TLS validation. PostgreSQL is healthy and published only on `127.0.0.1:5433`.
- Validation: current config JSON parsed; current migration count matches 9 source migrations; final row-count queries passed; `git diff --check` passed (only existing line-ending notices). The first EF query for `__EFMigrationsHistory` logged an expected failure because the freshly created DB had no migration table yet; migrations then completed and readiness returned 200.
- Netcup/production and separate exited `rav-local-*` containers were not touched. Unity Dedicated Server and Client were not started. No tests, commit, or push were run.
- Status: COMPLETED.

## 2026-11-26 — Local API shared Netcup PostgreSQL tunnel configuration — IN_PROGRESS
- User request: keep Local API and Netcup API on the same `rav_staging` PostgreSQL database; Local API connects through a protected SSH tunnel using the existing SSH identity/secure vault, keeps PostgreSQL TLS verification enabled, and never auto-migrates or seeds development fixtures.
- Scope: only local API Development configuration and its system documentation if required by the panel integration. Never change the remote database or Netcup services; preserve all current dirty changes and secrets outside Git.
- Acceptance: local API config targets loopback end of the tunnel, migrations and fixtures disabled, API reports an incompatible schema instead of altering it, TLS verification remains on, no credentials/log secrets, and status can verify both local API and shared Netcup DB.
- Start: 2026-11-26 (Asia/Manila).
- Status: IN_PROGRESS. Next inspect existing API config/docs and panel's secure tunnel helper, then make only configuration/documentation changes needed for this behavior.
### Completion checkpoint — 2026-11-26 (Asia/Manila)
- Implemented the tunnel-only local database override with PostgreSQL `VerifyFull`, server-name validation, and disabled local startup migrations/seeds/fixtures. Added clear pending-schema failure handling and updated the API system docs.
- Validation: API build passed in an isolated output folder (0 warnings/errors); staging Compose validation passed and PostgreSQL has no published host ports.
- Local runtime is not verified: an unmanaged `RavApi.exe` owns localhost ports 7216/5220 and does not answer HTTPS readiness. It was left untouched; no local API process was replaced.
- Status: PARTIALLY COMPLETED — code/build verified; runtime requires the existing owner to release or deliberately relocate the occupied Local API ports.

## 2026-11-26 — Complete Local/Netcup control panel runtime validation — IN_PROGRESS
- User authorizes stopping PID 18232 only after confirming it is the old project `RavApi.exe` occupying localhost 7216/5220; user also authorizes project process/service start/stop and fixes. Preserve all uncommitted work; never touch PostgreSQL data, production, or Git history.
- Scope: verify/stop only that confirmed Local API process; start Local API through the panel using the verified Netcup PostgreSQL SSH tunnel; start Local Dedicated Server; verify status/heartbeat, Stop All, restart without rebuild, and Local/Netcup switching; remove only proven-dead panel code.
- Acceptance: practical component checks pass, code remains minimal/stable, existing API/Dedicated Server buttons function; no client launch, commit, or push.
- Prior checkpoint: API isolated build passed; Compose validation passed; API shared-DB tunnel/TLS and migration-disable code was prepared; current local runtime was blocked by the process on the API ports.
- Next: verify the current PID/path/ports anew; use the existing isolated build if intact; fix only concrete runtime blockers and record validation.
- Status: IN_PROGRESS.

## 2026-11-26 — Resume Local/Netcup control-panel runtime validation — IN_PROGRESS
- User confirmed the Windows Firewall prompt was dismissed with Cancel and authorized completing Stop All, restart without rebuild, and Local/Netcup switching; leave panel in Local with API and Dedicated Server running. No Client launch, commit, or push.
- Resume from the existing verified Local state. Do not repeat successful health checks/builds; use the panel, verify stopped state, restart with Build disabled, switch Local → Netcup → Local, then leave Local API and Dedicated Server Ready.
- Start: 2026-11-26 (Asia/Manila). Status: IN_PROGRESS.
### Completion checkpoint — 2026-11-26 (Asia/Manila)
- Completed panel-driven Stop All. The operation reported the Local API and Dedicated Server stop sequence completed; it also stopped only the loopback SSH tunnel helper and explicitly left Netcup PostgreSQL running. API status refreshed to Stopped; no data/service changes were made remotely.
- Re-ran Execute All in Local with Build unchecked and Start checked. Live Log explicitly said the API build was skipped and the existing build was used. The protected loopback PostgreSQL tunnel restarted, API reached Ready, and the Windows Dedicated Server reached Ready with registration/heartbeat verification. No Client launch or rebuild occurred.
- Switched Local → Netcup → Local. Netcup refresh reported PostgreSQL, API, and Dedicated Server Ready; returning to Local applied the Local API/DTLS settings and the fresh panel status showed PostgreSQL, Local API, and Local Dedicated Server Ready. Unity Editor was not restarted.
- Final state: Local selected; API Ready; Dedicated Server Ready; PostgreSQL Netcup Ready; Build checkbox off; Client not launched. No implementation code changed in this continuation. No commit or push.
- Status: COMPLETED.

## 2026-11-26 — Clearer registration validation and server errors — IN_PROGRESS
- User request: set minimum login and password lengths to 4 characters, and make server responses explain the reason for failures in the Unity client instead of showing raw/unhelpful responses.
- Scope: trace registration DTO validation and Unity registration response handling; preserve existing auth/security behavior except the requested length floor; return/display safe, actionable validation messages. Do not expose secrets or change unrelated flows.
- Acceptance: login and password each accept 4+ characters and reject shorter values with a clear reason; API returns explanatory validation errors; Unity UI displays a human-readable cause for failed registration/login responses. Run focused API/client compilation or tests available without launching a multiplayer client.
- Start: 2026-11-26 (Asia/Manila). Status: IN_PROGRESS.
- Implementation checkpoint: API `RegisterRequest` and `LoginRequest` now require Login length 4–32 and Password length 4–128, with explicit validation messages; applied to canonical AuthController and staging API snapshot while preserving existing unrelated starter-data edits in the snapshot.
- Unity `RegisterManager` now converts ASP.NET validation `errors`, ProblemDetails `detail/message/title`, plain-text auth failures, and empty/network responses into concise human-readable messages instead of forwarding raw JSON or blank text to the popup.
- Changed files: `Assets/Game/Scripts/API/Endpoints/RegisterManager.cs`; `RavApi/Controllers/AuthController.cs`; `deploy/staging/api/RavApi/Controllers/AuthController.cs`. No schema, database, service, or gameplay changes.
- Next: inspect the focused diff, compile the API into an isolated output and confirm Unity Editor recompilation, then record results and remaining deployment limitation.
### Completion checkpoint — 2026-11-26 (Asia/Manila)
- Registration and login now enforce Login 4–32 characters and Password 4–128 characters; API validation text names the field and accepted range. The canonical API controller and staging source snapshot are aligned for validation; unrelated starter balances in the staging snapshot were preserved.
- Unity auth handling now extracts ASP.NET validation messages and ProblemDetails details, keeps plain server messages readable, and supplies concise HTTP/network explanations when the response has no usable body. Raw validation JSON is no longer passed to the auth popup.
- Validation: canonical API `dotnet build --no-restore` succeeded with 0 warnings/errors; `git diff --check` passed in both repositories with only existing line-ending notices. Unity Editor compilation and live registration were not verified: the Editor log predates the client edit and the active Windows view is a Google identity check, which was left untouched. No API deployment/restart or database write was performed; the running service needs the updated API build to use the new server-side minimum.
- Status: COMPLETED (source implementation complete; Unity compile/live activation remain unverified).

### Resume checkpoint — registration still fails to connect — IN_PROGRESS
- User reports the Unity Play Mode popup now says “Could not connect to the server. Check your connection and try again.” Screenshot shows Local mode, API/Server statuses Ready, and Play Mode prevents environment/service changes.
- Scope: diagnose the active Unity API URL/TLS/network path and distinguish a stale status indicator from an API transport/endpoint error. Do not submit registration, create accounts, change credentials, or stop/restart services unless a concrete safe fix requires it.
- Start: 2026-11-26 (Asia/Manila). Next inspect the configured API address without secrets, current listeners/health endpoints, and recent Unity/API logs; then fix the smallest root cause.
- Diagnostic finding: current Unity `Editor.log` records libcurl `Curl error 28` after exactly 2000 ms. `RegisterManager` configured a 2-second local auth timeout. Local API HTTPS `/health/live` and `/health/ready` return 200 (108 ms / 330 ms); a deliberately invalid registration is rejected with HTTP 400 in 21 ms, and a nonexistent-user login returns HTTP 401 in 676 ms without creating an account. The failure therefore occurs only on slower real registration work (player plus starter-data database calls through the remote PostgreSQL tunnel), not at API reachability or TLS health.
- Decision: raise only the local authentication request timeout to 20 seconds and map UnityWebRequest's timeout/certificate errors to clear popup messages. The local API is still running an older build, so rebuild/restart only the Local API through the existing panel after exiting Play Mode; do not touch Netcup services or create a user.

### 2026-11-26 follow-up — Local API activation pending
- Registration connection error was traced to Unity's 2-second Local request timeout (Editor.log Curl error 28 at 2,000 ms); API health endpoints themselves returned HTTPS 200.
- API auth DTOs in canonical source and staging snapshot enforce login 4–32 and password 4–128 with explicit validation messages. A deliberate invalid short registration payload returns HTTP 400 quickly; no account or database write was created.
- The running Local API is an older build and must be rebuilt/restarted through the Unity Development Control Panel to activate the new validation rules. Unity is currently in Play Mode; its panel blocks service changes until Play Mode exits. CUA could not attach to the native Unity window, so no service was restarted.
- No Netcup service or database was changed. Next: after Play Mode exits, Build API and Start API in Local mode; verify health and only invalid-payload validation, never a valid registration.
- Status: IN PROGRESS; no commit/push.
### 2026-11-26 follow-up — Local API rebuilt and running
- Unity Development Control Panel Build API and Start API both completed in Local mode. Active `RavApi.dll` came from the isolated build directory `%LOCALAPPDATA%\RAV\DevelopmentControlPanel\Logs\LocalApiBuilds\api-20261126T143121313`.
- Panel reports Local API Ready; protected PostgreSQL tunnel remains loopback-only on port 15432. Startup explicitly disabled migrations and development fixtures.
- Strict-TLS checks: `/health/live` HTTP 200 (95 ms), `/health/ready` HTTP 200 (287 ms).
- A short invalid registration payload returned HTTP 400 with clear 4-character minimum messages for login and password. It did not create an account or write a valid registration.
- No Netcup services or database data were changed; no commit/push. Account creation remains untested by design.
- Status: local API validation fix active.
## 2026-11-26 — Rewrite recent commit subjects (requested)
**Request:** Review the latest 10 commits in each of the RAV API and Unity repositories, identify what each commit changed, and replace vague subjects with clear, accurate names.
**Scope:** API repo and Unity repo; preserve all file/tree changes and commit order. Do not create new content commits. Inspect local working-tree changes before rewriting. Do not rewrite commits outside the most recent 10 per repository. Check remote divergence before deciding whether local rewording can be safely synchronized.
**Acceptance:** 20 recent commits reviewed; each gets a concise, evidence-based subject; branch trees remain unchanged; final status and any remote synchronization limitation reported. No unrelated edits.
**Status:** IN_PROGRESS.
### Commit subject review checkpoint — 2026-11-26
- Reviewed the latest 10 first-parent commits, including source/config/docs diffs and generated-only commits. All are unsigned, single-parent commits. `main` exactly matches `origin/main`; only this task's uncommitted `TASK.md` journal edit is present.
- Proposed subjects, newest to oldest:
  1. `Prepare RAV staging API startup and release tooling` — 4d506d8
  2. `Rebrand the API as RavApi and move to .NET 10` — 8fde90d
  3. `Increase Nova biped vehicle engine power` — d7ef0a1
  4. `Harden API authentication, tickets, and server credentials` — 906eab0
  5. `Add Codex local API log placeholders` — f24f966
  6. `Add vehicle engine power data and migration` — 9228d6d
  7. `Refresh checked-in API build artifacts` — eea3f49
  8. `Add player statistics and vehicle roster endpoints` — c87cc27
  9. `Persist match rewards in participant results` — ce82830
  10. `Add vehicle traverse acceleration data` — 9b0fde2
- Rewriting local subjects changes commit IDs. Because all 10 are already on `origin/main`, synchronizing them would require a force update of remote `main`; do not push without explicit approval. Next: rewrite local commit objects while preserving tree, author, and committer metadata; verify exact tree equality and keep working-tree changes.
- Status: IN_PROGRESS.
### Commit subject rewrite — completed locally — 2026-11-26
- Rewrote subjects for the latest 10 commits on local main after reviewing each commit's changes.
- Verified each rewritten commit retains the original tree, parent sequence, author/committer metadata, and commit message body; only the first subject line changed.
- Preserved existing uncommitted work. No content files were changed by the history rewrite.
- origin/main remains untouched. Local main is now 10 commits ahead and 10 behind because rewritten history has new hashes; publishing it would require a force update of origin/main.
- No push performed. Status: LOCAL REWRITE COMPLETED; REMOTE SYNCHRONIZATION NOT DONE.

## 2026-11-27 — Diagnose and repair Netcup deployment workflow — IN_PROGRESS
- **Request:** Local mode works; Netcup/server workflow fails. Reproduce and fix the failures so the server deployment workflow completes reliably, using the Development Control Panel and existing deployment tooling.
- **Scope:** Diagnose the screenshot failure at Netcup API image build, trace Execute All/API/server sequencing, correct root causes, and run focused real staging checks. Preserve user changes and do not alter the database, production, security settings, or paid resources.
- **Acceptance:** Identify exact build/deploy/start failure; fix the smallest relevant cause; verify API image build and the selected remote workflow through real panel logs/status checks; report any parts not safely or technically verifiable.
- **Start:** 2026-11-27 (Asia/Manila). **Status:** IN_PROGRESS.
- **Next:** Inspect current worktree, active panel/full logs and deployment/build configuration; reproduce only the failing Netcup step before making changes.

### Diagnostic checkpoint — 2026-11-27 (Asia/Manila)
- Screenshot/live operation log confirms Netcup API image build failed before any upload or remote change: Docker could not open the desktop-linux named pipe because it did not exist.
- Local Docker Desktop 29.8.2 was already installed but not running. Its configured context is desktop-linux. Started the existing Docker Desktop application; the Linux engine now responds to docker info.
- Inspected Docker containers after startup: all listed containers were already exited, including old local RAV services. No container was started/stopped, no volumes/data were touched, and no remote service changed.
- The panel currently has no daemon startup path before running docker build. Plan: add a bounded preflight that starts the already-installed Docker Desktop only when the Linux engine is unavailable, waits for docker info to report linux, and returns a specific error if the engine cannot become ready. Then build the image via the panel and continue the selected staging workflow.
- Status: IN_PROGRESS; API image build and remote workflow have not yet been retried.
### Implementation checkpoint — 2026-11-27 (Asia/Manila)
- Changed Unity Editor panel: before Netcup API image build, it now probes Docker for an active Linux engine, starts the existing Docker Desktop only if needed, and polls readiness with a 120-second bound. Failure messages now identify missing/unready Docker Desktop rather than silently treating every engine absence as an API build error.
- Source diff is limited to Assets/Editor/RAVDevelopmentControlPanel.cs; focused git diff --check passed. Unity Editor is open and not in Play Mode; Editor.log has no C# compilation errors after the reload.
- The Linux Docker engine is currently running, so the next non-destructive check is to build and inspect the staging API image. No deployment or remote service change will occur during that check.
- Status: IN_PROGRESS.
### Validation checkpoint — 2026-11-27 (Asia/Manila)
- Docker Linux engine 29.8.2 became ready on desktop-linux. The staging API image built successfully from the API repository using the same Dockerfile/build context as the panel: rav-api:staging-20261126172515, linux/amd64, manifest digest sha256:8b8c0fae3744c726144842489e09ef0137b044e4d003ec29e0b758b29d586ab7. The Dockerfile is multi-stage; runtime only copies published output, health probe, and entrypoint. .dockerignore excludes env files, private keys, certificates, and production secrets.
- Panel's 01:23:28 Netcup refresh passed HTTPS API health, PostgreSQL SSH health, and fresh Dedicated Server heartbeat.
- Strict-host-checked SSH read-only check returned the Dedicated Server systemd service active; remote ss showed RAVServer.x86_64 bound to UDP 7770 on 0.0.0.0.
- No staging API/server service was restarted or deployed. No database writes, container starts, or volume changes occurred; existing containers remain exited.
- The Unity panel source change compiled/reloaded without reported C# errors and focused git diff --check passed. The full Execute All button was not safely retried: Computer Use detected simultaneous user input and an unrelated browser sign-in surface became foreground, so UI input was stopped to avoid touching that session.
- Remaining: actual post-fix panel Build/API + Deploy/Start orchestration has not been observed end-to-end. The underlying Docker build and current remote readiness are verified; keep task IN_PROGRESS until the panel operation is safely rerun.
- Additional image configuration check: the API appsettings connection string is empty; runtime image does not inherit production credentials from appsettings. No secret values were printed or uploaded.
- Current result: the original failure cause is handled in source, a real Linux/amd64 API image build passed, and the live staging server/API/database are healthy. Remaining acceptance item is an actual post-fix Execute All panel run; no active deployment was needed to resolve the local Docker-engine prerequisite.

### Completion checkpoint — 2026-11-27 (Asia/Manila)
- Fixed the staging API activation guard in deploy/staging/scripts/activate-api-image.sh: the helper is invoked from the restricted incoming directory, so it now explicitly establishes /opt/rav-staging before loading lib.sh. The explicit rav_staging database guard remains active.
- Bash syntax validation and focused diff checks passed.
- Verified through the Unity panel workflow: fresh API image built, staged, and activated with rollback protection; HTTPS health/readiness passed. PostgreSQL and Caddy were not restarted and the database schema/data were not changed.
- Result: the Netcup API activation step and complete staging workflow passed. No commit or push.

## 2026-11-27 — Add correlated diagnostics for post-battle API failures — IN_PROGRESS
- **User request:** Instrument the backend API to help diagnose a Unity `Server API is not available!` popup after ~10-minute battles, in coordination with Unity client and Dedicated Server logs.
- **Scope:** Trace existing ASP.NET request logging, exception handling, authentication/session expiry, and match result/profile endpoints. Add safe structured diagnostics correlated by request trace and match/session identifiers where available. Never log authorization headers, tokens, passwords, connection strings, or request bodies. Do not change API behavior, schema, production, or Netcup services.
- **Acceptance:** API logs record method/route, status, duration, trace ID, authenticated user identifier where safe, and sanitized exception category; endpoint/service logs identify match/result completion failures. Keep expected client validation/auth responses at appropriate levels and avoid high-volume body logging. Build passes; no commit/push.
- **Start:** 2026-11-27 (Asia/Manila). **Status:** IN_PROGRESS.
- **Next:** Inspect API logging setup and the match completion/result/profile endpoints after reading this journal.

- 2026-11-27 CHECKPOINT: Added focused API request and auth failure diagnostics with safe request/flow IDs, and match-finalization outcome logs. Compile and diff validation remain.

- 2026-11-27 COMPLETE: API and Unity assemblies compile successfully; git diff --check passes in both repositories. No live API/server, database, Netcup service, or Git history was changed. Match-end diagnostic code is ready for the next rebuilt/restarted run.

## 2026-11-27 — Investigate API failure on post-match disconnect — COMPLETE
- **Request:** Correlate the newly instrumented API logs with the user's latest Disconnect-after-battle failure. Inspect API-side recent logs and any confirmed endpoint/auth/DB failure before proposing a fix.
- **Scope:** Read-only diagnostics first; change API source only if evidence establishes API ownership. No data/schema, production, or Netcup service changes; preserve existing dirty work; no commit/push.
- **Acceptance:** Root cause supported by current logs; if API bug exists, fix and build; otherwise identify client/network lifecycle owner and report exact next action.
- **Start:** 2026-11-27 (Asia/Manila). **Status:** COMPLETE.
- **Result:** Correlated requests show `/players/me` returned HTTP 401 shortly after match completion while the match-end endpoint returned HTTP 200; API health stayed up. The configured delegated access-token lifetime was five minutes, shorter than a normal match plus return-to-menu/profile refresh. Raised the default/configured lifetime to 30 minutes (clamped to 5–60); active player-session checks remain on every request, preserving immediate logout revocation.
- **Validation:** API build passed with 0 warnings and 0 errors. Local API was rebuilt through the existing panel workflow, restarted, and both HTTPS health endpoints returned 200. The panel confirmed fresh Dedicated Server registration/heartbeat. The staging deployment copy was updated in source but Netcup was not redeployed or restarted; no database/schema changes or commit/push.

## 2026-11-27 — Set match delegated token to 20 minutes — IN PROGRESS (local gameplay validation pending)
- **User request:** Reduce the Dedicated Server delegated access-token lifetime used for battles to 20 minutes while Unity automatically refreshes the player's separate main-menu token.
- **Scope:** Keep the existing ticket/session validation and rotating refresh-token behavior. Update the API default, local/staging configuration, and deployment docs. Do not touch live Netcup services or database data.
- **Acceptance:** New delegated tokens use 20 minutes with safe bounds, API builds cleanly, client refresh contract remains supported; no commit/push.
- **Start:** 2026-11-27 (Asia/Manila). **Status:** IN_PROGRESS.
- **Validation checkpoint:** API build passed (0 warnings/errors); the updated Local API is running and strict-TLS live/ready health checks return 200. The renewal route is registered and denies unauthenticated requests with 401. No environment override for the delegated token lifetime is set; source and appsettings default/clamp it to 20 minutes. The Unity server build has the renewal client, and local Dedicated Server heartbeat is fresh. A successful authenticated renewal and 20-minute elapsed-time test remain unverified without an active player session. The staging snapshot build was skipped after `--no-restore` found no assets file; no deployment or live Netcup service change.
- **Checkpoint:** Confirmed the player access token and server delegated token are separate. Client receives a rotating player refresh token but never calls `/auth/refresh`; server connection persists through ReturnToMainMenu and uses the ticket delegated token for menu profile/vehicle operations. A fixed 20-minute delegated TTL without server renewal would break menu operations after 20 minutes. Add a dedicated-server-authenticated renewal endpoint bound to an active user session with a redeemed ticket for that server; update Unity server session renewal scheduling.
- **Implementation checkpoint:** Added `POST /connection-tickets/renew`, requiring dedicated-server auth, an active UserSession, and a redeemed ticket bound to that server. Redemption now returns token expiry; delegated token default and maximum are 20 minutes. Mirrored API source and staging deployment snapshot; updated auth/config docs. No migration or live deploy.

## 2026-11-27 — Commit and publish API/Unity work — COMPLETED
- **User request:** Commit the API and Unity work with clear commit subjects, then push both repositories.
- **Scope:** Inspect each repository's branch/upstream, staged and unstaged changes, and recent history. Commit only coherent requested project work with separate descriptive subjects. Never discard changes; do not force-push or overwrite remote history without explicit approval.
- **Acceptance:** API and Unity changes are committed with clear names and pushed to their configured remotes if normal fast-forward publication is safe. Report commit IDs and any remaining unpublished work.
- **Start:** 2026-11-27 (Asia/Manila). **Status:** IN_PROGRESS.
- **Result:** API commit `604ef33 Add match diagnostics and 20-minute token renewal` and Unity commit `4a9445db Stabilize RAV multiplayer and local workflows` were created and pushed to their GitHub `main` branches using normal fast-forward pushes.
- **Validation:** In each repository, local `HEAD` matches `origin/main`; staged diff checks passed before commit. No force push was used.
- **Excluded local files:** This task journal remains uncommitted. The API repository also has generated `deploy/staging/api/RavApi/obj/` output untracked and excluded from the commit.

## 2026-11-28 — Visualize the current robot progression tree — COMPLETED
- **User request:** Analyze the current robot research tree and produce a visual representation showing which robot unlocks which, including concept/ghost robots, so the user can design a revised progression later.
- **Scope:** Inspect API catalog/graph and any progression seed data as needed to corroborate the client view; create a current-state diagram only. Do not alter migrations, schema, catalog data, player data, or API behavior.
- **Acceptance:** The artifact lists progression nodes with their current tier/status and depicts every prerequisite edge, distinguishing playable robots from concept entries. Verify node and edge counts against authoritative source data.
- **Start:** 2026-11-28 (Asia/Manila). **Status:** IN_PROGRESS.
- **Result:** Captured the current graph from the read-only staging API endpoint `GET /vehicles/graph` and cross-checked it against Unity's graph presentation and API seed data. The inline diagram in the task response shows all current unlock paths, costs, tiers, and playable/concept status. No database, catalog, migration, or runtime files were changed.
- **Validation:** 21 nodes and 19 unique edges; 8 playable (`isVisible=true`) and 13 concept/unavailable (`isVisible=false`). Iron Alliance: 10 nodes (4 playable, 6 concepts); Nova Syndicate: 11 (4 playable, 7 concepts). There are two level-1 roots, one per faction; every node is reachable and all edge endpoints resolve.
- **Limitation:** This records the currently served staging progression. The requested redesign and database migration have not started.
- **Completed:** 2026-11-28 (Asia/Manila).
## 2026-11-28 — Rename robot catalog entries in API and staging database — IN_PROGRESS
- **User request:** Apply the user's 22 selected technical designations to existing robots in the RAV API/catalog and database, preserving the agreed research-tree placement; report when complete.
- **Scope:** Inspect current API vehicle catalog, progression records, migrations, and database target; rename catalog records in source and staging data only. Preserve vehicle IDs, stats, faction/tier/research relationships unless a name-specific reference must be updated. Never modify production. Do not commit/push.
- **Acceptance:** Establish the exact existing record count and mapping, update API source and staging database consistently, use a reversible/safe migration or data update as appropriate, verify every name and unchanged relationships, build/validate API and run `git diff --check`.
- **Start:** 2026-11-28 15:31 Asia/Manila. **Status:** IN_PROGRESS.
- **Initial constraint:** The prior verified staging graph journal records 21 robot nodes (Iron Alliance 10, Nova Syndicate 11), while the user's selected list has 22 names. Inspect the current catalog before applying names; do not silently create/delete a robot or discard a selected name.
- **Read-only validation:** API seed source and live staging `GET /vehicles/graph` both contain 21 vehicle records (10 Iron Alliance, 11 Nova Syndicate). The user's selected list contains 22 names. The extra `N-19` name was used for a T3 concept placeholder in the prior diagram, but no such vehicle currently exists in source or staging. The current database also still has the original 19 progression links; the new diagram's topology has not been applied.
- **Working tree before implementation:** pre-existing `deploy/staging/api/RavApi/obj/` untracked; this task added only its required journal entry so far. No source/catalog/migration/database changes made.
- **Status:** BLOCKED — need the owner to choose whether to leave `N-19` unused or create a new T3 concept (which requires a source for its stats), and whether this pass should also replace current progression links with the approved diagram. Next: wait for that clarification, then update the same task entry and continue without repeating completed read-only checks.

### Resume checkpoint — 2026-11-28 — owner clarified mapping scope
- Owner authorized selecting one name to omit and expanded scope to Unity resource/file names, with no broken references and generic/data-driven vehicle metadata.
- Decision: omit `N-19 Brimstone`; it was only the speculative extra concept node and is not an existing API record. Use the remaining 21 names for the 21 existing robot IDs. Apply the previously approved research-tree arrangement with the speculative node omitted (21 vehicles remain: 10 IA / 11 Nova). Preserve every vehicle `Code`/ID, stat, ownership/progression FK, and tier unless the approved arrangement explicitly changes edge rows; leave purchases/user history untouched.
- Resume status: IN_PROGRESS. Next inspect Unity system docs and code/data references, then implement source + reviewed reversible data migration and safe Unity asset rename strategy.
- **Owner clarification received:** remove `N-19 Brimstone` rather than create a 22nd concept robot. Resume with 21 designations for 21 current records. The new research layout is approved; omit the speculative extra concept and preserve the existing 21 vehicle identities and all stats.
- **Status:** IN_PROGRESS. No source, Unity asset, or database writes have been made yet.

## 2026-11-28 — Vehicle catalog rename continuation — COMPLETED
- Correction to the earlier task entry: the approved research tree has 19 edges (9 Iron Alliance and 10 Nova Syndicate), not 17.
- Updated all 21 API seed names and made explicit seed reconciliation match the approved 19-edge tree. Stable vehicle codes/IDs and all stats/prices/classes remain unchanged.
- Added reversible guarded migration `20261128120000_RenameVehicleCatalogAndResearchTree`; it changes only catalog display names and research links. User ownership, player research state, and other records remain untouched.
- Applied only this migration to the verified `rav_staging` database after checking all previous migrations were current. Saved and validated backup at `/var/backups/rav-staging/postgres/rav-staging-20261128T075320Z.dump`.
- Live staging verification: 21/21 names and IDs match, all 19 target links and XP costs match, HTTPS `/health/live` and `/health/ready` both return 200; API, Caddy, and PostgreSQL are healthy. No API/PostgreSQL service restart or production change.
- API `dotnet build --no-restore`: passed with 0 warnings/errors. Mirrored the updated seed and migration into the staging build context. Existing untracked `deploy/staging/api/RavApi/obj/` remains untouched.
## 2026-11-28 — Balance hidden T3/T4 robot characteristics — IN_PROGRESS
- **User request:** Balance the hidden robots so their stats fit their levels.
- **Scope:** Inspect the 13 hidden catalog robots, current stat curve/roles, and prior balancing decisions; preserve names, IDs/codes, levels, visibility, prices, ownership/research data, and the approved progression graph. Change only combat characteristics that need level-appropriate tuning. Do not touch production.
- **Acceptance:** A defensible, consistent T3/T4 progression curve; matching API seed and staging `rav_staging` data; no unrelated data changes; relevant build/validation and diff checks.
- **Start:** 2026-11-28 (Asia/Manila). **Status:** IN_PROGRESS.
- **Next:** Read API system documentation and current task history; compare hidden robots against visible tier references and existing balance rules before deciding concrete stat changes.
### Balance review — 2026-11-28
- Compared every hidden T3/T4 robot against its same-class predecessor and the documented visible T1/T2 baselines.
- The current catalog is monotonic for core progression: hidden units generally gain HP, armor, DPS, penetration, and/or role utility. Colossus T4s trade a smaller DPS increase for substantial survivability; scouts retain lighter HP/armor for view and mobility.
- No numerical balance target or tier-power formula exists in the project docs. No seed, migration, database, or Unity values changed pending confirmation of the desired power curve.
- Proposed default: preserve class/role identity and target roughly +20–30% combined combat effectiveness from T2 to T3 and +15–25% from T3 to T4, allowing a deliberate scout/guardian/colossus tradeoff. Rebalance only outliers against that curve.
- Status: AWAITING BALANCE CURVE CONFIRMATION.

## 2026-11-28 — Full hidden T3/T4 robot rebalance — IN_PROGRESS
- User clarified that all 13 hidden robots need a complete re-balance from scratch.
- Established role-aware DPS targets by tier; revised hidden HP, armor, projectile damage/reload, penetration, view, aim/accuracy, ammunition, and selected movement values. Kept IDs, names, levels, classes, prices, visibility, research graph/XP, and player progress unchanged.
- Updated `RavApi/Data/SeedData.cs`, both balance references, and added guarded reversible `20261128150000_RebalanceHiddenRobotStats` migration. Mirrored seed/migration into the staging Docker build context.
- Local .NET build succeeded with 0 warnings/errors. Staging DB identity and old migration state were confirmed; pre-change DB backup and guarded staging migration remain pending.
- Completion: applied the guarded data migration to `rav_staging` after creating and validating `/var/backups/rav-staging/postgres/rav-staging-20261128T111710Z.dump`.
- Verified the public staging catalog returns all 13 hidden robots with the new HP/DPS/penetration/view values; `health/live` and `health/ready` both returned healthy. Catalog remains 13 hidden + 8 visible, with 19 research links.
- API, Caddy, and PostgreSQL container IDs stayed unchanged; no service restart, production change, Unity edit, or user progression change was performed. Local API build and `git diff --check` passed. Gameplay feel remains for the owner's Unity playtest.
- Status: COMPLETE.

## 2026-11-29 — Check whether vehicle selling exists — IN_PROGRESS
- **User request:** Determine whether the game currently implements selling tanks/robots.
- **Scope:** Read-only search of API and Unity purchase/inventory/UI code for sale, refund, scrap, or vehicle-removal flows. No code or data changes.
- **Acceptance:** State whether a complete sell flow exists, where it is implemented if present, and what happens to currency/ownership/research.
- **Start:** 2026-11-29 (Asia/Manila).
- **Status:** IN_PROGRESS
- **Discovery:** `UserVehiclesController` has authenticated `POST /user-vehicles/me/sell/{vehicleId}`. It checks ownership and refuses to sell the last vehicle, returns 50% of catalog `PurchaseCost` as Bolts, removes ownership, and if the sold vehicle was active selects another owned vehicle with the highest XP. A separate DELETE endpoint removes an owned vehicle without refund.
- **Discovery:** Unity's `UserVehiclesManager.Sell` builds and sends the POST request, but a full `Assets/Game` reference search found no UI/gameplay caller or Sell control in the current game scenes/scripts.
- **Result:** Sale logic exists on the API and the Unity HTTP wrapper exists, but normal in-game selling is not currently wired to a button/action. The endpoint itself is authenticated and directly callable.
- **Validation:** Read controller implementation, endpoint docs, Unity API wrapper; searched game C#, scenes, prefabs, and assets for sell/refund references. Read-only; no code or data changed.
- **Status:** COMPLETED
- **Completed:** 2026-11-29 (Asia/Manila).

## 2026-11-29 — Propose level-based research XP and purchase prices — IN_PROGRESS
- **User request:** Propose XP unlock requirements and Bolt purchase prices for every robot at levels 2–4, within the user's tier ranges, with stronger robots priced higher. Provide the proposal first; do not change data yet.
- **Scope:** Inspect the current vehicle catalog, class/level and combat stats, purchase prices, and research XP requirements. Return an explicit per-robot proposal, preserving all gameplay data until approved.
- **Acceptance:** Every Level 2/3/4 robot has proposed XP and Bolt values within the specified ranges, ordered sensibly by relative strength; no project or database changes.
- **Start:** 2026-11-29 (Asia/Manila).
- **Findings:** There are 6 Level 2, 9 Level 3, and 4 Level 4 robots. Research XP is deducted from the owned predecessor robot, not from account Free XP. Level 3/4 entries currently have `IsVisible=false`, so proposed values are for their future release unless visibility rules change. Match Bolt rewards cap at 10,000.
- **Initial proposal:** Superseded by the refined, unique values below.
- **Refined proposal recorded to user (XP / Bolts):** L2 — TZ-23 101F 920/45,300; TZ-42 1,230/53,800; YUG Titan 1,470/59,700; N-17 970/46,700; ARGUS-7B 1,180/51,900; Cormorant 8C 1,420/57,600. L3 — BR-160 2,760/108,700; BR-174 Deadlock 2,380/100,400; R30-Halberd 2,470/98,600; R42-Glaive 7B 2,720/116,800; P-8 Null Compass 2,560/102,300; VX-44/2 2,310/90,500; ZR-22 Knifepoint 2,350/94,700; S-404 Firebreak 2,630/112,500; A-93 Graveward 2,790/119,600. L4 — 77-V Seeker 6,240/161,300; Blackline-09 Mk. II 7,120/198,700; V-88/R Northstar 7,640/219,400; M-03 Sundown 7,920/229,600.
- **Result:** Recommendation provided for every Level 2–4 robot, ordered by role-aware strength; no game source, database, or runtime values changed.
- **Status:** COMPLETED
- **Completed:** 2026-11-29 (Asia/Manila).

## 2026-11-29 — Reduce YUG Titan frontal hull armor — IN_PROGRESS
- **User request:** Reduce YUG Titan's hull armor value from 102 to 90.
- **Scope:** Change only `HullArmorFront` for `ia_l2_colossus` / YUG Titan in API source and staging `rav_staging`, preserving hull side/rear armor and all other fields. Do not touch production or player data.
- **Acceptance:** Seed and staging catalog agree on front hull armor 90; all adjacent stats remain unchanged; reversible guarded migration; no service restart unless required.
- **Start:** 2026-11-29 (Asia/Manila).
- **Implementation:** Updated only `HullArmorFront` to 90 in API seed and staging build context; retained side/rear armor at 66/46. Updated the YUG Titan characteristics table. Added reversible, guarded migration `20261129120000_ReduceYugTitanHullFrontArmor` in both migration directories.
- **Backup:** Created and validated `/var/backups/rav-staging/postgres/rav-staging-20261128T201036Z.dump` before the staging change.
- **Deployment:** Applied the migration through the staging-only migrator. The active API, PostgreSQL, Caddy, and Unity server services were not restarted; no production database or player data was changed.
- **Validation:** API catalog reports YUG Titan hull armor `90/66/46`; `/health/live` and `/health/ready` both returned 200; staging service monitor reports API, PostgreSQL, Unity service, and UDP socket healthy. Local API build passed with 0 warnings/errors; `git diff --check` passed (only existing line-ending notices).
- **Status:** COMPLETED
- **Completed:** 2026-11-29 (Asia/Manila).

## 2026-11-29 — Apply approved robot prices and research XP — IN_PROGRESS
- **User request:** Update the API catalog and database to the approved unique Bolt prices and per-robot research XP requirements for all Level 2–4 robots.
- **Scope:** Apply only the 19 approved vehicle purchase prices and 19 progression-edge XP requirements to API seed, catalog documentation, staging Docker build context, and isolated Netcup `rav_staging`. Preserve all other stats, graph links, player data, and production.
- **Acceptance:** All 19 catalog prices and XP edges match the approved values; every value is unique and within the user’s level range; reversible guarded migration; staging health preserved; no API/PostgreSQL restart.
- **Start:** 2026-11-29 (Asia/Manila). **Status:** IN_PROGRESS.
- **Implementation checkpoint:** Updated all 19 `PurchaseCost` values and 19 `SyncLinks` XP requirements in `RavApi/Data/SeedData.cs`; mirrored the seed and new migration into `deploy/staging/api/RavApi`. Updated `robot-characteristics.md`, `vehicles-and-research.md`, and `database-ef-core.md`. Added guarded reversible migration `20261129130000_UpdateVehiclePricingAndResearchCosts`; its Up/Down require the exact previous/target catalog state and preserve all other fields and graph edges. The prior YUG Titan armor changes remain intact.
- **Local validation:** `dotnet build RavApi/RavApi.csproj --no-restore` succeeded with 0 warnings/errors. Staging source/migration mirrors have matching SHA-256 hashes.
- **Backup:** Created and validated staging-only PostgreSQL backup `/var/backups/rav-staging/postgres/rav-staging-20261128T203321Z.dump`.
- **Deployment:** Applied only `20261129130000_UpdateVehiclePricingAndResearchCosts` to `rav_staging` through the isolated staging migrator. No API, PostgreSQL, or production service was restarted or modified.
- **Live validation:** Staging HTTPS API reports all 19 target catalog prices and all 19 progression edges exactly as approved; all 19 prices and all 19 XP values are unique. YUG Titan reports 59,700 Bolts and retains hull armor 90/66/46. `/health/live` and `/health/ready` returned 200; staging monitor reports API, PostgreSQL, Unity service, and UDP socket healthy. `git diff --check` passed with only line-ending notices.
- **Status:** COMPLETED
- **Completed:** 2026-11-29 (Asia/Manila).

## 2026-11-29 — Apply vertical robot levels and rebalance catalog prices — IN_PROGRESS
- User approved the proposed XP/Bolt balance after clarifying that levels are determined by vertical graph position, bottom to top.
- Scope: Update the API seed and staging `rav_staging` for the 19 non-starter robots: vertical Level, unique PurchaseCost, and incoming research-edge XP. Mirror seed/migration into the staging Docker context and update relevant catalog docs. Preserve names, stable codes/IDs, all combat stats, visibility, graph topology, player accounts/progress, and production.
- Acceptance: 21 catalog robots have levels matching the approved bottom-up rows; all 19 prices and research costs equal the approved proposal; a reversible guarded migration applies only to `rav_staging`; API remains healthy without unnecessary service restart; no commit/push.
- Start: 2026-11-29 (Asia/Manila). **Status:** COMPLETED.
- Implementation: API seed and deployment source now use the approved bottom-up levels, unique prices, and incoming-edge XP for all 19 non-starters. Level 1 remains the two free starters; tree nodes are Level 2–5. Added reversible guarded migration `20261129140000_ReclassifyVehicleLevelsAndPrices`; it updates only `Vehicles.Level`, `Vehicles.PurchaseCost`, and `VehicleResearchRequirements.RequiredXpOnPredecessor`, preserving identity, stats, visibility, topology, and player data. Updated the Ukrainian catalog reference and EF migration notes; clarified that stable internal codes do not encode the current level.
- Migration guard correction: First migration attempt detected that the database's existing XP for `ia_l3_colossus_mastodon → ia_l4_colossus_dreadnought` was 7,640, not the expected 7,580. The transaction refused before any data update. Corrected the migration's old-state guard to 7,640 while retaining the approved 7,580 target; the subsequent migration completed successfully.
- Backup: Created and validated `/var/backups/rav-staging/postgres/rav-staging-20261128T224614Z.dump` before applying the migration.
- Deployment: Copied the reviewed seed/migration to the isolated `/opt/rav-staging` source and ran only its guarded `rav_staging` migrator. The staging API, PostgreSQL, and Caddy services remained healthy and were not restarted. No production or player data was changed.
- Validation: `dotnet build RavApi/RavApi.csproj --no-restore` passed with 0 warnings/errors. HTTPS API returned all 21 expected catalog entries; all 19 levels/prices and all 19 graph edges/XP values match the approved values, with unique prices and XP. Levels are distributed 1:2, 2:5, 3:6, 4:6, 5:2. `/health/live` and `/health/ready` both returned HTTP 200. Staging seed/migration mirrors were SHA-256 checked; `git diff --check` passed (only existing line-ending notices).
- Completed: 2026-11-29 (Asia/Manila). No commit or push.

## 2026-11-29 — Prepare War of Machines GDD and website content — IN_PROGRESS
- User request: Analyze the current game and prepare a GDD plus polished, unusual website copy and supporting site/profile documents in a separate Desktop folder.
- Scope: Read-only inspection of current Unity gameplay/client/server and RavApi contracts/data; document implemented capabilities separately from planned website features. Do not change gameplay, API, database, production, or Git history. Create new Markdown documents only in the requested Desktop deliverable folder and append this journal entry.
- Acceptance: A source-grounded game overview/genre, GDD, ready-to-use Ukrainian website copy, and clear requirements/limits for website login and player profile/statistics; cite inspected project paths and avoid claiming unimplemented features as live.
- Start: 2026-11-29 (Asia/Manila). Status: IN_PROGRESS.

## 2026-11-29 — Complete War of Machines GDD and website content — COMPLETED
- Read-only API review used SeedData.cs, AuthController.cs, PlayersController.cs, LeaderboardController.cs, and MatchesController.cs to document the live source contract for factions/catalog, account validation, profile/statistics, leaderboards, and match results.
- Deliverables saved under Desktop/War of Machines Website Content. Website profile/login is specified as future website work; the API provides authenticated current-user profile and aggregate statistics, but no user-facing recent-match-history route was found.
- No API, database, staging/production service, build, commit, or push changes.
- Validation: six Markdown deliverables exist and were checked for expected headings and unresolved placeholder markers. No runtime tests were requested or run.
- Completed: 2026-11-29 (Asia/Manila).

## 2026-11-29 — Re-ground RAV GDD in current project source — IN_PROGRESS
- User correction: use current Unity/API source as the authority, not old conversation or legacy docs; do not use an assumed official game title.
- Scope: verify current API data/auth/profile/match contracts directly from source, then correct Desktop documents and persist the naming rule.
- Acceptance: source-backed GDD and website package use RAV only as a working label until the official title is supplied; no API/database/runtime changes.
- Start: 2026-11-29 (Asia/Manila). Status: IN_PROGRESS.

- Source checkpoint: current SeedData defines Iron Alliance and Nova Syndicate, 21 vehicles, current branching links/costs, and visible-vs-hidden catalog state. AuthController exposes 4–32 username and 4–128 password validation; PlayersController exposes authenticated /players/me and /players/me/statistics aggregates. Vehicle model still has Range(1,4) although two seeded concept records are Level 5; documented as a code/data mismatch, not silently normalized.

## 2026-11-29 — Re-ground RAV GDD in current project source — COMPLETED
- Re-read current API models/controllers/SeedData and verified the Unity project configuration and gameplay contracts directly. Current Unity productName is RAV.
- Rewrote the Desktop package in RAV Website Content; documented actual catalog, profile/statistics routes, auth validation, match rewards, and the Level 1–5 model/seed mismatch.
- Updated global Codex memory so future branding is taken from current PlayerSettings or direct confirmation, never from legacy folder/script labels.
- Validation: old Desktop folder renamed; six Markdown files present; no obsolete assumed title or unresolved placeholder markers in package.
- No API/database/build/staging/production changes. No runtime tests run. Completed: 2026-11-29 (Asia/Manila).
- Supersedes the earlier documentation entry that used an assumed public title.

## 2026-11-29 — Format RAV Game Design Document as Word — IN_PROGRESS
- User request: Professionally format the current source-grounded RAV GDD and save a Word document that reads like an experienced game designer prepared it.
- Scope: Use the current GDD as the content authority; improve document structure, editorial clarity, typography, tables, navigation, and pagination. Do not invent features or alter game/API/database source.
- Acceptance: A polished Ukrainian `.docx` saved beside the current RAV documentation, all content remains source-grounded, and every rendered page passes visual inspection.
- Start: 2026-11-29 (Asia/Manila). Status: IN_PROGRESS.
- Next: Read the document-creation guidance, inspect the current GDD and output folder, author the Word version, render all pages, visually review and correct layout, then close this entry.
- Discovery: the current GDD is `C:\Users\TorasPC\Desktop\RAV Website Content\GAME_DESIGN_DOCUMENT.md`, written from current Unity/API source in Ukrainian-adjacent English, and no Word version exists yet. It contains the verified match configuration, combat loop, roster/progression graph, profile/economy scope, technical architecture, and current source mismatches.
- Editorial decision: create a Ukrainian Word edition with a clear cover, navigable Word heading styles, compact comparison tables for configuration/rosters/progression, restrained black/navy/bronze styling, and page-number footer. Preserve all source qualifications; do not add lore or unimplemented features. Keep the Markdown source unchanged.
- Validation plan: create with the bundled Python runtime, render every page with the packaged DOCX renderer, visually inspect all page images, correct and rerender if needed.
- Initial render attempt: the canonical DOCX renderer could not start because `soffice.exe` is absent from the workspace dependency bundle. The failure occurred before conversion; no page output was produced. Read the renderer troubleshooting guide and checked the configured dependency tree; it contains no bundled LibreOffice executable. Next, check whether a Word-based export is available and use it only to produce page images for the required visual review.
- Editorial update from user: omit robot-by-robot research prerequisites and individual machine characteristics from the GDD. Replaced the detailed progression graph with a short bottom-up branching-system description and aggregate visible/hidden catalog counts; removed the characteristic list. The separate game-balance detail is not duplicated here.
- Deliverable: `C:\Users\TorasPC\Desktop\RAV Website Content\RAV_GAME_DESIGN_DOCUMENT.docx` (editable Word document, Ukrainian, six rendered pages). The existing Markdown GDD remains unchanged.
- Layout: restrained cover, document metadata, consistent heading hierarchy, compact project/match/economy/roster/system tables, repeating table headers, and page-number footer.
- Validation: python-docx reopened the final file; required sections are present, no specific robot names or prerequisite-edge table remain, and all six Word-rendered page images were visually reviewed. Tables and page breaks are clean. The packaged renderer could not locate bundled LibreOffice, so Word exported the PDF and the bundled Poppler renderer created the review images. No game/API/database source or runtime services were changed.
- Result: professionally structured Word GDD saved. No further implementation or runtime testing was part of this documentation task.
- Status: COMPLETED
- Completed: 2026-11-29 (Asia/Manila).

## 2026-11-29 — Git history lookup for visible RAV robot names — IN_PROGRESS
- User request: Check the API repository first for historical names and current names of the eight visible robots (four per faction).
- Scope: Read-only inspection of the API repository's current catalog and Git history. Do not edit, stage, commit, reset, deploy, or change local/staging/production data. The required journal entry is the only planned write.
- Acceptance: Verify the API repo and working tree, inspect current visible entries and prior revisions/rename commits, and report only evidence-backed mappings; otherwise state the limit clearly.
- Start: 2026-11-29 (Asia/Manila).
- Repository: `D:\Programing\ServerProjects\rav-api`. Root `AGENTS.md` and this `TASK.md` have been read. Existing task history contains recent catalog level/pricing changes; these do not authorize any data changes.
- Current phase: Before API Git analysis; record the working-tree state, then trace the eight visible machine identities/names through history.
- Next: Inspect relevant `SeedData.cs` and catalog models, Git history for the involved IDs/name fields, then close this entry with commit evidence and caveats.

### Progress — current API catalog confirmed
- The current API `RavApi/Data/SeedData.cs` contains the eight visible records (`IsVisible = true`) with stable faction/role `Code` values and distinct current display `Name` values. This directly exposes the identity/name pairing to check in history.
- API working tree was clean apart from the task-journal edit made for this lookup.
- Next: trace each current display name and the eight stable codes through Git history to find when/if the display names changed.

### Completion — visible robot display-name renames
- Git commit `c3d33d1e417b9a705c0866ca63586852d5020c1f` (`2026-11-28`, `fix dev tree`) is on `main` and changes the eight visible API seed display names. The `Code` identities remain the same; the `Name` fields changed.
- Iron Alliance: `IA Skirmisher` → `TZ-18`; `IA Strider` → `TZ-23 101F`; `IA Bulwark` → `TZ-42`; `IA Juggernaut` → `YUG Titan`.
- Nova Syndicate: `Nova Wisp` → `N-16 Whitecap`; `Nova Flicker` → `N-17`; `Nova Aegis` → `ARGUS-7B`; `Nova Titan` → `Cormorant 8C`.
- Verified the old/new pairs in the commit diff, current names in `RavApi/Data/SeedData.cs`, and matching current identity/display names in the Unity tree fixture. The seed entries have `IsVisible = true`; no hidden robots are included.
- API repo state before lookup was clean; the only change now is this required `TASK.md` record. No API code, database, staging, production, commits, or refs were changed.
- Result: historical names and current display names confirmed from Git.
- Status: COMPLETED. Completed: 2026-11-29 (Asia/Manila).

## 2026-11-29 — Rename Nova starter display name to N-4 Whitecap — IN_PROGRESS
- **User request:** Rename N-16 Whitecap to N-4 Whitecap in the API and database, and reconcile the website content package in `C:\\Users\\TorasPC\\Desktop\\RAV` with this correction.
- **Scope:** Update API catalog seed, a guarded reversible database migration, relevant API/domain documentation, and supplied RAV documentation. Preserve stable code `nv_l1_starter`, all stats/research/visibility/player data, the production database, and unrelated existing work. Inspect configured DB target before any live application.
- **Acceptance:** API seed and documentation show N-4 Whitecap; future migration updates only the display name for code `nv_l1_starter`, with safe exact-state guards and rollback; current non-production DB is updated only if verified; supplied docs and website use N-4 while retaining that the current catalog snapshot is not a permanent faction/roster cap.
- **Start:** 2026-11-29 18:54:23 Asia/Manila.
- **Current state:** Root and API-local AGENTS/TASK were read; API Git status is on `main` with prior journal-only change present. The current API project is `D:\\Programing\\ServerProjects\\rav-api`.
- **Next:** Read API database/deployment guidance, inspect API seed/migration patterns and DB environment without exposing secrets, then implement and verify the API/database path and reconcile RAV documents.

### Completion — N-4 Whitecap API and staging database rename — COMPLETED
- Canonical API seed and isolated staging source now name `nv_l1_starter` as `N-4 Whitecap`; the stable code and all other vehicle fields remain unchanged.
- Added reversible guarded migration `20261129150000_RenameN16WhitecapToN4Whitecap.cs`. The guard fails if the starter row is missing or has an unexpected name and changes only `Vehicles.Name`.
- Built the API successfully with `dotnet build RavApi/RavApi.csproj --no-restore --nologo` (0 warnings, 0 errors). The staging mirror hash matches the canonical migration.
- Verified the isolated host/config identifies `rav_staging`, created and validated backup `/var/backups/rav-staging/postgres/rav-staging-20261129T111850Z.dump`, and confirmed the only pending EF migration was this rename. Applied it with the explicit staging-only migrator guard.
- Direct database read returns `nv_l1_starter|N-4 Whitecap` and records the new migration ID. Staging `GET /vehicles` returns 21 items with N-4 Whitecap; `/health/live` and `/health/ready` return HTTP 200. API, Caddy, and PostgreSQL stayed healthy and were not restarted.
- Updated API catalog/database documentation and reconciled the Markdown/Word materials under `C:\Users\TorasPC\Desktop\RAV`; no old display-name occurrence remains there. Production was not accessed or changed. No commit or push.
- Final status: **COMPLETED**.
## 2026-11-29 — Check serving the RAV website from RavApi — IN_PROGRESS
- User clarified the exact target: `D:\Programing\ServerProjects\rav-api\deploy\staging\api\RavApi`. They ask whether this API project can host the RAV frontend and let it call existing server logic such as research-tree/catalog endpoints.
- Scope is read-only inspection of ASP.NET Core static-file/SPA configuration and relevant endpoints. Do not copy frontend files, edit API source, change database/services, or deploy.
- Acceptance: state whether hosting in this project is technically supported, identify the existing relevant endpoint(s), and explain what frontend integration is still needed.
- Start: 2026-11-29 21:22:12 (Asia/Manila).
- Project instructions `AGENTS.md` and this task journal were read. Pre-existing working-tree modifications were present: API seed/docs, two rename migrations, and `TASK.md`; preserve them.
- No dedicated frontend/API hosting workflow exists in the global archive.
- Next: inspect `Program.cs`, project/Docker configuration, `wwwroot`, and research/catalog controller routes; close with evidence. No source edits planned.

### Completion — Check serving the RAV website from RavApi — COMPLETED
- The specified `deploy/staging/api/RavApi` project can host the built frontend: `Program.cs` already enables static files from `wwwroot`, and the staging Dockerfile publishes the project content into the runtime image.
- Existing public `GET /vehicles/graph?faction=...` reads graph nodes and research edges from the database, making the staging API a suitable same-origin source for the website.
- Integration still needs root/SPA fallback configuration (root currently redirects to `/admin`), a frontend data adapter (API edge IDs vs UI codes; no lane layout in API DTO), and a server-side visibility fix because the public graph response includes names for `isVisible = false` nodes.
- This is the staging deployment mirror. Production needs its own corresponding asset/build deployment.
- Pre-existing working-tree changes in seed/docs/migrations were preserved. No source, DB, services, or container changed; only `TASK.md` was appended. No build/runtime test was run for this read-only feasibility check.
- Completed: 2026-11-29 21:24:05 (Asia/Manila).

## 2026-11-29 21:42:12 +08:00 — Integrate RAV website with RavApi
- **Status:** IN_PROGRESS
- **User request:** Place the website in the API project and connect available data and features: research branches, vehicles, missing descriptions, player profile, login for existing accounts, registration, and the other supported functionality.
- **Scope:** Integrate the existing React/Vite frontend with the canonical ASP.NET Core API source and its staging deployment mirror. Use existing API/database logic; add only necessary API/frontend adapters, static hosting and safe web-session handling. Preserve unrelated user changes. Do not touch production database/services or commit/push.
- **Acceptance:** The API project can serve the site (including direct navigation/refresh on SPA routes); catalog/tree/profile/auth and supported actions use real API responses; unsupported page content remains factual; both frontend and API build, and available local/staging-safe flows are checked.
- **Start:** 2026-11-29 21:42:12 (Asia/Manila).
- **Pre-existing API working-tree changes:** `RavApi/Data/SeedData.cs`, docs under `RavApi/docs/codex-app/`, mirrored staging seed, two pending N-4 migrations, and `TASK.md`. Preserve these; no reset/revert/commit.
- **Guidance:** No dedicated API/frontend integration workflow exists in Codex memory. The task journal workflow applies. Inspect current root AGENTS/TASK and frontend state before edits.
- **Next:** Read both project instructions/journals and identify canonical/staging build paths, then map each current frontend page to an existing API contract.

### Completion — Website hosted and connected inside RavApi — COMPLETED
- Added the same-origin React/Vite frontend under `RavApi/ClientApp`; `Program.cs` serves the built SPA at `/` with deep-link fallback while preserving `/admin` and static assets.
- Added website-facing `GET /site-data/catalog` and `GET /site-data/tree` adapters. The live catalog, vehicle characteristics, faction information, research nodes/edges, visibility, and player progression actions now use the API/database; hidden vehicles are returned as silhouettes without names/codes/specifications.
- Connected web login, registration, refresh, logout, current player/profile/statistics, owned/researched machines, active-machine selection, purchase/research/Free XP conversion, and available map list. Website sessions use HttpOnly cookies and anti-forgery checks; the browser does not store API tokens or connect directly to PostgreSQL.
- Added descriptions for the current visible machines and a localized fallback for machines without a supplied description. No database schema change or migration was needed. Pages with no matching API data source keep their documented/static content.
- Synced the canonical source and documentation into `deploy/staging/api`; SHA-256 parity is confirmed for all 95 frontend source files and the modified API source files. Dockerfile and frontend-build context point at this staging snapshot.
- Validation: `npm run build` succeeded; `dotnet build RavApi.csproj --no-restore --nologo` succeeded with 0 warnings/errors; `dotnet publish -c Release --no-restore` succeeded. Publish output contains the site assets and existing `/admin/index.html` and `/admin/logs.html` pages. `git diff --check` found no whitespace errors (only normal line-ending warnings).
- Docker image build was attempted but the local Docker engine is not running (`dockerDesktopLinuxEngine` pipe missing); Docker Desktop executable/process was not found at the standard install path. No live browser-to-database auth smoke test was run. No deployment, production DB/service changes, commit, or push.
- Integration code is complete. Remaining operational check: build/run the staging Docker image once a Docker engine is available, then smoke-test account flows against the staging DB.
- Status: COMPLETED.

### Final staging-path verification
- Built and published directly from `deploy/staging/api/RavApi` after adding `.csproj` support for the sibling `../ClientApp/dist` bundle used by the staging layout. Both `dotnet build` and Release `dotnet publish` succeeded with 0 warnings/errors.
- Confirmed the exact staging publish contains `wwwroot/index.html`, the built JS/CSS, and both existing admin pages. Canonical/staging frontend trees now match in file count, path set, and SHA-256: 95 files, 0 missing, 0 extra, 0 mismatches. Removed the stale unused staging research graph file.
- `dotnet clean` removed local staging build output; staging-only `bin/` and `obj/` are git-ignored. Docker engine remains unavailable, so Docker image build and authenticated DB smoke flow are still unverified.

### Runtime repair — Local API website on port 5220
- The reported screenshot was from the standalone Vite server on port 5173; the Unity Panel API process was also an older isolated DLL. Rebuilt through the Unity Development Control Panel and restarted only the API process (the dedicated server was not stopped).
- Fixed the host webroot selection to use `wwwroot` beside the loaded assembly, while preserving the project folder as content/configuration root. Updated the project file to copy existing admin HTML into build output as well as the site bundle.
- Live local verification now succeeds: `GET /` = 200 and serves the SPA, `/site-data/catalog` = 200 (2 factions, 8 visible vehicles with numeric stats), `/site-data/tree` = 200 (21 nodes/19 edges), `/auth/web/csrf` = 200, and `/vehicles/ia_l1_starter` = 200.
- No database migration was applied. Panel start config kept startup migrations and development fixtures disabled. Only the Local API was restarted.

## 2026-11-29 23:12 +08:00 — Refine vehicle details and fit tech tree on screen — IN_PROGRESS
- **User request:** Tighten robot-stat spacing, move the robot image to the left and show specifications in the space to its right. Reduce tech-tree nodes so the whole tree fits in the central screen area with minimal scrolling.
- **Scope:** CSS/React presentation only in the API-hosted RAV website. Preserve live API data, existing visuals, responsive behavior, and tree links; do not change API or database contracts.
- **Acceptance:** Vehicle detail uses a compact left-image/right-stats layout with readable, close label/value spacing; tech tree nodes/links scale down and center to fit the available viewport when practical, with scrolling only when content genuinely exceeds it.
- **Start:** 2026-11-29 23:12:16 Asia/Manila.
- **Next:** Read the website integration docs, inspect current Git state and component/CSS owners, make focused presentation changes, then run the frontend build and avoid automated tests unless asked.

### Vehicle detail + compact tech tree — COMPLETED
- Reworked the detail panel so the robot render sits on the left and all 17 API specifications appear to its right in two compact columns; labels and values now share a row. Added a stacked layout for narrow screens.
- Reduced research-tree cards to 120×88 px, row spacing to 14 px and column spacing to 26 px; retained bottom-up orthogonal arrow geometry and zoom controls.
- Frontend production build succeeded (`npm run build`). Synced the three changed frontend files to the staging source and updated the running Unity-panel API webroot on port 5220 with the built bundle.
- Live checks: `/`, `/vehicles/ia_l1_starter`, and `/tech-tree` each returned HTTP 200; both new JS/CSS assets returned HTTP 200. Canonical/staging hashes match for all changed frontend files and the frontend guide; runtime `index.html` matches the built bundle.
- No API or database behavior changed. User can refresh `http://127.0.0.1:5220/vehicles/ia_l1_starter` and `/tech-tree` to continue testing.
- Status: COMPLETED.

## 2026-11-29 23:32:34 +08:00 — Add a convenient vehicle catalog list view — IN_PROGRESS
- **User request:** Present the Vehicles catalog as a polished, convenient list.
- **Scope:** Improve only the Vehicles catalog presentation, reusing the current RAV visual system and preserving dynamic API data, search/filter/sort, and responsive behavior.
- **Acceptance:** A compact, readable row layout exposes key robot identity and gameplay/catalog details at a glance, works with existing controls and mobile widths, and is served by the API on port 5220.
- **Start:** 2026-11-29 23:32:34 +08:00.
- **Next:** Inspect the current catalog component and CSS, then implement, build, mirror staging source, and update the running API bundle.
- **Discovery (2026-11-29 23:33:30 +08:00):** The catalog already had a basic grid/list toggle, but it defaulted to grid and list mode simply stretched the same cards. Keep both modes; make list the default and design a dedicated row with existing API-backed details. Existing working-tree edits from earlier integration work are preserved.
- **Design choice:** Show the robot image, faction/type/code and level with its name/description, plus only API values that exist (HP, damage range, top speed); retain search, faction/level filters, and detail navigation.

### Vehicle catalog list presentation — COMPLETED (2026-11-29 23:36:45 +08:00)
- Updated RavApi/ClientApp/src/pages/VehiclesPage.tsx and src/styles.css: list mode is now the default, while grid view remains selectable. List rows show the robot image, name, faction, level, class, description, API code, and available HP/damage/speed values with a detail link; spacing and styling adapt for mobile. Existing search and faction/level filters are unchanged.
- Updated canonical and staging website-frontend.md; synchronized the modified frontend source files to staging.
- `npm run build` succeeded. Updated the active Unity-panel API webroot on port 5220. GET /vehicles and / returned HTTP 200; the referenced new JS and CSS assets returned HTTP 200; runtime index.html matches the built bundle. Canonical/staging hashes match.
- Tried to inspect the rendered page in Chrome, but Computer Use stopped because it could not identify the current browser URL confidently. No visual screenshot review was completed; the updated page is available for the user's browser review.
- Status: COMPLETED.

## 2026-11-29 23:39:40 +08:00 — Compact vehicle list imagery and row whitespace — IN_PROGRESS
- **User request:** Reduce the vehicle thumbnails and remove the excessive empty space marked in the catalog screenshot.
- **Scope:** Refine the list layout only; preserve API data, grid mode, search/filters, and responsive behavior.
- **Acceptance:** Smaller previews, tighter row width/columns, and no unnecessary gaps between thumbnail, robot details, stats, and action; serve updated bundle on port 5220.
- **Start:** 2026-11-29 23:39:40 +08:00.
- **Next:** Adjust list sizing based on the provided screenshot, build, sync staging, and update the active API bundle.

### Compact list row follow-up — COMPLETED (2026-11-29 23:41:50 +08:00)
- Reduced the desktop list thumbnail track from 178 px to 140 px and row minimum height from 166 px to 132 px, with smaller image padding.
- Capped the list column at 1120 px on desktop to remove the stretched empty area; narrow screens still use all available width.
- `npm run build` succeeded. Synced the CSS to staging and copied the built bundle into the active Unity-panel API webroot.
- GET /vehicles and / returned HTTP 200; new asset references returned HTTP 200; deployed index matches the build; canonical/staging stylesheet hashes match.
- Status: COMPLETED.

## 2026-11-29 23:44:43 +08:00 — Remove vertical whitespace from vehicle list rows — IN_PROGRESS
- **User request:** Eliminate the red-marked empty bands above and below the list-row content, reducing the robot image further if needed.
- **Scope:** Compact the vehicle-list row height and image only; preserve data, grid mode, filters, and the mobile layout.
- **Acceptance:** Row height closely matches the content, without broad empty bands; update the bundle served on port 5220.
- **Start:** 2026-11-29 23:44:43 +08:00.
- **Next:** Inspect the current list CSS dimensions, tighten row/image/inner padding, build, sync staging, and refresh the running API bundle.

### Remove vertical whitespace in vehicle rows — COMPLETED (2026-11-29 23:47:06 +08:00)
- Reduced the list image column to 120 px and card minimum height to 82 px; trimmed image padding, stat-card padding, and action height so the row fits its content with only a small visual inset.
- Frontend build succeeded. Synced canonical CSS/docs to staging and deployed the build into the running Unity-panel API webroot.
- /vehicles and / returned HTTP 200; JS/CSS assets returned HTTP 200; deployed CSS hash and index match the build; canonical/staging CSS and guide match.
- Status: COMPLETED.

## 2026-11-29 23:49:29 +08:00 — Fix and test actual vehicle-row height — IN_PROGRESS
- **User request:** The last spacing fix did not remove the empty bands; use the new screenshot to correct it and test the result.
- **Scope:** Diagnose intrinsic image sizing in the desktop vehicle list, fix the actual rendered row height, test visually/browser-side and verify the API bundle.
- **Acceptance:** The visual row has only a small top/bottom inset around its content; image is reduced as needed; tested result is served from port 5220.
- **Start:** 2026-11-29 23:49:29 +08:00.
- **Next:** Set an explicit list thumbnail height to prevent its intrinsic ratio from expanding the CSS grid row; build, deploy, and test in a browser viewport.

### Browser verification of compact rows — COMPLETED (2026-11-29 23:52:09 +08:00)
- Browser test through the site navigation confirms all 8 list cards render at 84 px tall, with the thumbnail stage fixed at 82 px; the image intrinsic ratio no longer expands the row. The list remains visible with robot data and detail links.
- Build and live bundle deployment succeeded; updated CSS/JS assets load from port 5220; canonical and staging CSS hashes match.
- Test limitation discovered: a hard browser reload of the exact /vehicles URL is intercepted by an existing API route and returns the raw vehicle JSON. Navigating to the catalog from / renders the website correctly. This endpoint conflict is outside the requested spacing correction and remains unresolved.
- Status: COMPLETED.

## 2026-11-29 23:55:55 +08:00 — Audit website controls and show API loading states — IN_PROGRESS
- **User request:** Test all website buttons, repair non-working controls, and display clear loading feedback wherever API-backed data is pending so stale/incorrect placeholders are not shown first.
- **Scope:** Audit all interactive controls across the API-hosted RAV website, fix confirmed broken behavior, add consistent loading states to async page/data/action flows, preserve current API contracts and site style, and verify the canonical/staging/runtime copies as applicable.
- **Acceptance:** Every visible button/control has a working or intentionally disabled behavior; async data and actions communicate loading; frontend build and relevant interaction checks pass; limitations are documented.
- **Start:** 2026-11-29 23:55:55 +08:00
- **Status:** IN_PROGRESS
- **Next:** Inspect repo state, API website documentation, available test tooling, and live site routes; build an interaction inventory before focused edits.
### Initial repo and docs discovery — 2026-11-29 23:57 +08:00
- Read root `AGENTS.md`, API `RavApi/AGENTS.md`, and `TASK.md`; no frontend-specific AGENTS file exists.
- API website guide and auth/profile/catalog/research/maps/error docs read. They state the site is same-origin, API-backed, and has no automated frontend test suite; follow-up code changes require updating `website-frontend.md`.
- Pre-existing working tree is dirty: API/auth/hosting/docs/staging deployment changes plus untracked `RavApi/ClientApp`, `SiteDataController`, website docs and staging copies. Preserve all of these; do not reset/clean or overwrite unrelated edits.
- Next: inventory routes, rendered buttons/forms, async requests and existing loading/error states; determine feasible browser interaction coverage before edits.
### UI audit findings and implementation checkpoint — 2026-11-30 00:07:33 +08:00
- Interactive surface inventory covers catalog search/filter/reset/list-grid, faction/zoom tree controls, auth form/password reveal, profile tabs/refresh/active selection/XP conversion, vehicle research/buy/active actions, global search/language/mobile nav/logout, media filters/lightbox navigation, and studio-name copy.
- Added shared accessible spinner/loading panels; profile statistics now stay in a loading state instead of displaying placeholder zeroes; API-backed catalog/tree/maps/profile refresh, auth mutations and vehicle/profile actions now report pending work. Added retry controls where a request can fail.
- Fixed repeat-clicking the active faction tab so it resets zoom without leaving the tree stuck in loading; synced vehicle search inputs to URL query changes and preserved trailing spaces while typing.
- Made clipboard failure and logout failure visible instead of silently ignored; disabled duplicate profile mutations and added pending indicators.
- Files changed so far: RavApi/ClientApp/src/components/Ui.tsx, components/SiteShell.tsx, app/Auth.tsx, pages/ProfilePage.tsx, pages/VehiclesPage.tsx, pages/TechTreePage.tsx, pages/VehicleDetailPage.tsx, pages/GamePage.tsx, pages/HomePage.tsx, pages/AdditionalPages.tsx, pages/AuthPage.tsx, styles.css, app/Language.tsx.
- Next: run TypeScript/Vite build and frontend lint; inspect direct routes/async request behavior; sync only changed files to staging after checking pre-edit hashes; exercise safe controls in the browser and verify the served bundle.

### Browser verification and first-frame profile loading — 2026-11-30 00:30 +08:00
- Browser-tested home/navigation, global search, vehicle filters and list/grid toggles, details/next-machine links, tree faction tabs and zoom controls, profile tabs/refresh, media filters and lightbox previous/next/close, EN/UK/RU switching, compact navigation drawer, legal/contact routes, and login/register password visibility plus empty-form validation.
- No browser console warnings/errors were recorded. API-backed tree/profile loaders were visible while data was pending; profile statistics settled to live values after load.
- Fixed a first-render gap in `ProfilePage.tsx`: statistics are associated with the current player ID and begin in a derived loading state, so a new profile cannot flash zero values before the statistics request starts. Request versioning prevents late results for a previous player from replacing the current profile.
- Canonical and staging frontend builds passed; TypeScript build passed; `npm run lint` exited 0 with 9 existing React hook/Fast Refresh warnings. Isolated .NET API build passed with 0 warnings/errors. The new bundle (`index-BSZOziYy.js`, `index-DAaXjWuw.css`) is present in the active webroot on port 5220; runtime `/`, JS, and CSS return HTTP 200. Staging source hashes match canonical.
- Account-mutating actions (logout, set active, XP conversion, purchase/research) were inspected but not triggered; password values were not revealed, and the studio-copy button was not used because it overwrites the user's clipboard.
- Runtime limitation remains: `/vehicles` with `Accept: text/html` still responds with the API JSON because PID 25056 is running the older DLL. The updated API DLL is built in the isolated `api-20261129T162622999` output folder, but the Unity Control Panel window did not expose an operable UI through the available computer-control surface; no API/game-server process was stopped or replaced. Restart only the local API from that panel to activate the existing SPA route middleware.
- Status: COMPLETED for safe UI-control and loading-state audit; direct `/vehicles` hard-refresh remains pending local API restart.

## 2026-11-30 00:39 +08:00 — Make tech-tree robot cards horizontal — IN_PROGRESS
- **User request:** Change development-tree robot cards from tall/square cards to compact landscape rectangles: image on the left, robot details on the right, reducing vertical usage and making vertical connectors/arrows longer and clearer. Reference second supplied screenshot.
- **Scope:** Frontend presentation for the API-hosted RAV tech tree; preserve faction data, bottom-up hierarchy, orthogonal 90-degree connector paths, current interactions, and responsive behavior. Update the frontend guide and keep canonical/staging/runtime bundles in sync where practical.
- **Acceptance:** Tree nodes render as horizontal image-left/detail-right cards; vertical footprint is smaller so level-to-level arrows visibly lengthen; layouts remain readable at smaller screens; frontend build succeeds.
- **Start:** 2026-11-30 00:39 Asia/Manila.
- **Status:** IN_PROGRESS.
- **Next:** Read the website docs index and frontend guide, inspect Git status and current tree component/CSS, implement focused styles/layout, build and sync staging/runtime assets, record verification and limitations.
- **Discovery (2026-11-30 00:40 +08:00):** The existing tech tree uses 120×88 px portrait cards in a 128 px grid column; the image is a 40 px top strip and DETAILS sits below the text. Grid rows are 96 px with 14 px gaps, so orthogonal vertical connector segments are short. Frontend source is untracked as part of the pre-existing website integration; many API/staging edits are also already present. Preserve all existing changes.
- **Implementation decision:** Use a 224×64 px horizontal card with an approximately 88 px image panel and right-side details. Set row pitch to 96 px with 32 px gap so each research link gets longer vertical runs while the total 5-level tree remains shorter than before. Keep column ordering, bottom-up API edges, 90-degree paths, faction colors, and zoom behavior.
- **Next:** Update `TechTreePage.tsx`, the tech-tree CSS section, and `website-frontend.md`; build canonical/staging and update the active API webroot only after verifying the exact process/output path.
- **Implementation checkpoint:** `TechTreePage.tsx` now places the image beside machine metadata and keeps the detail action inline with level; tree geometry is 224 px columns, 64 px rows, and 32 px vertical gaps. `styles.css` renders a fixed 224×64 px horizontal card with an 86 px image bay. Updated the frontend guide to document the new card dimensions and link spacing.
- **Next:** Build the canonical frontend, synchronize only these three changed files into the staging mirror, rebuild staging, then verify active API runtime/webroot before copying static assets.
### Completion — Horizontal tech-tree cards — COMPLETED (2026-11-30 00:44:43 +08:00)
- Updated RavApi/ClientApp/src/pages/TechTreePage.tsx and src/styles.css: nodes are now 224×64 px landscape cards, robot images sit at the left, and name/level/details sit to the right. Grid spacing uses 32 px vertical gaps, giving connectors longer vertical runs while reducing the 5-level tree height from 536 px to 448 px at 100% zoom.
- Updated RavApi/docs/codex-app/website-frontend.md; synced the two frontend source files and guide to deploy/staging/api. SHA-256 hashes match canonical for all three files.
- 
pm run build succeeded for both canonical and staging ClientApp (TypeScript and Vite production build).
- Copied the canonical dist bundle into the active Unity-panel API webroot pi-20261129T150252432/wwwroot; existing /admin/index.html and /admin/logs.html remained present. /, /tech-tree, and the built JS/CSS assets return HTTP 200; runtime index.html hash matches the build. Browser navigation loaded the live tree and its API nodes.
- No API/database behavior changed and no process restart was needed. No automated tests were run.
- **Status:** COMPLETED.

### Journal correction — completion entry formatting
The previous completion checkpoint was written using an expandable PowerShell here-string, which interpreted Markdown backticks as PowerShell escapes. The intended verified facts are: both canonical and staging `npm run build` commands succeeded; the active API webroot is `C:\Users\TorasPC\AppData\Local\RAV\DevelopmentControlPanel\Logs\LocalApiBuilds\api-20261129T150252432\wwwroot`; the tree route and current assets returned HTTP 200; and the runtime index hash matches the canonical build. This correction supersedes the malformed command/path text in the preceding checkpoint.

## 2026-11-30 11:18 +08:00 — Show robot images in profile and audit image usage — IN_PROGRESS
- **User request:** Show vehicle icons in the profile's My Vehicles list and audit the website for other robot references that still show initials/codes or omit the mapped robot image.
- **Scope:** React frontend image presentation only; use the existing API-code-to-image mapping and preserve a neutral fallback for unavailable images. Update the frontend guide and synchronize canonical/staging/runtime bundles. Preserve pre-existing repository changes.
- **Acceptance:** Profile-owned vehicles display their correct supplied robot thumbnails; all other relevant vehicle-reference UI is checked and missing thumbnails are added where appropriate; builds pass and the updated API-hosted site serves the bundle.
- **Start:** 2026-11-30 11:18 Asia/Manila.
- **Status:** IN_PROGRESS.
- **Next:** Read the API website docs, then audit every vehicle/image rendering component and existing image mapping before focused edits.
- **Discovery (2026-11-30 11:20 +08:00):** `ProfilePage.tsx` used the first two letters of each name in My Vehicles, Research Progress, and researched-but-unowned rows. The per-vehicle statistics, Home current-roster chips, and Vehicle Detail research-branch/previous-next links also named individual machines without mapped thumbnails. Catalog cards, faction cards, the main vehicle detail image, and visible tech-tree nodes already use `SiteVehicle.image` from the stable-code map. The Home rail's compact text-only branch summary is informational rather than a per-vehicle list.
- **Implementation decision:** Reuse `getVehicleImage(code)` for profile-owned/researched/stats rows (so thumbnails are available before the async catalog map resolves) and `SiteVehicle.image` for home roster and visible research neighbors. Use decorative, fixed-size `object-fit: contain` thumbnails; preserve text labels, routes, status, and API payloads. Keep the faction/header images already in place.
- **Next:** Update ProfilePage, HomePage, VehicleDetailPage, shared frontend styles, and the website frontend guide; then build canonical/staging and update the local API webroot.
- **Implementation checkpoint (2026-11-30 11:25 +08:00):** Added mapped thumbnails in the active-machine profile header, owned-machine list, research-progress list, unowned researched list, and per-vehicle statistics. Added thumbnails to individual machine links on Home and Vehicle Detail (research branch, neighboring vehicles, and available research predecessor). Updated shared styles and documented all image surfaces in `website-frontend.md`. No API/DB contracts changed.
- **Next:** Run canonical and staging frontend production builds, sync these four files into staging after comparing, update the running API webroot, and confirm routes/assets plus visible profile data in a browser if its current session is available.

## 2026-11-30 12:00 +08:00 — Show robot icons throughout the frontend — COMPLETE

- Added API-code-mapped vehicle thumbnails to the active vehicle header, My Vehicles list, research progress lists, and per-vehicle statistics in the profile.
- Audited other vehicle lists and added thumbnails to Home page roster chips, Vehicle Detail research branch links, previous/next machine links, and research predecessor requirement.
- Confirmed API-code mappings cover all 8 current catalog vehicles. Existing catalog cards, faction visuals, detail hero image, and tech-tree nodes already use mapped vehicle images; no additional missing image contexts were found in the current UI audit.
- Canonical and staging frontend builds passed; staging source files matched canonical hashes. Runtime on http://127.0.0.1:5220 serves the updated frontend. Profile, Home roster, and N-4 detail thumbnails were visually verified in the browser.
- No API/database changes; the running API process was not restarted.

## 2026-11-30 11:37 +08:00 — Fix logout antiforgery failure — IN_PROGRESS
- **User request:** Diagnose the logout error shown as “Invalid anti-forgery token,” fix it, and work through the site in ChatGPT Desktop's right-side browser.
- **Scope:** Trace the RAV website logout flow through the React client and ASP.NET Core auth/controller or middleware; keep the existing auth/security design; update the relevant API system documentation; validate the fix locally and verify the user-facing result in the right-side browser.
- **Acceptance:** Logout succeeds without the antiforgery error; the browser session is cleared and the signed-out state is visible; relevant builds/checks pass; no unrelated dirty work is discarded.
- **Start:** 2026-11-30 11:37 Asia/Manila.
- **Status:** IN_PROGRESS.
- **Next:** Open the local RAV site in the ChatGPT Desktop right-side browser, inspect the authentication docs and actual logout request flow, then reproduce and fix the mismatch.

### Discovery and scope extension — 2026-11-30 11:42 +08:00
- The in-app browser is open on the local RAV site at port 5220 and currently has no signed-in session. The screenshot shows the signed-in header's logout error, so final click-through verification will need the user to sign in to this right-side browser after the fix.
- Local CSRF probe: two consecutive `GET /auth/web/csrf` calls returned 200, kept the same antiforgery cookie, and issued different request-token strings. The frontend caches its first in-memory request token and currently has no recovery path when a POST returns the specific antiforgery 400; this is a plausible stale-token failure after Data Protection key changes or a cookie/session refresh, pending confirmation against complete runtime behavior.
- User additionally requests replacing the small top-left RAV wordmark with a crisp compact icon because the wordmark is unreadable at the header size. Scope now includes the shared header branding; reuse an existing project icon asset and preserve the current visual style.
- **Next:** Inspect exact local API auth/header docs and source/assets, confirm the CSRF failure mechanism, implement a bounded safe retry for only antiforgery failures and the header icon swap, then update docs/build/deploy and verify.

### Root-cause analysis and implementation plan — 2026-11-30 11:45 +08:00
- `api.ts` caches only one request token and sends it for website logout and all cookie-authenticated mutations. If the API/Data Protection token pair is no longer valid, `sendWebsiteAuth` and `apiRequest` surface the 400 immediately and do not request a fresh token. Concurrent initial token requests are also not coalesced.
- The API intentionally rejects a bad CSRF pair before logout clears cookies; this behavior should remain strict. Implement a single-flight CSRF-token fetch and at most one retry only when the response is HTTP 400 with the exact antiforgery failure message. Apply it to website auth posts and unsafe API calls so stale protection recovers consistently without retrying ordinary validation/business errors.
- Header currently displays `/assets/logo.webp` in a 132×39 desktop / 88×33 mobile box. The existing `/assets/icon.png` is a 1280×1280 RAV monogram and fits the requested compact header slot; retain descriptive accessible alt text and reduce the reserved width at each breakpoint.
- Existing auth, Program.cs, and staging changes are pre-existing dirty work. Do not replace or reset them; this fix can remain in the untracked website source plus the focused guide changes.
- **Next:** Patch `ClientApp/src/app/api.ts` and `components/SiteShell.tsx`/brand CSS, update the website/auth system docs, build canonical and staging, and validate CSRF recovery plus the updated header.

### Implementation checkpoint — 2026-11-30 11:50 +08:00
- Updated `RavApi/ClientApp/src/app/api.ts`: CSRF token retrieval is single-flight across concurrent calls; website auth posts and all unsafe API requests retry at most once only when the first response body explicitly says `Invalid anti-forgery token.` The server remains authoritative; ordinary API errors are not replayed.
- Updated `RavApi/ClientApp/src/components/SiteShell.tsx` and `src/styles.css`: replaced the unreadable header wordmark with the existing square `/assets/icon.png`; reduced header brand footprint at desktop, tablet, and mobile breakpoints.
- Updated `RavApi/docs/codex-app/website-frontend.md` and `authentication-authorization.md` to document the bounded CSRF recovery and header asset owner.
- No controller, middleware, session, cookie, API contract, database, or credential behavior changed.
- **Next:** Build/lint canonical and staging frontends, synchronize only the changed source/docs, deploy the static bundle into the currently running local API webroot, then request user sign-in in the right-side browser for real logout verification.

### Build, deployment, and safe CSRF verification — 2026-11-30 11:56 +08:00
- Canonical `ClientApp` `npm run build` passed. `npm run lint` exited 0 with 9 existing React hook/Fast Refresh warnings in unrelated files; no lint error was introduced in the edited files.
- Synchronized only `api.ts`, `SiteShell.tsx`, `styles.css`, `website-frontend.md`, and `authentication-authorization.md` to staging; all five canonical/staging hashes now match. Staging `npm run build` also passed with the same JS/CSS hashes. Existing `/assets/icon.png` matches between trees.
- Deployed the canonical static `dist` into the active API webroot for PID 32948 under the Unity Development Control Panel output. Kept `/admin/index.html` and `/admin/logs.html` present; runtime `index.html` hash matches build.
- Runtime GET checks passed for `/`, `/profile`, `/assets/icon.png`, and the referenced JS/CSS bundles (all HTTP 200).
- Safe CSRF endpoint probe using a test-only dummy access cookie: bad/stale header was rejected with HTTP 400 and the explicit invalid-antiforgery response; after fetching a fresh request token, the same logout route returned HTTP 204. No real account/session/database rows were used or changed.
- Right-side in-app browser visually confirms the compact RAV icon in the header and the site is running from port 5220. That browser is currently signed out, so end-to-end clicking logout with the user's live account remains pending their sign-in. The tab is left open and marked for handoff.
- **Next:** After the user signs in through the right-side browser, click Logout once and confirm redirect to the signed-out header with no antiforgery error. If they do not need account-level verification now, the code/build/API recovery checks are complete and this remains the sole outstanding validation.

### Root cause and live logout verification — 2026-11-30 12:04:18 +08:00
- Root cause confirmed in ASP.NET Core pipeline: global antiforgery validation ran before `UseAuthentication()`. The CSRF endpoint issues a request token for the authenticated cookie principal, while middleware validated it as anonymous, producing HTTP 400 even for a fresh token.
- Moved the unchanged unsafe-cookie antiforgery check to after `UseAuthentication()` and before `UseAuthorization()` in canonical and staging `Program.cs`. The check still applies to every unsafe request carrying `rav_access` or `rav_refresh`; no security validation was disabled.
- Updated canonical and staging `startup-and-di.md` and `authentication-authorization.md` to document the ordering.
- Canonical API build and staging API build both passed with 0 warnings and 0 errors. Unity Control Panel built an isolated runtime output and started it in Local mode. Only the Local API and its PostgreSQL tunnel were stopped/restarted; the Dedicated Server stayed ready and remote Netcup services were not targeted.
- Active runtime PID 21436 loaded `api-20261130T040121540/RavApi.dll`. `GET /health/live` and `GET /health/ready` at `http://127.0.0.1:5220` both returned HTTP 200.
- Reloaded the signed-in browser tab, clicked Logout once, and verified the header changed to Login/Register with no antiforgery error. The user session was cleared successfully; the local site remains open at `http://127.0.0.1:5220`.
- Status: COMPLETED.
## 2026-11-30 12:07:07 +08:00 — Diagnose `Too Many Requests` in the authenticated header — COMPLETE
- **User report:** Screenshot of the RAV header at `http://127.0.0.1:5220` shows signed-in account `3333`, logout icon, and the message `Too Many Requests`.
- **Scope:** Identify which browser/API request is returning HTTP 429, then fix only the relevant rate-limit/auth-refresh behavior while preserving the API's abuse protections and existing session security.
- **Acceptance:** The signed-in header no longer shows the rate-limit error; legitimate account actions work; the local API is healthy; relevant builds and a browser check pass.
- **Start:** 2026-11-30 12:07:07 +08:00.
- **Status:** COMPLETE.

## 2026-11-30 12:32 +08:00 — Serve the deployed RAV website from staging — COMPLETE
- **User request:** Find why the website does not open after the user deployed the API and Dedicated Server through the Unity panel; fix it and test the deployed page in the right-side embedded browser.
- **Scope:** Diagnose the staging API image/static-file publish path and host routing; preserve API/database/server behavior; make the integrated website available on the existing staging origin; use Unity Development Control Panel deployment workflow if required; verify root, SPA deep route, and assets in the embedded browser.
- **Acceptance:** `https://api.staging.62-83-120-40.sslip.io/` serves the RAV app; `/profile` refresh serves the SPA; required frontend assets load; `/health/live` remains healthy; right-side embedded browser visibly loads the website. Do not stop or redeploy the Dedicated Server unless specifically required.
- **Start:** 2026-11-30 12:32 Asia/Manila.
- **Status:** COMPLETE.
- **Known evidence before investigation:** the staging host DNS resolves to `62.83.120.40`; `/health/live` and API routes return 200, while `/`, `/index.html`, `/profile`, and `/assets/icon.png` return 404. The staging Dockerfile had a Node build stage, but the Unity panel selects the repository-root Dockerfile; the deployed image did not contain the website under `wwwroot`.
- **Investigation path:** Confirm the Dockerfile selected by Unity, add the website build there, build and inspect the image locally, then deploy the API only and browser-test the staging site; completed below.
- **Root cause — 2026-11-30:** Unity `RAVDevelopmentControlPanel` resolves `Path.Combine(repository, "Dockerfile")` and runs `docker build --file <repo>/Dockerfile <repo>`. That root Dockerfile is backend-only: unlike `deploy/staging/api/Dockerfile`, it has no Node/Vite stage and never copies a frontend `dist` into `RavApi/ClientApp/dist`. The prior image build log confirms this: it runs only the .NET build stage, whose `dotnet publish` therefore emits no `wwwroot/index.html` or `/assets/*`. The API controllers still work, which matches the live 200s for `/vehicles` and `/site-data/catalog` alongside 404s for `/` and `/profile`.
- **Implementation:** Added a Node 22 frontend build to the root Dockerfile that the Unity panel actually uses. It builds canonical `RavApi/ClientApp`, copies its `dist` into the API project before publish, and asserts that the published image contains `wwwroot/index.html` and `wwwroot/assets/icon.png`.
- **Local image build:** `docker.exe build --file Dockerfile --tag rav-api:website-smoke-20261130 .` passed. The log shows `npm ci`, `npm run build`, the `dist` copy, and the .NET publish assertions all succeeded; the runtime image was exported successfully.
- **Deployment:** Unity Development Control Panel reported `Execute API` completed (6/6 stages; 1:03) on the existing Netcup staging environment. Only the API image was rebuilt, deployed, and started.
- **Verification:** The Unity panel reports API Ready. `GET /`, `/profile`, `/assets/icon.png`, generated JS/CSS, and `/health/live` all returned HTTP 200. The embedded browser rendered the home page, then `/profile` after loading resolved to the signed-out guest view; the deployed profile tab remains open. The Dedicated Server was not redeployed or restarted.

### Cause isolated and fix built — 2026-11-30 12:18 +08:00
- Runtime diagnostics confirmed `POST /auth/web/logout` received HTTP 429. The controller-level `auth` limiter was unintentionally applied to every action, including CSRF/session maintenance and logout; the policy is 10 requests/IP/minute.
- Removed the controller-wide limiter in canonical and staging `AuthController`. Applied it explicitly to bearer and website login/registration, retaining the existing limiter on bearer-token refresh. Website CSRF, refresh, and logout plus bearer logout no longer consume the credential-attempt quota. The 10/IP/minute policy itself and antiforgery/session checks are unchanged.
- Updated canonical and staging authentication/API endpoint docs, plus canonical validation/error-handling docs. The staging docs directory has no validation/error-handling guide.
- Canonical and staging `dotnet build RavApi.csproj --no-restore` both succeeded with 0 warnings and 0 errors.
- The currently running Local API is PID 21436 listening on 5220/7216, so it still has the old build loaded. The signed-in `/profile` browser tab for account `3333` remains open.
- **Follow-up completed below:** Restarted only the Local API through Unity, checked health, reloaded the signed-in browser, and confirmed logout without HTTP 429.

### Runtime and browser verification — 2026-11-30 12:20 +08:00
- Unity Development Control Panel built and restarted only the Local API and its loopback PostgreSQL tunnel. The Local Dedicated Server stayed Ready; no Netcup API deployment or remote change was performed.
- The updated runtime listens on `http://127.0.0.1:5220`; `/health/live` and `/health/ready` both returned HTTP 200. The panel reports Local API Ready.
- Reloaded the signed-in account `3333` profile in the right-side browser. Profile data loaded, the `Too Many Requests` header notice did not return, and clicking Logout once cleared the session and showed the signed-out profile/login/register state.
- Canonical and staging API builds passed with 0 warnings and 0 errors. Canonical and staging auth/API endpoint docs now describe the narrowed limiter. No database schema or account data was changed.
- **Status:** COMPLETE.

### Staging website deployment closure — 2026-11-30 12:32 +08:00
- The root cause was the repository-root Dockerfile selected by `RAVDevelopmentControlPanel`; it built only the .NET API and omitted the website bundle. Added a Node 22/Vite stage, copied its `dist` into the API publish, and added image assertions for the entry point and app icon.
- Local smoke image build passed. Unity `Execute API` completed all 6 stages in 1:03; the API-only Netcup staging release became Ready.
- Live HTTPS verification: `/`, `/profile`, `/assets/icon.png`, `/assets/index-0MbpiJaD.js`, `/assets/index-C-7Zhfws.css`, and `/health/live` returned HTTP 200. The embedded browser rendered the home page and the signed-out profile state after its loading indicator resolved. The profile tab is left open for inspection.
- Updated canonical and staging website/deployment guides. No production settings/database or Dedicated Server were changed.
- **Status:** COMPLETE.


## 2026-11-30 12:56:33 +08:00 — Diagnose staging login and registration failures — IN_PROGRESS
- **User request:** Find why login and registration fail on the deployed RAV website and fix the cause.
- **Scope:** Trace the browser auth requests through the staging API, deployment configuration, and relevant backend/frontend owners; preserve authentication security and existing user data. Verify login/registration routes and document the change.
- **Acceptance:** Identify an evidenced root cause; fix it without weakening CSRF, cookies, rate limits, or password handling; verify the deployed staging behavior and health. Do not create a real account or replay credentials from screenshots.
- **Start:** 2026-11-30 12:56:33 Asia/Manila.
- **Status:** IN_PROGRESS.
- **Next:** Read the authentication system docs and inspect current repo/runtime/deployment state before selecting a safe diagnostic probe.


### Root cause confirmed — 2026-11-30 13:01:54 +08:00
- Existing working tree contains substantial earlier website/auth changes. Canonical and staging AuthController.cs, Program.cs, and ClientApp/src/app/api.ts hashes were compared and match; preserve that work.
- Sanitized Caddy access logs show repeated GET /auth/web/csrf responses with HTTP 500 and no login/register POST reaching the API. The generic message in both screenshots is ASP.NET ProblemDetails for that 500.
- API logs identify UnauthorizedAccessException while Data Protection tries to create a temporary key file. Container runs as UID/GID 1654; the mounted named volume rav_staging_api_data_protection is empty and its directory is 0:0 0755 at /var/lib/rav-staging/data-protection.
- The image only creates/chowns /data/protection, while Compose overrides the key directory and mounts the volume at /var/lib/rav-staging/data-protection; that mount hides the image's owned directory. The API cannot issue antiforgery tokens, so login and registration never reach their POST handlers.
- Decision: Prepare/chown both supported directories in canonical and staging Dockerfiles, assert ownership at build time, repair ownership of the existing named volume without removing or reading key contents, deploy API only, and verify the CSRF route plus safe no-account-created login/registration probes.

### Implementation and image build — 2026-11-30 13:04:30 +08:00
- Updated repository-root Dockerfile (selected by Unity) and staging API Dockerfile to create/chown /var/lib/rav-staging/data-protection as well as the existing /data/protection path. Added a build assertion that the Compose mount target belongs to APP_UID.
- Updated canonical and staging authentication, startup/DI, and deployment-hosting docs with the failure mode and safe volume-repair rule.
- Root API image build passed; the output confirms the runtime directory owner is 1654:1654. Staging Dockerfile image build also passed and the same ownership assertion succeeded.
- Next: change ownership in place on the existing empty staging key volume, verify CSRF token issuance, then use the Unity panel to deploy the API-only image and run safe auth route probes.

### Existing staging volume repaired — 2026-11-30 13:05:20 +08:00
- Changed ownership of the exact mounted key-ring directory in place to 1654:1654. The named volume was verified empty before the repair; it was not removed, replaced, or read for key contents.
- Immediately after repair, GET https://api.staging.62-83-120-40.sslip.io/auth/web/csrf returned HTTP 200, supplied a non-empty request token, and set the rav_csrf cookie. This confirms the Data Protection permission error was the direct cause.
- No login/register credentials were submitted and no account or database row was created. Next deploy the Dockerfile ownership fix so a newly created volume is prepared correctly, then verify the auth route contracts.

### Live auth fix and verification — 2026-11-30 13:09:20 +08:00
- Repaired the ownership of the existing staging Data Protection volume in place; the live API can now persist CSRF keys. The volume was preserved and no key contents were deleted.
- Safe HTTPS probes returned /health/live 200, /health/ready 200, /auth/web/csrf 200 with a request token, synthetic nonexistent login 401, and deliberately invalid registration 400. These match the expected controller behavior and show requests reach both auth handlers.
- Checked the deployed /login and /register pages in the embedded browser. Both render, the session check settles to SECURE API SESSION, and the login page is left open. No real credentials were submitted; no account or database row was created.
- The root and staging Docker image builds with the mount-target ownership fix passed earlier. The live staging correction was applied directly to the persistent volume, so no API restart/redeploy or database/server change was necessary for the current deployment.
- **Status:** COMPLETE.

## 2026-12-02 00:59:36 +08:00 — Locate website robot images — IN_PROGRESS
- **User request:** Identify exactly where the website's images are stored.
- **Scope:** Inspect the canonical website image mapping and corresponding asset directories; report exact source paths and, if useful, how the integrated API serves them. No file changes.
- **Acceptance:** Give the confirmed absolute folder/file paths based on the current repository.

### Image location confirmed — 2026-12-02 01:00:04 +08:00
- Website image sources are in RavApi/ClientApp/public/assets; stable robot-code to URL mappings are in RavApi/ClientApp/src/data/vehicleImages.ts. The mirrored staging package has the same files under deploy/staging/api/ClientApp/public/assets.
- Vite copies public assets into dist, and the integrated API publishes/serves them under wwwroot/assets (runtime URL /assets/...).
- **Status:** COMPLETE; no files changed.

## 2026-12-02 — Summarize current RAV staging hosting and VPS specifications — IN_PROGRESS
- User request: State where the API, Dedicated Server, and PostgreSQL are deployed now, and report the server specifications.
- Scope: Read current deployment notes/configuration and latest verified staging health entries; report exact URLs, address/port, database exposure model, OS, CPU, memory, and disk only when supported by evidence. No infrastructure changes or secret disclosure.
- Acceptance: Clearly distinguish confirmed current deployment details from provider-plan assumptions or unverified runtime state.
- Start: 2026-12-02 (Asia/Manila). Status: IN_PROGRESS.
- Next: Search existing Desktop deployment documentation and canonical/staging deployment configuration; if hardware facts remain ambiguous, use read-only server inventory only if secure SSH details are already configured.
- Current read-only verification: strict key-only SSH to `ravadmin@62.83.120.40` using the existing verified host-key file succeeded. Host reports Ubuntu 24.04.5 LTS, x86_64, 4 virtual CPUs (QEMU Virtual CPU 2.5+), 7.8 GiB RAM, root filesystem 157 GiB (about 137 GiB free). Netcup provisioning record identifies the plan as VPS Lite 2 G12s with 160 GiB disk in Nuremberg.
- Runtime check: staging API `https://api.staging.62-83-120-40.sslip.io/health/live` returned HTTP 200. Remote service is active; UDP 7770 listens on 0.0.0.0. Docker reports `rav-staging-api-1`, `rav-staging-caddy-1`, and `rav-staging-postgres-1` healthy.
- Deployment summary: API, PostgreSQL 17 `rav_staging`, and Linux x86-64 Unity Dedicated Server all run on the same Netcup VPS. PostgreSQL is private on the Docker network; the Local API reaches that same database through the protected SSH tunnel. Public API uses HTTPS; game endpoint is `62.83.120.40:7770/UDP` with DTLS configured.
- Documentation note: older Desktop `INFRASTRUCTURE.md` and `API_CONFIGURATION.md` still contain pre-Netcup/Altare status. The later Netcup live checkpoints and this read-only SSH/HTTPS check supersede those historical lines.
- Result: current hosting location and hardware reported with current runtime evidence; no infrastructure or application settings were changed and no secrets were exposed.
- Status: COMPLETED
- Completed: 2026-12-02 (Asia/Manila).

## 2026-12-02 — Assess RAV readiness for external funding and distribution — IN_PROGRESS
- User request: Review the RAV deployment and site context, then deeply research practical funding, crowdfunding, investor, and distribution paths for the playable demo.
- Scope: Inspect only current product/website/release documentation and existing deployment evidence; identify what can be publicly demonstrated and what is not yet a release-ready promise. Then research current third-party terms and eligibility. No code, server, account, store listing, payment, or outreach changes.
- Acceptance: Deliver a sourced, prioritized funding plan matched to RAV's actual stage, with country/payout caveats, demo-hosting options, realistic next steps, and verified official links.
- Start: 2026-12-02 (Asia/Manila). Status: IN_PROGRESS.

### Funding and distribution assessment completed — 2026-12-02
- Reviewed the original RAV Codex chats/context, current staging documentation and the user-opened staging website. In the browser, checked the home, game description, media, contact/support, and roadmap pages; returned the tab to its original roadmap URL afterward.
- Website currently provides a game overview/catalog and 53 media assets, including gameplay captures. It explicitly has no trailer file, no public release schedule/dates, no support/contact channels or active payment links, and no visible demo-download CTA. The site is on a technical api.staging...sslip.io hostname; treat it as staging rather than a production marketing URL.
- Current hosting evidence is staging-only: API, PostgreSQL 17, and the Unity Linux dedicated server share a Netcup VPS; there is no production/load/uptime validation. Do not market this as scaled live service.
- Practical Ukrainian individual payout paths identified: itch.io Payouts (tax interview, PayPal/Payoneer, minimum USD 5, 7-day transaction hold and staff review typically 10–14 days; itch.io is merchant of record for VAT) and Patreon local bank transfer via Payoneer (Ukraine/UAH available; Ukraine creators do not have Patreon PayPal payout). Ko-fi can take PayPal directly; its one-time tip fee is 0% in Free mode plus processor fees, but confirm the Ukrainian PayPal account is enabled for the intended commercial payments. Platform payouts do not remove Ukrainian tax obligations.
- Kickstarter is unavailable to a Ukraine-based individual under its creator-country list; Indiegogo's standard payout-currency list does not include Ukraine. A Ukrainian FOP does not solve the unsupported-country issue. Do not form a foreign entity just to bypass onboarding.
- Steam: $100 fee per app (recoupable after $1,000 adjusted gross), individual onboarding is allowed. Free demo/Playtest helps distribution/validation; Playtest access cannot be sold. Early Access can earn sales only for a currently playable product and Steam explicitly says it is not a crowdfunding method.
- Funding avenues: targeted pitch to Indie Fund (playable Windows build, 1–2 minute gameplay video, budget; typical asks USD 10–50k, syndicate not publisher), Outersloth (mostly premium PC/console/mobile; recoup/revenue-share; pitch deck), and Kinetic Publishing (unreleased PC/console project typically 12–18 months from completion; pitch deck/demo/financial roadmap). UCF 2027 individual scholarship could be explored only if RAV honestly fits a specific cultural-artistic output and the applicant meets its Ukraine/activity criteria; deadline 2027-01-05, UAH 100–250k, funded execution no earlier than 2027-04-01. Creative Europe MEDIA 2027 and USF Startup EDGE do not fit the current RAV demo/eligibility or sector without material changes.
- Recommendation: publish the playable build via itch.io as free/pay-what-you-want with a verified individual payout route; add a real support/contact funnel; prepare gameplay video, one-page pitch, budget and milestone plan; approach a small set of investors/publishers; consider Steam after operational readiness and acceptable $100 fee. Do not reopen the FOP or create a company solely to host the demo; get Ukrainian tax advice before recurring commercial receipts.
- No account, website, server, code, build, store listing, campaign, or external outreach was changed or submitted.
- Status: COMPLETE. Completed: 2026-12-02 (Asia/Manila).

## 2026-12-02 08:57:55 +08:00 — Diagnose the default robot icon appearance — IN_PROGRESS
- **User request:** Inspect why the default robot icon looks funny or strange; clarification: the user means the icon of the default robot.
- **Scope:** Inspect the actual starter-robot source image, its stable-code mapping, and UI rendering dimensions/cropping. Diagnose only; do not edit or generate assets without a direct request.
- **Acceptance:** Explain whether the odd appearance comes from the source art or how the site renders it, with the confirmed image path.

### Starter icon diagnosis — 2026-12-02 08:58:45 +08:00
- The Nova Syndicate starter machine (
v_l1_starter, N-4 Whitecap) maps to public/assets/nv-nv-l1-starter.webp through src/data/vehicleImages.ts.
- Inspected the actual source asset and Tech Tree renderer. The image itself has a wide, boxy turret/body, a large front cannon, and short legs; the rendered node uses object-fit: contain in an 86×64 px image area, so it is not stretched or cropped. The odd silhouette comes from the source artwork.
- No source asset or UI code was changed.
- **Status:** COMPLETE.
- Journal correction: the PowerShell here-string interpolated the leading `$n` in `nv_l1_starter`; the intended stable code is `nv_l1_starter`.

## 2026-12-02 09:09:07 +08:00 — Install selected locked-research robot icon — IN_PROGRESS
- **User request:** Use the selected short-legged robot icon as the default silhouette in locked research nodes and replace the old icon.
- **Scope:** Verify the chosen PNG and current canonical/staging Tech Tree implementation; add the asset, replace the inline SVG in both mirrored website sources, update the frontend owner documentation, and validate build/browser rendering. Preserve all unrelated working changes.
- **Acceptance:** Every locked node displays the selected brass icon on transparent background; open vehicle nodes remain unchanged; canonical and staging website copies match.

### Selected icon integrated and builds passed — 2026-12-02 09:13:26 +08:00
- Copied the user's selected PNG into canonical and staging `ClientApp/public/assets/locked-machine-silhouette.png`, preserving alpha and resizing to a 1024×1024 Power-of-Two canvas with premultiplied-alpha LANCZOS. The two asset hashes match.
- Replaced the inline generic SVG in canonical and staging `TechTreePage.tsx` with the shared PNG asset. Tuned its display size/position so it fits the icon cell beside the lock badge. Updated both website frontend owner docs.
- Canonical and staging `npm run build` both passed. `git diff --check` passed; only Git's expected CRLF conversion warnings appeared. Source, CSS, and asset hashes match between canonical and staging.
- The local API is not listening on port 5220, so a direct local page check cannot run yet. Next run lint and use the frontend development server with a read-only proxy to the existing staging catalog/tree API to visually confirm the locked nodes.

## 2026-12-02 09:19:26 +08:00 — Use one canonical frontend source for staging packages — IN_PROGRESS
- **User request:** Remove the need to maintain two website source copies; make Unity/API and staging use the canonical RavApi/ClientApp source.
- **Scope:** Change the staging bundle packager to materialize ClientApp from the canonical source into the self-contained bundle at packaging time; remove the tracked staging frontend source snapshot; update package and frontend/deployment documentation; preserve runtime bundle layout and Docker context.
- **Acceptance:** The repository has one maintained frontend source; Unity root Dockerfile still builds it; staging package assembly generates a complete frontend copy with hash verification; local canonical build and staging packager/static validations pass without changing any VPS or live service.
- **Status:** IN_PROGRESS. Preserve existing API snapshots and unrelated working-tree changes. Do not commit, deploy, or mutate production/staging services.

### Locked research icon — completed 2026-12-02
- The selected transparent robot PNG is now the canonical locked-node icon. The local browser rendered the API-backed Iron Alliance tree: all 6 locked-node `<img>` assets loaded successfully at 1024×1024; 4 visible vehicle nodes remained intact. The in-app browser tab and Vite process were closed afterward.
- Canonical frontend `npm run build` passed. Staging API catalog/tree proxy returned HTTP 200 with 8 catalog vehicles and 11 Nova Syndicate nodes/10 edges during the visual check.
- Status: COMPLETED.

### One canonical frontend source for both builds — completed 2026-12-02
- Removed the tracked staging `ClientApp` source snapshot (95 tracked paths) and ignored the old generated staging build directory. `RavApi/ClientApp` is now the single maintained frontend source. Unity's root Dockerfile builds it directly; staging packaging materializes it into `api/ClientApp` in the temporary self-contained bundle and verifies file count plus SHA-256 before archive creation.
- The first package attempt exposed pre-existing drift in four clean staging API source files required by the existing API parity gate. Synchronized only `MatchesController.cs`, `ApiExceptionHandler.cs`, `DatabaseConnectionStringFactory.cs`, and `DedicatedServerAuthenticationHandler.cs` from canonical API source; all 57 `.cs`/`.csproj` files now match. No active server or database was changed.
- Updated frontend/deployment docs, staging README/Dockerfile notes, and `.gitignore` for the generated bundle path.
- Verification: canonical `npm run build` passed; PowerShell packager syntax parsed; source icon/tree visual check passed; full `package-staging-bundle.ps1` passed, its Unity source/payload hashes matched 189/189 files, it included 96 canonical frontend files with matching SHA-256, and archive manifest/checksum verification passed. `git diff --check HEAD` passed with only expected line-ending warnings.
- Created local bundle `deploy/staging/artifacts/RAV-Staging-3B-20261202T012934Z.tar.gz` (SHA-256 `4b6d224bb987464781472fe00cf57d4d4113875ea94da00bad6ff943ebf36a3d`). No Docker image build, VPS deployment, database operation, or production change was performed.
- Status: COMPLETED.


## 2026-12-02 09:39:50 +08:00 — Add a focused administrator user-management page — IN_PROGRESS
- **User request:** Create a separate, simple, convenient admin page to list/search users and safely modify user parameters, including currency and XP; add other useful admin actions where justified.
- **Scope:** Inspect existing admin auth, player/profile and economy APIs, frontend routing/style, and audit/logging patterns. Reuse admin authorization, add narrowly scoped admin APIs/UI, validate bounds and audit mutations, update system docs. Do not mutate real user accounts or deploy.
- **Acceptance:** An authorized admin can search/select users, inspect relevant balances/progression, apply bounded adjustments with clear confirmation/result feedback, and audit the change; regular users cannot access the page or endpoints.
- **Status:** IN_PROGRESS. Preserve existing user edits and live staging/production data.

### Admin user-management page implemented — 2026-12-02
- Added a standalone page at `/admin/users`, served from outside `wwwroot` only through an endpoint requiring the existing `admin` role. No link or route entry was added to the public-site navigation.
- Added admin-only paginated search by username/ID, profile/progression details, and bounded adjustments for Bolts, Adamant, Free XP, MMR, and owned-machine XP. Deltas are atomic, limited to ±1,000,000, cannot produce negative/overflow balances, and require a reason. The new durable audit row records actor, target, resource, before/after values, machine snapshot, reason, and timestamp in the same transaction.
- Added migration `20261202014551_AddAdminPlayerAdjustmentAudit`; it was generated but not applied to any database. No real account was changed and no deployment was performed.
- Synchronized the canonical API source/project files and protected admin page into the staging API snapshot; all 61 `.cs`/`.csproj` files match, and both admin page copies have the same SHA-256.
- Validation: canonical and staging `dotnet build --no-restore` both passed with 0 warnings/errors; inline admin JavaScript passed `node --check`; `git diff --check` passed (Git reported only line-ending notices). The already-running process on port 5220 is still the earlier build and currently falls back to the public SPA at `/admin/users`; the admin page becomes available after the updated API is built/restarted and its audit migration is applied through the controlled migration step.
- **Status:** COMPLETED. No live database migration or service restart was performed.

## 2026-12-02 10:07:52 +08:00 — Diagnose admin page 403 on Netcup — IN_PROGRESS
- **User request:** Investigate why the new direct admin page at /admin/users returns HTTP 403 after the API deploy and fix the cause.
- **Scope:** Inspect deployment/source routing, admin role claims/provisioning, and browser response. Preserve role protection; do not grant broad/public access or alter real accounts without verified authorization. No secrets or passwords in chat.
- **Acceptance:** Explain the precise source of the 403 and make the page accessible to the intended administrator while keeping non-admin users denied. Record checks and deployment/database requirements.
- **Status:** IN_PROGRESS.
- **Confirmed cause (2026-12-02):** The live same-origin `GET /players/me` returned account `zekziner`, ID `7`, `isAdmin: false`. Registration hard-codes `IsAdmin=false`; JWTs carry `user` or `admin` from that database flag; both `/admin/users` and `/admin-api/users/*` require role `admin`. Therefore the 403 is the intended authorization result, not a missing frontend route. No account or database was changed.
- **Required to finish:** Explicit owner authorization is needed before promoting account ID 7 to admin because that grants access to all player records and economy/progression adjustments. After promotion, sign out/in to receive a fresh role claim. The deployed DB must also have migration `20261202014551_AddAdminPlayerAdjustmentAudit` applied; our codebase/docs show it was generated but never applied by us, and the user-detail endpoint queries that audit table. Whether it was manually applied on staging is unverified.
- **Authorization received (2026-12-02):** User explicitly confirmed promoting `zekziner` (ID 7) to admin in staging. Perform only the ID+username-guarded role update; preserve page/API authorization. Verify state without exposing secrets, then tell user to sign out/in for a refreshed JWT claim.

- **Netcup preflight passed:** Strict-host-key SSH reached `rav-staging-postgres-1`; database identity is `rav_staging` / runtime role `rav_staging_runtime`; the exact guarded row was `7 | zekziner | false`. No other account was queried or changed. Proceeding with one row-only update.
- **Role update completed (2026-12-02):** On Netcup `rav_staging`, guarded update `WHERE Id=7 AND Username=zekziner AND IsAdmin=false` changed exactly one row. Read-after-write confirmed `7 | zekziner | true`. No other player rows were changed.
- **Remaining admin-page dependency:** Read-only migration-history check returned false for `20261202014551_AddAdminPlayerAdjustmentAudit`. The user-detail endpoint reads this table, so profile details/audit and adjustments will need the controlled staging migration job. It requires a fresh validated staging backup and is separate from the explicitly authorized role update; not applied in this operation. Ask before running the migration job.
- **Status:** IN_PROGRESS; role grant is complete. User must sign out and sign in again for a fresh JWT; migration remains pending authorization.
- **Follow-up test requested (2026-12-02):** User reported that /admin/users still displays HTTP 403 after the role update and asked me to test it directly. Re-check current browser session and live route/API behavior; do not weaken authorization. Distinguish stale JWT/cookie state from a server-side role/config issue and the already-confirmed pending audit migration.

- **Follow-up browser comparison (2026-12-02):** In the user's Chrome profile, a fresh `/players/me` request succeeds for ID 7 `zekziner` and reports `isAdmin: true`, but `/admin-api/users` and `/admin/users` return 403. The in-app browser's separate session can list users. The Chrome session is authenticated but its JWT role claim is stale from before the admin promotion; `OnTokenValidated` checks session validity only, while JWT role is set at token issuance. Fix by syncing the role claim from the current player row during JWT validation, preserving the existing `admin` policy. The admin detail panel's database migration dependency is a separate issue and remains unapplied/unverified.
- **Implementation checkpoint (2026-12-02):** Updated canonical and staging `Program.cs` JWT validation to load active session plus current `Players.IsAdmin` in one database query and replace the validated identity's role claim with `admin` or `user`. This makes grants/revocations immediate while preserving the same protected routes. Updated both copies of the auth/authorization guide. No live deployment or database migration was run.
- **Validation (2026-12-02):** `dotnet build RavApi/RavApi.csproj --no-restore` and the staging snapshot build both succeeded with 0 warnings/errors. `git diff --check` passed for the changed API/docs/journal files; canonical and staging `Program.cs` contents match.
- **Live-browser result:** Before deploying this fix, Chrome still returns 403 for `/admin/users` and `/admin-api/users`; `/players/me` succeeds and confirms the account is authenticated/admin in the database. The in-app admin session loads the 7-user list, while profile detail still fails due the separately pending audit migration. The running staging service has not been redeployed, so the new role-sync behavior is not live yet.
- **Next step / status:** Publish the updated staging API through the user's Unity deployment panel, then verify `/admin/users` in the same Chrome session. Keep the task `IN_PROGRESS` until that live verification; do not apply the audit migration as part of this fix.

## 2026-12-02 10:41 +08:00 — Retest after owner redeployed admin-role fix — IN_PROGRESS
- **User request:** The user reports they rebuilt and redeployed, but `/admin/users` still does not work. Reproduce in Google Chrome, find the new cause, rebuild/redeploy the correct API artifact ourselves where available, and continue live testing until the admin site works in Chrome.
- **Scope:** Preserve the current admin-only authorization, existing repository edits, live account data, and the previously recorded pending audit migration. Trace the Unity/build-panel artifact path and verify the deployed `/admin/users` and `/admin-api/users` responses. Do not apply the audit migration unless separately authorized.
- **Acceptance:** In the user's Chrome profile, the admin URL serves the page and the user list/API load successfully for `zekziner`; ordinary users remain denied. Record any separate profile-detail/migration dependency.
- **Status:** IN_PROGRESS.
- **Post-redeploy retest:** Current Chrome session returns 200 for `/players/me` and `/admin-api/users`; `/admin/users` serves the HTML after the session has been exercised, but its profile-detail request `/admin-api/users/7` returns 500 (`traceId` captured in the browser only). The user list is visible; the detail panel still fails.
- **Confirmed likely cause:** `GetDetails` reads `AdminPlayerAdjustments`, and staging's deployment runbook requires a separate migrator run. Previous read-only history check showed migration `20261202014551_AddAdminPlayerAdjustmentAudit` absent. User's current request now directs end-to-end staging rebuild/deploy/testing until functional; proceed staging-only with its controlled backup/migration/deploy pipeline, preserving production and unrelated data.

- **Final root cause (verified):** The live staging API image had been rebuilt separately from its database migration. `/opt/rav-staging/api` was an older build context without the admin-audit migration, and `rav_staging.__EFMigrationsHistory` did not contain `20261202014551_AddAdminPlayerAdjustmentAudit`; the admin profile endpoint queried the missing table and returned HTTP 500. This was a schema/deployment mismatch in the single staging database, not evidence of a second staging database.
- **Staging repair:** Packaged and checksum-verified `RAV-Staging-3B-20261202T024855Z.tar.gz` (SHA-256 `5232857c2dc2e0452263a0c0b7e275f1885a4ceb8f36bfc73f9eb4a7598be249`; 647 manifest entries). Preserved the previous API source context at `/opt/rav-staging/api.previous-codex-20261202T024855Z` and `/var/backups/rav-staging/source/api-before-codex-20261202T024855Z`. Created validated PostgreSQL backups `/var/backups/rav-staging/postgres/rav-staging-20261202T025121Z.dump` and `/var/backups/rav-staging/postgres/rav-staging-20261202T025327Z.dump` before migration.
- **Build/deploy:** Ran the staging-only deployment as release `codex-20261202-adminfix`. Rebuilt `rav-api:staging-codex-20261202-adminfix` and the migrator, applied the missing migration, completed the seed stage, and restarted API/Caddy. The API, Caddy and PostgreSQL containers are healthy; `/health/live` and `/health/ready` both return HTTP 200. Migration history now shows `20261202014551_AddAdminPlayerAdjustmentAudit` as the latest migration.
- **Chrome verification:** In the user's Chrome session, `/admin/users` loads normally; the admin list shows 7 users, `zekziner`'s profile and vehicle details load, and searching for `zekziner` returns one matching account. Restored the full list and left the page open in Chrome. No profile adjustment was submitted.
- **Status:** COMPLETE. Completed: 2026-12-02 (Asia/Manila).
## 2026-12-02 — Fix Chrome direct-navigation 401 on admin page — IN_PROGRESS
- **User request:** Diagnose why testing the admin page in Chrome shows HTTP 401 even though the user is signed in; fix and verify the cause.
- **Scope:** Trace website auth cookies, admin page route protection, browser navigation behavior, and staging deployment. Preserve admin-only access to data/actions, CSRF protection, existing database/accounts, and unrelated local changes. Deploy only the confirmed auth-navigation fix to staging if tests support it.
- **Acceptance:** Direct navigation to `/admin/users` works in the user's Chrome session; admin list/data remain protected and load for `zekziner`; document and verify a root cause with live/browser evidence.
- **Start:** 2026-12-02 (Asia/Manila).
- **Status:** IN_PROGRESS.
- **Next:** Read API orientation/auth system documentation, inspect current working-tree state and cookie/page owners, then reproduce the distinction between external direct navigation and same-origin navigation.
## 2026-12-02 — Extend admin controls for accounts and vehicles — IN_PROGRESS
- **User request:** Add admin actions to grant/revoke admin role, delete accounts, grant vehicles, and remove vehicles. Show the available vehicle names and explain how the admin uses each action. Then rebuild and deploy the API.
- **Scope:** Extend the existing hidden admin page and admin-only API with explicit confirmations, authorization and integrity guards, and auditable changes. Inspect current vehicle catalog and account/vehicle/match relationships before implementing deletion semantics. Preserve player history where possible, existing accounts, database safety, and unrelated working-tree changes. Build, validate, package, and deploy to staging only; verify the live admin controls without changing any real accounts.
- **Acceptance:** The staging admin can safely manage roles/accounts/vehicle ownership from `/admin/users`; the page lists exact vehicle names; API and UI builds pass; deployment health and read-only live admin behavior are checked; final response explains each operation and its risks/constraints.
- **Start:** 2026-12-02 (Asia/Manila).
- **Status:** IN_PROGRESS.
- **Next:** Read the API system index and admin/auth/player/database/deployment docs; inspect current working tree and relationship/delete rules before coding.
### Resolution of direct-navigation report — 2026-12-02
- The owner subsequently reported that the admin page now appears to work. No cookie/auth source change was made for the earlier Strict-cookie hypothesis; this task continues with the newly requested admin controls rather than treating an unverified cookie change as implemented.
- **Status:** Owner reports working; no further change requested for direct navigation.

### Admin controls discovery checkpoint — 2026-12-02
- Existing working tree already contains substantial, intentional website/admin work from earlier tasks, including the standalone admin page, admin users API, the player-adjustment migration, current admin role synchronization, the one-source frontend packaging changes, and locked-machine icon. Preserve all of it; do not reset or discard.
- Current database model cascades player deletion to `UserVehicles`, `UserVehicleResearches`, and `MatchParticipants`; `UserSessions` and `ConnectionTickets` have no player FK, so delete must explicitly remove them in the same transaction. Existing player-adjustment audit rows have no FK and remain after deletion.
- Current `UserVehiclesController` prevents removing a player's last machine and picks a replacement active machine when the active one is removed. Admin actions will keep the same invariant. Revoke also removes active ownership and picks a replacement; research records remain as they do after the normal sale flow.
- Current visible catalog has 8 machines (4 per faction); hidden entries are not playable/unlockable. Admin grant selector will use only `Vehicles.IsVisible=true`, with live names from the API.
- Implementation decision: add an append-only `AdminUserActionAudits` table without player foreign keys (so account-deletion evidence survives), current-admin/self/last-admin protections, exact username deletion confirmation, bounded mutation DTOs, and CSRF through the existing global cookie-auth middleware. No actual player account or balance will be changed during smoke testing.
- **Next:** Implement canonical endpoints/UI/docs and additive migration, mirror API-owned files into the staging package source, build and validate locally, then package and deploy the API to staging using the existing backed-up migrator pipeline.
### Admin account and vehicle controls — deployed to staging (2026-12-02)
- Implemented admin grant/revoke with self/last-admin protections; exact-name and reason confirmation for account deletion; active-match deletion guard; visible-catalog vehicle grant (free, research unlocked, first machine active); vehicle removal (last machine protected, active replacement chosen, research retained). Role, account, and vehicle mutations have a durable append-only audit with identity snapshots and no player FK so deletion evidence remains.
- Admin page remains hidden from public navigation at `/admin/users`. It now shows a global recent-action log, per-account action history, owned machines, and a dynamic grant selector. Cookie-authenticated mutations use existing CSRF enforcement. No actual account, role, balance, or vehicle data was mutated during verification.
- Added migration `20261202034046_AddAdminUserActionAudit`; canonical and staging API builds passed with 0 warnings/errors, the admin page inline JS passed `node --check`, package validation passed, and source/staging `.cs`/`.csproj` parity passed.
- Built and deployed staging API release `codex-20261202-admin-controls` from archive `deploy/staging/artifacts/RAV-Staging-3B-20261202T034430Z.tar.gz` (SHA-256 `454cdbe8f83d0c83a7686c455f19d0e843ffa4f87c3f292596ba85f789bf3e1d`). The prior API context remains at `/opt/rav-staging/api.previous-codex-20261202-admin-controls` and `/var/backups/rav-staging/source/api-before-codex-20261202-admin-controls`. Staging PostgreSQL backup before migration: `/var/backups/rav-staging/postgres/rav-staging-20261202T035246Z.dump`.
- Migration `20261202034046_AddAdminUserActionAudit` is present in staging history. API, Caddy, and PostgreSQL containers are healthy; `/health/live` and `/health/ready` return HTTP 200. Unauthenticated requests to `/admin/users`, `/admin-api/users`, and `/admin-api/users/vehicles` return HTTP 401 as expected. Public catalog returns 8 visible machines: TZ-18, TZ-23 101F, TZ-42, YUG Titan, N-4 Whitecap, N-17, ARGUS-7B, Cormorant 8C.
- Authenticated visual verification in Chrome was attempted after deployment, but Computer Use stopped because it could not confidently determine the active browser URL. No further UI actions were taken. The server-side build/deploy and read-only checks passed; the owner's signed-in page can be reloaded at `https://api.staging.62-83-120-40.sslip.io/admin/users` to inspect the controls.
- **Status:** COMPLETE; authenticated visual check is limited by the stopped Computer Use session.
## 2026-12-02 — Diagnose and repair admin page in Google Chrome — IN_PROGRESS
- **User request:** Open Chrome, determine why the staging admin page fails there, and make the admin page work in Chrome.
- **Scope:** Reproduce in the user's Chrome session and compare it with the staging server and any working browser session; inspect authentication cookies, redirects, routing, and API responses; fix the confirmed cause while keeping all admin routes protected. Do not mutate accounts, roles, balances, or vehicles during testing. Deploy to staging only if a code fix is needed and report precisely what was verified.
- **Acceptance:** The signed-in Chrome session can directly open `/admin/users`, load the user list and selected user details, while unauthenticated users remain denied.
- **Start:** 2026-12-02 (Asia/Manila).
- **Status:** IN_PROGRESS.
- **Next:** Read API system docs, compare current Chrome behavior against staging endpoints, then test and fix the failing browser path.- **Owner-provided staging test login:** User explicitly supplied the staging admin username/password so I can authenticate to the site for Chrome diagnosis. Use only in the RAV staging login page if needed; never echo or persist the password. This is authorization to test sign-in only, not to change account data.
## 2026-12-02 — Підключити наявні іконки техніки в адмінці — IN_PROGRESS
- **Запит:** Перевірити, чи адмінка підтягує наявні іконки техніки; якщо ні — підключити їх за загальним правилом повторного використання іконок RAV.
- **Межі:** Перевірити адмінський список техніки, canonical icon map/assets та всі відповідні поверхні адмінки. Не змінювати акаунти, ролі, валюту, досвід, власність техніки чи базу даних. Зберегти наявні зміни в робочій копії. Перевірити збірку та відображення; staging-деплой лише в межах чинної авторизації користувача на проєкт.
- **Критерій завершення:** На адмінській сторінці відповідні наявні іконки відображаються у списках/виборі техніки; збірка й перевірка проходять; дані гравців не змінені.
- **Старт:** 2026-12-02 (Asia/Manila).
- **Статус:** IN_PROGRESS.
- **Розширення обсягу (2026-12-02):** Користувач попросив перевірити весь сайт та адмінку, виправити підтверджені проблеми, підключити наявні іконки й після цього передеплоїти staging для його тестування в браузері. Додаткове приймання: пройти всі публічні маршрути та безпечні кнопки/форми, перевірити адмінку read-only; не виконувати рольові, економічні, vehicle чи account mutations.
## 2026-12-02 — Повний аудит сайту й адмінки; staging передеплоєно — COMPLETE
- **Запит:** Перевірити весь сайт та адмінку, виправити знайдене, передеплоїти staging і залишити сторінки для перевірки власником у Chrome.
- **Знайдена проблема:** У staging snapshot файл RavApi/AdminPages/users.html відрізнявся від canonical-файлу. Збірка використовувала застарілу адмінку без мініатюр власної техніки та прев’ю під час видачі/вибору машини. Синхронізовано canonical HTML у staging snapshot; обидва файли мають SHA-256 B1F1E9BF2A6439F1E6C72A53AAE3DD4D1433DB7B610617CF0DB51569F397FB51. Використовується спільна карта зображень сайту й адмінки.
- **Пакет:** deploy/staging/artifacts/RAV-Staging-3B-20261202T045918Z.tar.gz, SHA-256 fb159352746a9ec14678909daaa8c2ae225b79533d1f1ef14fa9ac0e921572a2. Маніфест пакета перевірено на сервері; HTML адмінки збігається з canonical.
- **Деплой:** API образ rav-api:staging-codex-20261202-admin-icons активний і healthy. Перезапущено лише контейнер API; PostgreSQL, Caddy, Unity, схема та дані гравців не змінювалися. Міграції/seed не запускалися.
- **Перевірка HTTP:** /vehicles віддає HTML для браузерного Accept і JSON для API Accept; /health/live, /health/ready, карта зображень і файл зображення — 200. Без входу /admin/users скеровує на login, а /admin-api/users повертає 401.
- **Chrome:** Перевірено всі відомі публічні маршрути (головна, гра, каталог, сторінки роботів обох фракцій, дерево, профіль, roadmap, media, contact, login/register, privacy/terms, очікуваний 404). У маршрутах немає зламаних img; початкові індикатори завантаження змінюються на дані після відповіді API. Перевірено пошук, очищення/фракцію/рівень каталогу й перемикачі список/сітка, дерево обох фракцій та вкладки профілю. Консоль браузера без помилок.
- **Адмінка:** Chrome показав список і профіль. Перевірено пошук і вибір користувача, власні мініатюри й обидва прев’ю: п’ять зображень завантажилися з правильних /assets/*.webp, усі мають природну ширину 1024 px. Перемикач досвіду показує прев’ю машини; самостійне зняття адмін-ролі та видалення власного акаунта заблоковані. Кнопки зміни балансу, ролей, техніки та акаунтів під час перевірки не виконувалися.
- **Результат:** Chrome лишено відкритим на каталозі та адмінці для тестування власником. Жодних користувацьких ігрових даних не змінено.
## 2026-12-03 — Remove BOBCATTRACK from public RAV website — IN_PROGRESS
- **User request:** Remove public BOBCATTRACK/BobcatTrack/Bobcat Track branding across all public pages, metadata, and language variants; replace with neutral independent-developer/RAV project wording. Do not publish or deploy.
- **Scope:** Inspect only public website source/content and locale/metadata owners. Change public branding only; do not rename API, database, server, package, namespace, or other runtime identifiers. No gameplay, media, feature, roadmap, or contact-data changes.
- **Acceptance:** All public UI/routes and locale resources no longer show the three brand spellings; specified presenter/studio/API badges become neutral per locale; public metadata/SEO/Open Graph are checked; remaining technical-only identifiers are recorded. No tests, build, publish, or deployment.
- **Start:** 2026-12-03 01:10 Asia/Manila.
- **Pre-existing state:** The repository already has extensive modified/untracked API/frontend/admin/staging work and a modified TASK.md. Preserve all of it; this entry is append-only and task changes will be limited to the public branding strings.
- **Next:** Read frontend ownership/docs, then search canonical public website source and identify every locale and public metadata source before editing.

### Public branding inventory — 2026-12-03 01:13 +08:00
- Read the canonical frontend owner guide: `RavApi/ClientApp` is the sole maintained website source; staging packaging materializes it from this canonical tree and verifies hashes. No duplicate frontend source needs editing.
- The site supports EN/UK/RU (`src/app/Language.tsx`). Public references are in `index.html` SEO description, language-specific hero/contact/legal/media copy and runtime description, `HomePage.tsx`, `SiteShell.tsx`, and `AdditionalPages.tsx`.
- The old public identity also appears in the Contact card, its copy-label button/clipboard value, footer/sidebar, home hero kicker, and inaccurate description of the author. Generic “studio” wording appears in legal and media captions. No Open Graph or Twitter title/description tags are configured; the static document title and dynamic page titles contain only RAV.
- Inspected the RAV wordmark asset: it contains only “RAV / Robotic Assault Vehicles”; the media file itself is already neutral and will not be changed. The public text caption can use neutral RAV-project attribution.
- Remaining repository changes are extensive and pre-existing (API, frontend, admin, staging packaging, assets, generated obj files); no task files are to be reset or broadly synchronized. No source files have been changed for this task yet.
- **Decision:** Replace public author/studio positioning with “Independent game project” and “Developer / Independent developer” in EN/UK/RU; neutralize developer-referenced legal text and the public wordmark caption without changing the image, behavior outside the developer label copier, API/service naming, gameplay, roadmap, or contact data. Do not add Open Graph claims. No tests/build/deploy.

### Neutral public branding implemented and verified — 2026-12-03 01:20:14 +08:00
- Updated the public home hero, sidebar/footer, contact/developer card and copy label, legal-page references, localized media caption, static SEO description, and runtime localized description. The author label is now “Developer / Independent developer”; the badge is “RAV PROJECT”; the home kicker is “INDEPENDENT GAME PROJECT” or its localized equivalent.
- Updated the asset preparation script's fallback wordmark caption so future generated media metadata remains neutral. The actual RAV wordmark image was inspected and left unchanged; it contains only RAV / Robotic Assault Vehicles.
- Changed files: `RavApi/ClientApp/index.html`, `RavApi/ClientApp/src/app/Language.tsx`, `RavApi/ClientApp/src/components/SiteShell.tsx`, `RavApi/ClientApp/src/pages/HomePage.tsx`, `RavApi/ClientApp/src/pages/AdditionalPages.tsx`, `RavApi/ClientApp/src/styles.css`, `RavApi/ClientApp/src/data/media.json`, and `RavApi/ClientApp/scripts/prepare-assets.mjs`.
- **Verification:** Static source scan across the canonical website (including public source, localization dictionaries, metadata, and asset-generation copy) found zero BobcatTrack/Bobcat Track/old live-badge/studio-brand references. A repository-wide text scan found the requested brand only in this internal TASK.md record; no filenames or runtime technical identifiers contain it. Static and dynamic page titles contain only RAV. No Open Graph/Twitter metadata is configured.
- `git diff --check` reported no whitespace errors; Git printed only its configured LF-to-CRLF notices. No build or tests were run, as requested. Nothing was published or deployed; staging/live site remains unchanged until the owner deploys.
- **Status:** COMPLETED. Completed: 2026-12-03 01:20:14 +08:00 (Asia/Manila). Pre-existing modified/untracked files were preserved; no commit or push was performed.

## 2026-12-03 — Present RAV as an independent playable-demo project — IN_PROGRESS
- **User request:** Clearly state that RAV is an independently developed multiplayer game by Taras Samaryn, at the playable-demo stage, with support funding continued development and possible specialist help for later milestones if budget permits. Keep copy truthful and avoid implying a company, studio, team, hired developers, timeline, budget, or guaranteed spending.
- **Scope:** Review existing site structure/copy; make small targeted additions in existing relevant pages/blocks and EN/UK/RU translations. Do not create a new page/block if existing content can carry the message. Preserve all unrelated and earlier uncommitted work; no API/gameplay/database/deployment changes.
- **Acceptance:** Prospective players and supporters can find the independent-developer, playable-demo, and conditional funding message in existing public site structure; all existing site languages receive natural copy; no unsupported claims or contacts are introduced.
- **Start:** 2026-12-03 02:16:27 +08:00 (Asia/Manila).
- **Pre-existing working tree:** Existing RAV website branding edits from the previous task and extensive API/admin/staging work remain uncommitted. Preserve them; modify only relevant public copy and append this journal entry.
- **Next:** Read frontend ownership/icon guidance, inspect home/about/support structure and language dictionaries, then make a focused copy update and verify source/locales statically.

### Existing placement and copy decision — 2026-12-03 02:18:21 +08:00
- Frontend ownership guide confirms `RavApi/ClientApp` is canonical and staging packaging derives from it. The site already supports EN/UK/RU.
- Reviewed existing layout: the homepage has a `DEVELOPMENT` rail panel with a roadmap link; `/game` is the existing About the Game page; `/contact` already has a Developer card and a Support and voluntary contributions notice. The current support notice explicitly says no payment account/link is available. `/roadmap` distinguishes source-documented systems from unconfirmed suggestions and has no release dates.
- **Decision:** Reuse those exact existing placements: show “Playable demo stage” and Taras Samaryn in the homepage development rail; add the independent-developer/demo facts to the About page summary and contact identity; put the full conditional support wording in the existing support notice, retaining its no-payment-channel disclosure. Update EN/UK/RU and the English/localized SEO description. Do not create UI blocks, new payment links, or roadmap promises; no icon/media changes are needed.
- No source changes for this task have been made yet.

### Independent developer / playable-demo copy implemented and verified — 2026-12-03 02:23:20 +08:00 (Asia/Manila)
- Updated existing public placements only: homepage development rail, About the Game summary, and Contact & Support developer/support content. Identified Taras Samaryn as the independent developer; stated the project has reached a playable demo stage; described support as funding continued development and possible specialist help only if the budget allows.
- Updated the developer card and copy action to show/copy “Taras Samaryn”. Kept the existing notice that no public payment account, wallet, or payment links are available.
- Added corresponding UK and RU translations and updated static and runtime localized SEO descriptions. No page, UI block, contact channel, payment flow, roadmap date, company, or team claim was added.
- Verification: Static check confirmed each new user-facing key has UK and RU translations, the copy action writes the exact developer name, and the payment-channel disclosure remains. git diff --check passed; Git only emitted its configured LF-to-CRLF notices. No build, tests, preview, or deployment was run.
- Pre-existing working-tree modifications were preserved. No commit or push was performed.
- Status: COMPLETED. Completed: 2026-12-03 02:23:20 +08:00 (Asia/Manila).

## 2026-12-03 — Diagnose failed admin balance adjustment — IN_PROGRESS
- **User request:** Find and fix why the admin resource credit shown in Chrome fails. Verify the screenshot's confirmed +1,000 Bolts request before any retry; preserve account data and existing working-tree changes.
- **Scope:** Trace the existing admin adjustment UI, API endpoint, persistence/audit path, and staging migration state. Fix the existing owner and deploy only if required by the confirmed cause. Verify the route safely without duplicating or inventing a player balance adjustment.
- **Acceptance:** Identify whether the confirmed request was applied; identify the exact failure cause; repair and validate the deployed admin adjustment flow without unintended account/data changes.
- **Start:** 2026-12-03 (Asia/Manila).
- **Status:** IN_PROGRESS. First read project instructions and journal; next inspect current repo state, endpoint/UI implementation, and staging read-only audit/balance evidence before deciding whether a code or schema fix is needed.
- **Pre-existing state recorded before diagnosis:** The repository has many unrelated pending changes across the canonical frontend/API, staging snapshot, migrations, generated `obj` output, and removed staging frontend copies. Preserve all of them; restrict implementation to the existing adjustment owner and only the necessary staging mirror/package inputs.

### Admin adjustment failure reproduced and repaired in source — 2026-12-03
- **Live evidence:** API logs show `NpgsqlRetryingExecutionStrategy` rejecting every manual transaction in `AdminUsersController` before execution. This affected adjustments and the other admin mutations using the same pattern. Read-only query confirmed user ID 3 still has 2,608 Bolts and no adjustment audit rows; the screenshot's +1,000 test change was not applied. Audit table exists, so this is not a pending migration issue.
- **Implementation:** Added a shared existing-controller transaction helper that executes the entire unit through EF's configured execution strategy and clears tracked state before each retry. Routed admin role, vehicle grant/removal, account deletion, and balance/progression adjustments through it. Added adjustment retry verification using a fixed microsecond-aligned operation timestamp and matching audit row, so the execution strategy will not reapply a committed credit after an ambiguous commit retry.
- **Files:** `RavApi/Controllers/AdminUsersController.cs` and its staging-package mirror; no schema change or player-data mutation performed yet.
- **Next:** Build canonical/staging API, package and deploy staging API only, then complete the already-confirmed +1,000 Bolts request for user `1111` once in the browser and verify its balance/audit row.

### Admin adjustment deployed and verified — 2026-12-03
- **Cause:** `AdminUsersController` opened manual EF transactions while the configured Npgsql retry strategy was active. The strategy rejects transactions not wrapped as one retryable operation; this exception reached the UI as the generic request failure before the balance update.
- **Fix:** Wrapped admin mutation transactions in `CreateExecutionStrategy().ExecuteAsync`; tracked entities are cleared for retries. Added same-operation audit detection to prevent double-credit after an ambiguous commit. Updated canonical and staging controller copies; no schema changes.
- **Build/deploy:** Canonical and staging API builds passed with 0 warnings/errors. Staging API image `rav-api:staging-codex-20261203-admin-adjustments` is active and healthy. `/health/live` and `/health/ready` both returned HTTP 200. PostgreSQL and Caddy were left unchanged.
- **Live verification:** In the authenticated admin page, the previously confirmed test credit for player `1111` was applied once: Bolts `2,608 → 3,608`, reason `тест`. UI displayed success and the adjustment journal entry. Read-only staging DB query independently returned player ID 3, username `1111`, Bolts `3608`, adjustment `1000`, before `2608`, after `3608`, reason `тест`.
- **Browser note:** The live page flow succeeded in ChatGPT’s embedded browser. The separate Chrome extension control timed out, so this run does not claim a fresh standalone Chrome-extension check.
- **Validation:** `git diff --check` passed for both controller copies. No tests were added. Existing unrelated working-tree changes were preserved.
- **Status:** COMPLETE.


## 2026-12-03 — Show login form for unauthenticated admin route — IN_PROGRESS
- **User request:** When signed out and opening `/admin/users`, show a simple login form instead of a raw HTTP 401 page; after login, return to the admin page.
- **Workflow:** Checked `G:\\AI\\Codex_Memory\\WORKFLOWS` and `HISTORY.md`; no dedicated admin-login routing workflow exists. Read task-journal recovery and existing-logic modification workflows.
- **Scope:** Fix the existing `/admin/users` route/auth handling and any corresponding staging source/package path. Preserve earlier uncommitted website/API changes. Test the signed-out route and post-login return behavior; deploy the existing staging API if this route is served by it.
- **Acceptance:** Direct navigation or logout to `/admin/users` displays a usable login form, with no 401 browser error; a valid login returns to `/admin/users`.
- **Start:** 2026-12-03 05:21:38 +08:00 (Asia/Manila).
- **Status:** IN_PROGRESS.


### Staging 401 cause confirmed — 2026-12-03
- Anonymous request to staging `/admin/users` returned HTTP 401 with `WWW-Authenticate: Bearer`.
- Canonical and staging source already contained an anonymous redirect, but the VPS build context still had the older `.RequireAuthorization("admin")` route and the old admin HTML. The active deployment therefore had not received the login redirect.
- Existing `AuthPage` safely accepts only `returnUrl=/admin/users` and returns there after login. Decision: make the anonymous check explicit before role authorization and send the admin Logout button to that same login URL; deploy only the staging API image, leaving database and Unity untouched.
