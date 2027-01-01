# Halo 4.7.0 (470) and Web 4.2.12 · startup and HA review · 1 January 2027

> **Historical review.** This candidate was promoted. Use the [4.7.0 production handover](HALO_HANDOVER_4.7.0.md) for current status. The following notes describe the pre-release test conditions.

Review only on review/halo-470-startup-recovery. [Production 4.6.9 / 4.2.11](HALO_HANDOVER_4.6.9.md) stays installed. See [release instructions](../AGENTS.md) and [Family signing](HALO_FAMILY_SIGNING.md). The last release changed the camera, palettes and native placeholder. The startup and HA transport files were unchanged from 4.6.8. The S26 slow-opening report is consistent with the native six-second timer. It does not identify a failed request or establish that HA caused it.

## Changes and boundaries

- MainActivity waits for web readiness and visual presentation. The APK includes the public versioned CSS and JS referenced in index.html. A build-time Sync task copies only those files. Only exact GET subresource URLs from the existing launcher origin are eligible. No HTML, credentials, API calls or recordings are added to the bundle. Each new script or style revision falls through to HTTPS until bundled. **Always increment the reference when a script or stylesheet changes**, even for a web-only release. The hosted document still needs connectivity. No service worker, permission or signing changes.
- A slow launch keeps loading with a stage-specific Retry option. The opening panel identifies page, controls and first-frame waits. Retry for a slow response becomes available at nine seconds with six seconds idle or at sixteen seconds regardless of progress. One transient main-page failure or empty response gets one extra dashboard GET after 1.2 seconds when focused. Persistent failures expose Retry. Never replay OAuth callbacks or device commands. No automatic reload of a working or partially initialized dashboard.
- Restore saved HA login on DOMContentLoaded. One refresh request per saved session. A 15-second deadline, backoff from 2 to 60 seconds and foreground/network recovery handle temporary errors. Respect Retry-After. Stop on credential rejection or session replacement. An active subscription event can satisfy the short wake check. The regular heartbeat remains active. A failed send retires its socket. Concurrent wake events share a pending snapshot.
- Apply state and notify observers synchronously. Coalesce only the room, lighting, camera tile, pet and thermostat rendering functions, with socket checks and a foreground flush. The wider home-states-updated listeners remain synchronous for command confirmation. This is a client application using a static host and external HA. No new server, database, cache service or migration.

## Repeatable evidence

Run `node --test tests/ha-connection.test.cjs` with Node 24.24.0. All 23 prior cases passed on production. Four added cases failed there and passed on review. In the same fake-socket harness one 40-event sensor burst triggered 40 calls each to room climate, pets, heating and camera tile rendering before and one each after. All 40 observer calls and the final state were retained. Ten concurrent restore calls went from ten requests to one. An offline first login gained a second attempt on online. A delayed wake pong with a subscription event went from one interruption to zero. These count calls, not elapsed device time. 33 transport tests passed including timeout, 429/503, rejected login, changed session and stale socket cases.

[Dashboard checks](https://github.com/mg10a/home-tv-launcher/actions/runs/53199211069) passed 206/206 including the real Chromium page with a held image and failed synthetic refresh, then ten online events, one socket, one subscription and one snapshot. [Isolated recovery](https://github.com/mg10a/home-tv-launcher/actions/runs/53199246903) and [remote checks](https://github.com/mg10a/home-tv-launcher/actions/runs/53198369772) passed. [Android release tests and assembly](https://github.com/mg10a/home-tv-launcher/actions/runs/53199247104) passed. The unsigned review APK contained exactly 39 expected bundled dashboard files (485,966 uncompressed bytes). No signed update produced.

The 50-cycle fake transport test includes ten silent wakes. Each wake burst sent one probe, and each simulated loss created one replacement subscription. One heartbeat remained after every cycle. The [single production check](https://github.com/mg10a/home-tv-launcher/actions/runs/53199306162) on a separate clean Chromium runner for 4.6.9 returned HTTP 200, matched all 39 linked assets and index.html, and passed the readiness and footer checks. This single sample does not rule out intermittent hosting or S26 connectivity issues.

## Android 15 emulator

[Initial isolated run](https://github.com/mg10a/home-tv-launcher/actions/runs/53198626076) with packaged assets and the original six-second threshold showed Retry on both clean loads (11,366 and 8,039 ms). Both succeeded without tapping. This led to the progress-aware timing change. The previous Android test required Retry at seven seconds. It now verifies the stage text at seven seconds, clear manual recovery after a stall and preservation of settings.

[Final isolated Android run](https://github.com/mg10a/home-tv-launcher/actions/runs/53199105294) used a debug APK on a disposable Android 15 emulator, no network on the emulator, fixture HTML with service worker registration removed, and the normal bundled resource path. A test-only log recorded elapsed time from Activity initialization to visual readiness after each force-stop. No interactions with household devices. Each successful launch used all 39 local files. Runner conditions vary, so do not treat these as a measured speedup or S26 latency.

|Scenario|Main document requests|Time to visual readiness|Manual Retry appeared|
|---|---:|---:|---|
|Clean start|1|4,538 ms|No|
|First document empty|2|9,768 ms|No|
|7.2 s simulated delay|1|13,160 ms|No|
|Both documents empty|2|No page shown|Yes|
|16.5 s simulated delay|1|21,322 ms|Yes, loaded without tap|
|Clean relaunch|1|6,106 ms|No|

## Physical acceptance and rollback

No new physical results. On S26 after explicit promotion and a signed ZIP update, compare Home footer, settings and the native launch panel through 5 force-stop launches, 5 returns from TV and 5 sleep/wake cycles. If Retry appears, record the stage and whether it eventually loads without a tap. If HA drops, tap the badge and record the interruption category and message age only. No private payloads, credentials or screenshots. Trigger further tracing if even one foreground wake is still disconnected after 30 seconds with network available, or if a normal cold launch offers Retry. Compare the hosted page wait, local asset preparation and first visual frame separately.

Recheck Eufy and 60:30:10 from the last release. Keep the original application until settings have been compared. Carry the [NOW Ireland investigation and device checklist](HALO_HANDOVER_4.5.5.md) forward for Galaxy Tab A9+ and Chromecast 4K with LG TV from 3 January 2027. Samsung profile automation remains paused. No Accessibility automation or live HA/TV actions.

Before promotion, recheck both heads, regression jobs and package identity. The isolated diagnostic branches contain test-only workflows and must not be promoted. No signing or deployment in this review. To roll back now leave review unmerged. After promotion, revert affected changes on review and advance web and asset revisions (including when restoring earlier code), then obtain approval. An APK regression needs a higher Family version code with the same signer. Never clear settings or downgrade.
