# Halo 4.7.0 (470) and Web 4.2.12 · 1 January 2027

Promoted with owner approval. Main and release/halo-family were fast-forwarded to [6fd57e5](https://github.com/mg10a/home-tv-launcher/commit/6fd57e5fa109e20df55f562499059a1841a3575b). Documentation follows on main. Read the [startup and connection review](HALO_HANDOVER_4.7.0_PREVIEW.md), [previous release](HALO_HANDOVER_4.6.9.md), [release instructions](../AGENTS.md) and [Family signing guide](HALO_FAMILY_SIGNING.md). No workflow changes promoted.

## Start here in the next chat

**Production is signed Halo 4.7.0 (470) and Web 4.2.12.** The signed update ZIP was supplied. Installation and physical acceptance of this version on the S26 are unconfirmed. The earlier S26 report of slow startup, repeated Retry attempts and HA interruptions predates this release. Do not infer the cause of an interruption from the startup panel.

1. Recheck GitHub before editing. At handover, release/halo-family and review/halo-470-startup-recovery both pointed to 6fd57e5. Main differed from the signing branch only in documentation. Compare current heads, confirm the hosted revision and assets, and check the separate [main Android run](https://github.com/mg10a/home-tv-launcher/actions/runs/53213338320). The [Family run](https://github.com/mg10a/home-tv-launcher/actions/runs/53213311113) produced the verified ZIP. Keep emulator and host-check workflows off production branches.
2. Start with any new S26 observations. Verify the installed footer before attributing results to this release. Keep automated, emulator and physical observations separate. Work on a fresh review branch for any fixes. The owner has no development PC. Handle source, builds and automated checks remotely.
3. Follow [the engineering evidence and emulator timings](HALO_HANDOVER_4.7.0_PREVIEW.md), [camera and theme review](HALO_HANDOVER_4.6.9_PREVIEW.md), [palette table](HALO_HANDOVER_4.6.8_PREVIEW.md), [transition and banner history](HALO_HANDOVER_4.6.7.md) and [longer device checklist](HALO_HANDOVER_4.5.5.md). Older version labels and promotion instructions are historical.

### Priorities for physical checks

- **Startup and HA first.** Run the S26 checks below. Distinguish waiting for the hosted HTML, preparing controls, waiting for the first frame and HA login or state loading after the dashboard appears. No S26 speedup has been measured. If the connection drops, capture only the stage, elapsed time, interruption category and last message age. Never ask for tokens or unredacted logs.
- **Landscape navigation.** Compare Home ↔ TV and TV ↔ Smart Home in both directions with Smart Home ↔ Family Organiser. TV is a separate Android activity. Check rapid swipes, Back, rotation, black frames and the stationary time, date and weather banner through a minute change. Preserve portrait behaviour, glass styling, Original and optional 60:30:10 across all six themes.
- **Eufy.** The earlier report included zero live frames and recording trouble. Verify Forest Walk colours in both camera tabs. Separate first-frame delivery, recording list, thumbnail and selected clip playback. Synthetic JPEG and WebM tests do not establish real camera or HomeBase playback. Keep saved recordings and credentials intact.
- **From 3 January 2027.** Tab A9+ and Chromecast 4K with LG TV acceptance remain pending. On tablet check rotation, larger text, keyboard, drafts and sleep recovery. On TV check screen edges, D-pad focus, Back and shelf restoration separately from any live control.
- **NOW Ireland.** Sky Sports Main Event and TNT Sports 1 remain open investigations. No reliable direct link has been confirmed. Look for supported links or favourites first. Keep existing Netflix TV behaviour separate. No blind key sequences or live experiments.

Preserve settings, streaming shortcuts, integrations, Family identity and the original installation. Never upload household information or personal screenshots to GitHub. Use isolated synthetic fixtures. Do not access live cameras, change HA or operate live TV without explicit approval. Samsung local profile automation remains paused. No Accessibility automation. Obtain fresh approval before another promotion and supply signed updates only as verified ZIPs.

## S26 update

Extract Halo-4.7.0-signed.zip, open Halo-4.7.0.apk and choose **Update**. Stop on an unexpected new installation or signature conflict. Keep the original Halo until settings have been compared. Reopen Home and confirm **Halo v4.7.0 · Web v4.2.12**. Browser alone shows Halo Web v4.2.12.

The hosted HTML still requires connectivity. The Family app supplies the matching versioned scripts and styles locally. Always bump the URL revision of any changed script or stylesheet, even for web-only deployments. The opening panel distinguishes page, controls and first-frame waits. One transient failure or blank initial response can trigger one extra dashboard GET. Slow launches continue without a tap. HA can recover from a temporary saved-login failure and coalesces display work during bursts. No device commands are replayed.

## Release evidence

- [206 dashboard tests](https://github.com/mg10a/home-tv-launcher/actions/runs/53213338286), [isolated recovery](https://github.com/mg10a/home-tv-launcher/actions/runs/53213338392), [calendar](https://github.com/mg10a/home-tv-launcher/actions/runs/53213338424), [remote navigation](https://github.com/mg10a/home-tv-launcher/actions/runs/53213338234) and [Family release tests and assembly](https://github.com/mg10a/home-tv-launcher/actions/runs/53213311113) passed. The separate [main build](https://github.com/mg10a/home-tv-launcher/actions/runs/53213338320) still showed “Test and assemble Halo release” in progress at the handover check. Recheck before relying on its result. HA cases include 50 simulated foreground cycles with ten silent wakes.
- [Hosted check](https://github.com/mg10a/home-tv-launcher/actions/runs/53213356725) matched the root, launch page and 39 linked assets to the approved source. Clean Chrome checked navigation, Forest Walk camera colours with deferred loading, and the footer before and after reload at 360×800, 744×360, 1280×800 and 1920×1080.
- [Family signing](https://github.com/mg10a/home-tv-launcher/actions/runs/53213311113) verified uk.homecinema.launcher.stable.family, code 470, name 4.7.0 and one original signer. The downloaded ZIP and sole APK passed integrity and digest checks. The certificate matches 4.6.9. All 39 bundled scripts and styles matched their repository blobs. The APK includes netflix-tv.js and twelve brand logos.

### SHA-256

```text
a8e43ae6edeb57e0664d56904bd3e66bf12fe66598469b2bc2fea47b33f6efdd  Halo-4.7.0-signed.zip
7129ce5714a0c4e8868dc32719b6150424af44e88f3ed234406acdd7c9279a91  Halo-4.7.0.apk
dbf5df24546d400e2612755cc07925e83eaa2e73421e125fcac2468508003e9b  Family signing certificate
```

## Acceptance and rollback

[Android 15 offline emulator](https://github.com/mg10a/home-tv-launcher/actions/runs/53199105294) tested the review debug build under six simulated launch conditions. No physical result for this release. Follow the review checklist on S26 for five cold launches, five TV returns and five sleep/wake cycles. If Retry appears on a normal launch, record the stage. For HA still disconnected after 30 seconds with network available, record the interruption category and message age only. Keep private details out of GitHub. Carry forward Eufy checks, [NOW Ireland and device acceptance](HALO_HANDOVER_4.5.5.md), Galaxy Tab A9+ and Chromecast 4K with LG TV from 3 January 2027.

Keep Samsung local automation paused. No Accessibility automation or live HA/TV actions without the relevant approval. For a regression revert affected changes on review and advance web and asset revisions. An Android fix needs a higher Family version code and the existing signer. Seek approval before another promotion. No reset or downgrade.
