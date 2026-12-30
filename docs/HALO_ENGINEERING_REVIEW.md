# Halo engineering review · 29 December 2026

Start with the [main handover](https://github.com/mg10a/home-tv-launcher/blob/3c9e18e0ef69c6df37c2d1dfed14df1c2ccff671/docs/HALO_HANDOVER_2026-12-29.md) and [4.4.2 UX review](HALO_UX_REVIEW.md). This branch starts at review/halo-family-ux 205bda1. It includes the earlier Family and Shows work. Family 4.4.3 (443) is a review build only. Main and release/halo-family remain separate. Check for new commits before doing further work. No live service or household action is needed to repeat these checks.

## Scope and priorities

Assumption: one household, several clients, occasional overlapping taps, reconnect bursts and frequent HA state messages. No live usage counts or hosted database plans were available. Scope included the shared dashboard, Android wrapper and native Family, sample integration paths for cameras and food sync, and their external boundaries. The automated exercises target three high-impact journeys. This is not exhaustive certification of every adapter.

| Rank | Area and decision | Evidence, effort and risk |
| --- | --- | --- |
| 1 | B · **Fix now**. Connection ownership and TV outcomes | A late close killed a newer heartbeat in a failing test. Resume could replace a connecting socket. The fix is small with broad reconnect impact. Ignore retired callbacks, leave one active transport, reset state readiness and prevent TV profiles or successes crossing sessions. |
| 2 | A · **Fix now**. Repeated reads | Room and task request counts below. Medium effort and risk because several screens share the socket. Only overlapping read work is shared. Writes remain independent with existing guards. |
| 3 | C · **Fix now**. Local data access | Per-entity array scans became first-match maps for area, device and entity IDs. Native Shows used to reload and revalidate all saved programmes and cover bounds just to label the picker. Use the already loaded snapshot. Low implementation cost. The room maps consume extra memory proportional to registry size. No new persistent store. |
| 4 | D · **Fix now**. Repeatable recovery tests | Added a bounded comparison, stale-socket tests, delayed command results, task timeout and a native snapshot check. Low risk. Runs on the review branch in Actions. |
| 5 | E · **Not applicable** for this workload | Static Pages and the installed client talk to household HA. No measured backend saturation. Samsung Food serialises work in a bounded queue of 12 with revision checks and a private browser profile. Multiple workers could duplicate updates. Camera delivery already applies frame limits and acknowledgement backpressure. No new service, replica or running infrastructure cost. |

**Later.** The app gets a full state snapshot on HA connect. Kia, coffee and sensor recovery can request full snapshots for distinct readback needs. A shared old response could mask a device change. Keep those paths independent until profiling shows a reason to change them. HA owns recorder storage, permissions and query plans. Leave the database untouched. No Redis, queue service, migration, provider calls or paid resources were added. Hardware CPU, memory, HA recorder cost, internet latency, device wake counts, account quotas and sustained throughput were not measured.

## What runs where

1. **Smart Home → room → chart.** The hosted page or Android WebView authenticates over HA WebSocket. Auth and usable state remain distinct. The latest HA snapshot and subsequent events supply readings. Registry data identifies the room. Recorder history or statistics supply chart points. Registry indexes last for the current connection and reload after reconnect. Registry edits during an open connection may still need a reconnect. Only overlapping chart reads with the same connection, period, ordered sensor IDs and units started within one second share a promise. Completion or failure ends reuse. Different sensor assignments trigger a new read. Unavailable history is distinct from an empty response. A room opened offline waits for state readiness.
2. **Organiser → tasks → edit or complete.** The HA task list is authoritative. Both list views share a read. Background updates respect a 15-second interval after success or failure. Refresh and post-write readback can run sooner. Failed reads leave the previous list flagged and block edits until refreshed. New connections drop the old list and reject retired results. Ordinary reconnect retains an open draft. A new login clears the old editor to protect account separation. No pending task command is replayed. A lost response means check the list before trying again.
3. **Launcher → Shows or Netflix TV.** Family uses local preferences and the current validated library snapshot. Resume still checks for external library edits. The provider owns actual playback and local profile choice. The remote TV menu is scoped to the current connection. On replacement it loses its selection. A late reply cannot confirm playback or a switch on a different session. The private HA script, command order, provider links and signed update identity did not change. No automatic replay or new permissions.

## Reproducible evidence

[Baseline](https://github.com/mg10a/home-tv-launcher/actions/runs/52621637737) and [paired comparison](https://github.com/mg10a/home-tv-launcher/actions/runs/52622262454) used Chrome 159.0.8154.58, Playwright Python 1.51.0 and in-page fixtures. The comparison checks out 205bda1 as original. Each column represents one run per case, with a fresh page per cold batch and one warm reopen after each batch. These counts describe the fixture only.

| Case | UX baseline | Engineering branch |
| --- | ---: | ---: |
| 1 cold room open | 3 registry + 4 history | 3 + 2 |
| 3 overlapping opens | 9 + 12 | 3 + 2 |
| 8 overlapping opens | 24 + 32 | 3 + 2 |
| Warm reopen, each of 3 trials | 0 + 2 | 0 + 2 |
| Task list initial failure and 12 updates | 13 reads | 1 read |
| Current heartbeat after 1 delayed close | 0 | 1 |

The single cold open saved two reads. The largest burst saved 51 of 56 requests (91%). Manual task refresh remained available after the failed-read burst. The failed editor retained its draft while the fixture refreshed the list. No provider completion time is implied.

The room workload uses 200 synthetic sensors, two plotted series, a 25 ms simulated response delay and 120 ms settling time after chart readiness. The burst is eight opens on one client, not eight households. Task updates are about 5 ms apart. The timeout fixture compresses the 20 s task deadline to 10 ms and checks that one write stays one after a late response. Stops include 70 room requests per phase, 20 task reads per fixture socket, one task write, 3 s browser waits, a 60 s comparison timeout and 6 min workflow timeout. No HA URLs, credentials, device APIs or production load. Counts are more reliable here than a p95 calculated from this small sample.

## Verification and rollback

- [Dashboard regression](https://github.com/mg10a/home-tv-launcher/actions/runs/52622759978) uses Node 22, happy-dom 21.0.4 and Playwright 1.62.1. Run `node --test tests/*.test.cjs tests/*.test.mjs` with dependencies installed. Local Node 24.24.0 ran the available CJS subset with `node --test tests/*.test.cjs`. Two new lifecycle cases failed before the fix. The final local subset passed 52 tests, compared with 49 passing before the new regression cases. The complete Actions suite passed 169 of 169 at f1796e1, up from 166 passing at baseline. Counts overlap with the local subset. An intermediate offline change removed the light sliders and failed the viewport test. The follow-up retained disabled controls with unavailable output while waiting for fresh readings. The original viewport assertions remain intact.
- [Browser workflow](https://github.com/mg10a/home-tv-launcher/actions/runs/52622759996) runs `timeout 60s python tests/halo-recovery.py`, `python tests/halo-ux.py` and `python tests/netflix-tv.py`. Use the workflow checkout layout, including the original directory. A local Chromium launcher was present but its binary was unavailable. The 4.4.2 UX tests remain part of the comparison. The workflow checks out both versions. Run the scripts from the candidate root with the pinned UX source at original/. The fixtures block browser network requests.
- [Android workflow](https://github.com/mg10a/home-tv-launcher/actions/runs/52621796669) passed on 7e023ab with the same native and packaged asset sources. It ran `gradle -Pandroid.useAndroidX=true -PfamilyPreview=true :app:testReleaseUnitTest :app:assembleRelease --no-daemon` plus package and debug variant checks. The new Robolectric case compares the viewer label on five shelves with a separate stored snapshot. No native timing claim. Signing was skipped. The APK normally opens the hosted page. Branch-only dashboard code requires an isolated preview.
- Changes are in ha-connection.js, ha-auth.js, room-controls.js, family-tasks.js, app/build.gradle, FamilyActivity.java and app/src/main/assets/netflix-tv.js. Tests live in tests/ha-connection.test.cjs, tests/halo-recovery.py, tests/netflix-tv.py and FamilyJourneyTest.java. See .github/workflows/halo-engineering.yml.
- Roll back by continuing from the untouched 205bda1 UX branch. For selective rollback, revert the affected engineering commits in reverse order on a review branch, including paired tests, then repeat CI. No settings reset, reinstall, HA restore, credential replacement or signing change is needed.
- Before any future promotion, verify physical Back and resume on Samsung and Chromecast, screen readiness after a real disconnect, large artwork libraries and the complete signed standby-to-programme journey separately. Keep the existing private release path. If repeated same-room opens with unchanged sensors exceed five requests in this fixture, investigate lost sharing first. If measured large-library frame times exceed 32 ms at the 95th percentile across at least 100 shelf changes on the target tablet, profile artwork decoding before adding a bounded image cache.

## Repeating the checks

Use the repository workflows for the full checkouts. The following commands summarise the runs, with Node dependencies installed by CI and Java 17 plus Gradle 8.10.2 for Android.

```sh
node --test tests/*.test.cjs
node --test tests/*.test.cjs tests/*.test.mjs
timeout 60s python tests/halo-recovery.py
python tests/halo-ux.py
python tests/netflix-tv.py
gradle -Pandroid.useAndroidX=true -PfamilyPreview=true :app:testReleaseUnitTest :app:assembleRelease --no-daemon
gradle -Pandroid.useAndroidX=true :app:testDebugUnitTest :app:assembleDebug --no-daemon
gradle -Pandroid.useAndroidX=true -PshowsPreview=true :app:assembleDebug --no-daemon
gradle -Pandroid.useAndroidX=true -PhaloPreview=true :app:assembleDebug --no-daemon
```
