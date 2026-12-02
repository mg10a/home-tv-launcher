# Halo / Smart Home — current handover, 2 December 2026

Read this update first, then the **entire** [28 November handover](HALO_HANDOVER_2026-11-28.md) for the wider project, integrations, safety decisions and recovery history. This update supersedes its statements about separate production/DEV dashboards and their tests. Also read [refactoring notes](REFACTORING.md) and check subsequent Git commits before editing.

Last implementation baseline: `7424363205d137b7dd69bfec835088008bafaf4c` (PR #15). This is an established application, not a new installation.

## Current architecture and completed work

Halo has three screens: Launcher, Smart Home and Family Organiser. Preserve all three and the existing design. The user has a Samsung phone and no development PC; do available work directly through connected tools.

**There is now one maintained dashboard: `index.html`.** The previous `dev/index.html` is a small same-origin forwarding page. Both `/dev/` and `/dev/index.html` lead to the main app. Query parameters and fragments are preserved; the forwarder does not copy, clear or modify storage. Browser tests verified retention of a synthetic stored setting. Same-origin browser storage is shared across these paths, but separate installed Android packages still have their own WebView storage and native capabilities. No forced APK reinstall or account migration was performed.

Use Git branches, pull requests, regression checks and version history for development/rollback rather than maintaining a second full dashboard. Small DEV fixture pages remain useful for testing. **The stopped DEV Eufy backend is separate from the retired DEV webpage and remains preserved.** No HA app, device configuration, pairing or recording was deleted by consolidation.

### PR #14 — shared Eufy extraction

Merged as `4346b6d6a89e6befe598d9c96897095e79045e0b`:

- `eufy-camera.js`: camera availability/selection and battery readings.
- `eufy-live.js`: shared authenticated snapshot/live transport, ACK handling, WebRTC fallback, viewer cleanup and visibility handling.
- Existing behaviour was preserved, including live JPEG preference for the doorbell, bounded retries, lease cleanup and the available-camera/battery fixes.
- All 152 dashboard checks passed in GitHub Actions, including Chromium and TV navigation. An outdated layout test was corrected to check the whole security column instead of the intentionally shorter Kia card; no layout CSS changed.

### PR #15 — one dashboard

Merged as `7424363205d137b7dd69bfec835088008bafaf4c`:

- Removed the duplicate DEV application, over 2,000 lines of obsolete/duplicated code, and two redundant DEV-specific workflows.
- Main already had newer sign-in, camera-state readiness, TV navigation, photo wake, Samsung Food and view-persistence work. Those remain authoritative.
- Preserved production recording order, compact heating text, camera labels and native recording compatibility. No unique DEV feature needed promoting.
- Retained useful recording/error/fallback fixtures as `tests/eufy-recordings.test.mjs` against the main app.
- Added `tests/legacy-dev-url.test.cjs` for forwarding, same-origin routing, query/hash preservation and no storage access.
- Browser tests cover both legacy URL forms, storage retention, camera selection, synthetic JPEG display/ACK and cleanup.
- **139 checks passed.** The count fell because duplicate DEV checks were removed, not because failing checks were disabled.
- Published legacy forwarder and main dashboard were verified accessible. No live HA changes were made during these refactors.

## Current testing and engineering limitations

Run from the repository root:

```sh
node scripts/check-eufy.mjs
node scripts/check-eufy.mjs --browser
```

The first command currently runs 30 focused checks. Browser checks need Playwright/Chromium. Full CI runs:

```sh
node --test tests/*.test.cjs tests/*.test.mjs
```

The shared workflow installs Playwright 1.62.1 and happy-dom 21.0.4. The workspace used in this conversation could not download Chromium; GitHub Actions provided successful real-browser verification. Missing local dependencies are not evidence of an application failure.

Refactoring is incremental, not finished. HA authentication/reconnection/request handling and substantial presentation/feature code remain inline. Shared Eufy scripts currently use the existing global scope and synchronous loading order. Do not independently add `async`/`defer` or change scope without checking startup dependencies. Several older fixtures still use a source-slice compatibility reader (`tests/helpers/dashboard-source.cjs`); camera/battery tests now exercise their shared source directly.

## Operational state — dates matter

These are the last verified/reported results, **not fresh live checks on 2 December**:

| Area | Last established state | Remaining verification |
| --- | --- | --- |
| HA access | Secure browser sign-in succeeded on 28 November | Recheck access; do not assume session persists |
| Doorbell | User confirmed live footage works in Halo on Samsung phone | Battery display after its published fix; current recordings |
| Original Eufy bridge | 0.8.49 running; `camera.doorbell` working | Read current status before any action |
| DEV Eufy bridge | 0.8.39-dev.12 intentionally stopped | Leave stopped/configuration preserved |
| Storage | About 9.1 GiB free after verified abandoned image exports were removed | Current free space and trend |
| Backups | 28 November native backup `07a1e34a`, 926.25 MiB, complete on Yellow, HA Cloud and OneDrive; one local backup | Successful subsequent scheduled backups and retention |
| Samsung Food | 0.3.1 installed; saved login preserved; meal/shopping/control sensors `ok`, four recipes | Current sync and saved weekly-reset settings |
| HA maintenance | No pending updates/repairs at latest November checks | Reinspect current update/repair state |
| Salus graph | Keyed history response fix deployed, regression tested | User-visible current graph/history |

Internal JPEG test on 28 November measured roughly eight frames per second. It did not measure remote phone throughput. User subsequently withdrew the slow-footage report. Do not reopen it as an established fault without new evidence.

Battery fix skips unavailable readings, prefers the active camera bridge and accepts only valid 0–100 values, preserving a genuine 0%. Publication was verified; user has not yet confirmed the displayed percentage recovered. Investigate actual sensor values if it remains unavailable.

## Backups, credentials and recovery boundaries

Read `docs/samsung-food-backups.md` and the November handover before backup/app work. Samsung Food now uses the prebuilt `ghcr.io/mg10a/halo-samsung-food:0.3.1` image, retaining its original slug and private data. Backups no longer need to export its former large locally built image. Preserve registry versions while backups reference them; native restore needs access to download the image.

Keep one local automatic backup with off-device recovery. Prior encrypted full/app backups, the pre-update Samsung Food data snapshot and emergency/recovery instructions were preserved privately in OneDrive. Archive readability was verified, not a full disaster restore. Existing media/share exclusions remained; do not claim these backups duplicate every recording/media source.

Do not put credentials, tokens, private profiles, footage, locations or calendar contents in public GitHub. Do not delete live Docker data, camera recordings, configurations or DEV bridge data as speculative cleanup. Earlier export cleanup was narrowly verified and does not authorise broad pruning.

Repository rollback is a focused Git revert plus checks/deployment. No HA restore/restart is needed to roll back these frontend refactors. Backend changes require their own appropriate backup/rollback plan.

## Next steps, in order

### 1. Read-only live health check first

Verify existing HA access through available tools; use secure sign-in if needed. Previous Nabu Casa HTTP/2 errors were intermittent/historical. If encountered, report the exact blocker rather than repeatedly retrying or replacing credentials.

Inspect:

- Latest automatic backup dates, status in Yellow/HA Cloud/OneDrive, one-local retention and free space.
- Current HA updates and repair notices.
- Original Eufy bridge and actual battery sensors; recordings availability.
- Salus history, Samsung Food sync, calendar data and photo freshness.

Keep the inspection evidence separate from old results. Do not create a new backup, restart an app or actuate a device merely to prove connectivity. Do not assume unavailable physical devices should be deleted.

### 2. Review doorbell popup mapping

Some automatic event-popup code still explicitly targets `event.doorbell_dev_event` and `camera.doorbell_dev`, even though the original bridge is active. Inspect current event entities and desired behaviour before changing it. Preserve stale/duplicate-event rejection, visible-page rules, bounded camera leases and no background battery-camera wake loop. This is a known review item, not a verified repaired feature.

### 3. Extract HA connection code as the next refactor

After the live checks, prepare a branch to separate authentication, reconnect, request IDs, result dispatch and state handling from HTML. First cover existing PKCE/native sign-in, saved-session resumption, disconnect/reconnect, subscription cleanup and state-readiness behaviour. Keep the existing UI and integration contracts. Test before merging; don't redesign authentication or introduce a framework merely for tidiness.

### 4. Household acceptance and later work

Check phone/TV navigation and features not yet physically verified. Samsung Food weekly planning/reset and shopping handoff merit practical testing. Supermarket basket/checkout is not established as delivered. Additional storage remains future capacity planning, not the current prerequisite for routine maintenance.

Maintain the wider project: calendar/birthdays, Kia cache-before-wake limits, Home Connect coffee, pets, private photos, rooms/location, weather and Groobarbs. The November handover records their logic and limitations. **VTech remains the official-app shortcut only**; do not resume direct baby-monitor integration or pairing experiments. E10/HomeBase compatibility still needs exact-model current research if the user revisits purchasing.

## Working agreement

Continue the existing project; do not rebuild. Do read-only checks and reversible repository work directly. Preserve existing authorisations and avoid repetitive permission requests. Ask before a new live service restart/reconfiguration, destructive cleanup, new integration installation or physical-device action not already authorised. Make the proposed change concrete, with backup/rollback, before asking. Never treat passing simulated tests as proof of hardware behaviour.

No background health-monitoring automation was created. The next steps above are a continuation plan, not completed live work.

## Prompt for the next chat

> Continue my established Halo / Smart Home project: https://github.com/mg10a/home-tv-launcher.
>
> Read the entire `docs/HALO_HANDOVER_2026-12-02.md`, then the entire `docs/HALO_HANDOVER_2026-11-28.md` and `docs/REFACTORING.md`. Check subsequent commits before editing. The December update overrides older statements about separate DEV/production dashboards.
>
> There is now one maintained dashboard. `/dev/` forwards to it; use Git branches and tests for development. Shared Eufy code was extracted and the consolidation passed 139 checks. Do not rebuild, recreate DEV, or replace working integrations. The original Eufy bridge works; the separate DEV backend is intentionally stopped and must remain preserved. VTech is an official-app shortcut only.
>
> First perform read-only live HA checks: recent backups in Yellow/HA Cloud/OneDrive, one-local retention, free space, updates/repairs, doorbell battery and recordings, Salus history, Samsung Food sync, calendars and photos. November's healthy results are historical; verify current state. Reuse available tools and secure sign-in; do not assume HA access persists.
>
> Then review the doorbell event-popup mapping, which may still reference DEV entities, and prepare the next incremental refactor of HA authentication/reconnection/request handling. Keep behaviour and design unchanged, test on a branch and preserve rollback. I have a Samsung phone and no development PC, so do available technical work yourself. Preserve all credentials, configurations, pairings, recordings and backups. Ask before new live service/device changes or destructive actions; don't repeat approvals already given. Start with a concise assessment and proceed with the authorised read-only checks and repository work.
