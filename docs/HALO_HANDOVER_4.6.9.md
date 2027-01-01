# Halo 4.6.9 and Web 4.2.11 · 1 January 2027

Promoted with owner approval. Both main and release/halo-family advanced to [b033e1d](https://github.com/mg10a/home-tv-launcher/commit/b033e1d472770b46307e088c642a20e254208a8a). Documentation follows on main. No changes to permissions, signing or production workflows. Read the [engineering notes](HALO_HANDOVER_4.6.9_PREVIEW.md), [previous release](HALO_HANDOVER_4.6.8.md), [release instructions](../AGENTS.md) and [Family signing guide](HALO_FAMILY_SIGNING.md).

## S26 update

Extract Halo-4.6.9-signed.zip, open Halo-4.6.9.apk and choose **Update** for the existing Family installation. Stop on a signature conflict or unexpected new installation. Keep the original Halo until settings have been compared. Reopen Home and confirm **Halo v4.6.9 · Web v4.2.11**. The browser alone shows Halo Web v4.2.11.

The camera overlay now inherits the active palette. Recheck Forest Walk in 60:30:10 on both Live and Recordings and check native TV when artwork is missing. Verify Original still restores the original colours. The doorbell can try WebRTC once after a JPEG first-frame timeout when supported. Recording history has a read fallback and playback prefers a signed link from the configured HA origin. Actual camera delivery remains unconfirmed. Keep testing of list retrieval separate from playing a selected clip.

## Automated release evidence

[Dashboard](https://github.com/mg10a/home-tv-launcher/actions/runs/53061474167) passed 195 tests including isolated synthetic JPEG and VP8 video decoding. [Calendar](https://github.com/mg10a/home-tv-launcher/actions/runs/53061474074), [remote navigation](https://github.com/mg10a/home-tv-launcher/actions/runs/53061474027), [isolated recovery](https://github.com/mg10a/home-tv-launcher/actions/runs/53061474036) and [Android release assembly](https://github.com/mg10a/home-tv-launcher/actions/runs/53061474092) passed.

[Hosted verification](https://github.com/mg10a/home-tv-launcher/actions/runs/53061502147) matched the root, versioned launch URL and all 39 linked assets byte for byte. Clean Chrome checked all four web tabs, the footer and Forest Walk camera colours before and after reload at 360×800, 744×360, 1280×800 and 1920×1080 with deferred media loading and no household connection.

[Family signing](https://github.com/mg10a/home-tv-launcher/actions/runs/53061463660) verified uk.homecinema.launcher.stable.family, code 469, name 4.6.9 and one original signer. The ZIP and its sole APK passed integrity and digest checks. The APK contains netflix-tv.js and twelve brand logos. Its certificate matches 4.6.8.

### SHA-256

```text
8e276ca4771bb6dc5f25b8def6103408139275ccd6180d93b21747558884223e  Halo-4.6.9-signed.zip
66ed2a03bcca6721ea8beff476dc7264b2edb8987cd1c908e3074214f98bb1a2  Halo-4.6.9.apk
dbf5df24546d400e2612755cc07925e83eaa2e73421e125fcac2468508003e9b  Family signing certificate
```

## Acceptance and recovery

No emulator or physical result for this release. S26 acceptance is pending. Check rotation, rapid swipes, startup, clock, reconnect, saved settings and media. For a failed stream capture only transport, frame count and elapsed time. For recordings note the failure stage without sharing private media or links. Carry forward [NOW Ireland and device checks](HALO_HANDOVER_4.5.5.md) including Tab A9+ and Chromecast 4K with LG TV from 3 January 2027. No live TV or HA actions without permission. Samsung local profile automation remains paused. No Accessibility automation.

For a regression revert the affected changes on a review branch, increment affected versions and cache revisions, retest and obtain approval before another release. Preserve Family identity and distribute signed updates as ZIP only. Avoid clearing data or downgrading.
