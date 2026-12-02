# Incremental Halo refactoring — 2 December 2026

## Current state — one dashboard

The second consolidation makes `index.html` the only maintained dashboard.
`dev/index.html` is now a small same-origin forwarder, preserving query/hash
and leaving storage untouched. The original DEV Android package can follow
this path without a forced reinstall; its own native capabilities and private
WebView storage remain separate from the production APK. Neither Android app
was uninstalled or rebuilt by this change.

Git branches and reviewed pull requests are the development workflow. Old DEV
fixture pages remain available for focused testing; they are not a second app.
The stopped DEV Eufy backend and its configuration/data are untouched.

## Original direction

Maintain production as the authoritative app, using Git branches, reviewed diffs,
regression checks and temporary previews for changes. A permanently divergent
DEV dashboard is not necessary. For this first step the existing `/dev/` URL is
preserved: it still has some different presentation and startup behaviour, which
must not be silently overwritten during extraction. Consolidating that entry
point is a separate follow-up. The DEV Eufy backend is a different concern and
remains stopped/preserved; this website change does not remove its data or app.

## First extraction

- `eufy-camera.js`: shared camera selection, availability and battery reading.
- `eufy-live.js`: shared snapshot subscription, authenticated command dispatch,
  live state, frame ACK, WebRTC signaling/fallback, cleanup and visibility handling.
- Each HTML page retains its current start/retry adapter and presentation.

Only code identical in both pages was moved. Production's awaiting-camera-state
behaviour and its error presentation stay with production. Script tags are normal
synchronous classic scripts at the original initialization point. Do not make
them async/defer independently: globals and the subsequent page adapters currently
share one ordered scope. This is an incremental extraction, not yet a fully
encapsulated transport API.

The shared files reuse existing HA globals and page adapters. There is no new
connection, credential storage, dependency, public camera endpoint or HA restart.
ACK follows successful image loading; lease release, bounded retries, JPEG
preference and recording APIs remain unchanged.

## Checks

From repository root:

```sh
node scripts/check-eufy.mjs
node scripts/check-eufy.mjs --browser
```

The browser option requires Playwright and its Chromium browser. CI installs
Playwright 1.62.1 and runs both options together on changes to either entry point,
shared Eufy files or regression fixtures.

Camera and battery tests now execute the shared file directly. Older live and
recording fixtures use `tests/helpers/dashboard-source.cjs` to resolve only the
extracted Eufy scripts into their existing source harness. This compatibility
reader is temporary, not a claim that all source-slice tests have been removed.
Real-browser tests separately load the actual HTML/script tags, check both paths,
select the available original camera, display a synthetic JPEG, observe its ACK
and verify unsubscribe/timer cleanup on close. They do not use real credentials,
network services or camera footage. Existing TV navigation browser tests also run.

## Next steps and rollback

Move remaining source-slice fixtures toward explicit interfaces as individual
features are extracted. Consolidate the DEV dashboard after reviewing its actual
differences and preserving users' existing URLs. Then consider HA connection and
Salus modules. Avoid unrelated feature changes in refactoring commits.

Revert this refactor commit to restore the previous inline implementation. No
Home Assistant backup restore, bridge restart or device re-pairing is required.

## Verified result

PR #14 merged as `4346b6d6a89e6befe598d9c96897095e79045e0b`. All 152
JavaScript/dashboard checks passed in GitHub Actions, including real Chromium
loading of both pages, synthetic JPEG ACK/cleanup and TV navigation. The wider
suite exposed an outdated layout assertion that treated the Kia card as the
whole security column; it now checks the column boundary, preserving the existing
Kia/VTech row layout. No CSS or live HA settings were changed.

## Consolidation review and validation

The main dashboard already contains the newer sign-in flow, state-ready camera
startup, TV focus handling, photo wake handling, Samsung Food modules, device
controls and view persistence. DEV had older or missing versions of these.
Production's recording order, compact heating text and camera labels are retained.
No unique DEV feature needed promoting into production. The old native recording
bridge compatibility is already supported by production and remains in place.

Removed the duplicate DEV dashboard test file and two overlapping DEV-only CI
workflows. Retained the detailed recording API/fallback/error fixtures as
`tests/eufy-recordings.test.mjs`, now exercising the main app. Salus unit tests
run once against the canonical source; browser checks still exercise both old
DEV URL forms, storage retention, camera selection, JPEG ACK and close cleanup.
A separate forwarder test covers query/hash preservation (including synthetic
OAuth callback fields), same-origin routing and the absence of storage changes.

Existing Git history retains the full DEV dashboard. Roll back this consolidation
commit to restore its former page; do not restore Home Assistant or camera data.
The shared-module extraction remains a separate earlier rollback point.
