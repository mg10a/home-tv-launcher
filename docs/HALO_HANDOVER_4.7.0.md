# Halo 4.7.0 (470) and Web 4.2.12 · 1 January 2027

Promoted with owner approval. Main and release/halo-family were fast-forwarded to [6fd57e5](https://github.com/mg10a/home-tv-launcher/commit/6fd57e5fa109e20df55f562499059a1841a3575b). Documentation follows on main. Read the [startup and connection review](HALO_HANDOVER_4.7.0_PREVIEW.md), [previous release](HALO_HANDOVER_4.6.9.md), [release instructions](../AGENTS.md) and [Family signing guide](HALO_FAMILY_SIGNING.md). No workflow changes promoted.

## S26 update

Extract Halo-4.7.0-signed.zip, open Halo-4.7.0.apk and choose **Update**. Stop on an unexpected new installation or signature conflict. Keep the original Halo until settings have been compared. Reopen Home and confirm **Halo v4.7.0 · Web v4.2.12**. Browser alone shows Halo Web v4.2.12.

The hosted HTML still requires connectivity. The Family app supplies the matching versioned scripts and styles locally. Always bump the URL revision of any changed script or stylesheet, even for web-only deployments. The opening panel distinguishes page, controls and first-frame waits. One transient failure or blank initial response can trigger one extra dashboard GET. Slow launches continue without a tap. HA can recover from a temporary saved-login failure and coalesces display work during bursts. No device commands are replayed.

## Release evidence

- [206 dashboard tests](https://github.com/mg10a/home-tv-launcher/actions/runs/53213338286), [isolated recovery](https://github.com/mg10a/home-tv-launcher/actions/runs/53213338392), [calendar](https://github.com/mg10a/home-tv-launcher/actions/runs/53213338424), [remote navigation](https://github.com/mg10a/home-tv-launcher/actions/runs/53213338234) and [Family release tests and assembly](https://github.com/mg10a/home-tv-launcher/actions/runs/53213311113) passed. The separate [main build](https://github.com/mg10a/home-tv-launcher/actions/runs/53213338320) was still running when this was recorded. HA cases include 50 simulated foreground cycles with ten silent wakes.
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
