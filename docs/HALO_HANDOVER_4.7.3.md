# Halo 4.7.3 (473) · Web 4.2.14 · 2 January 2027

Owner-approved Halo Voice release. [Signed source](https://github.com/mg10a/home-tv-launcher/commit/b92b8a3a5ffe9a17da5003356978eee31d038984) on release/halo-family and main. Documentation follows on main. Read [voice design and review history](HALO_HANDOVER_4.7.3_PREVIEW.md), [previous release](HALO_HANDOVER_4.7.2.md), [release instructions](../AGENTS.md), [Family signing](HALO_FAMILY_SIGNING.md) and [device checklist](HALO_HANDOVER_4.5.5.md).

## Install and check

Extract Halo-4.7.3-signed.zip and open Halo-4.7.3.apk. Choose Update over the existing signed Family app. Stop on a fresh install or signature conflict. Keep the separate original installation until settings have been compared. Reopen and check **Halo v4.7.3 · Web v4.2.14**. A browser alone shows Halo Web v4.2.14.

Tap the mic, allow permission if prompted and tap again. Check the transcript before Send. Typed input is available when on-device recognition is unavailable. No wake word or background recording. Use the private Today and Tomorrow controls to view calendar events without passing event text to the agent. Free text may go to a cloud provider.

## Production evidence

- [Pages](https://github.com/mg10a/home-tv-launcher/actions/runs/53301118747) and [hosted file verification](https://github.com/mg10a/home-tv-launcher/actions/runs/53301167215) passed. The public index and all 43 versioned assets matched. Verified those files against the bundled release resources.
- [Dashboard](https://github.com/mg10a/home-tv-launcher/actions/runs/53301120114), [calendar](https://github.com/mg10a/home-tv-launcher/actions/runs/53301120160), [remote](https://github.com/mg10a/home-tv-launcher/actions/runs/53301120059) and [recovery](https://github.com/mg10a/home-tv-launcher/actions/runs/53302712774) passed.
- Both initial Android builds stalled at testReleaseUnitTest. [Isolated retry](https://github.com/mg10a/home-tv-launcher/actions/runs/53302546098) set only Robolectric's JVM test repository to repo.maven.apache.org. No tests skipped or application or signing changes. [Main](https://github.com/mg10a/home-tv-launcher/actions/runs/53302712723) and [Family signing](https://github.com/mg10a/home-tv-launcher/actions/runs/53302714633) passed on that revision. The superseded jobs were stopped. One APK, version 473, package uk.homecinema.launcher.stable.family, single signer matched 4.7.2 and the original signing check.
- ZIP SHA-256 `2d46dde2c678eb51b304dd85e82580e446c45ac03d6731565da06d13469647c6`
- APK SHA-256 `0c2ec522ad883292f2e7d0a6a597b58760add1f1dc579c2f34082cf70ab2f28c`

## Physical checks pending

Repeat the [review checklist](HALO_HANDOVER_4.7.3_PREVIEW.md) on S26, Tab A9+ and Chromecast/LG. The emulator verified offline fallback and rendered touch behaviour. Android sometimes failed to list TV controls after Manage → Done despite identical rendered regions and successful Settings taps. Check focus and physical remote return. No claim of physical voice, speed or heating verification. Retain all earlier startup, HA, Eufy, TV, NOW Ireland and shared-speaker safeguards. No live TV, camera or household changes without explicit approval. Use review branches and obtain approval for further releases.
