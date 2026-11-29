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
