# Halo 4.6.8 and Web 4.2.10

Promoted with owner approval. Both main and release/halo-family advanced to [008a1f8](https://github.com/mg10a/home-tv-launcher/commit/008a1f88a6547f26691ee8dde39eb40863bcd468). After the original [Family runner](https://github.com/mg10a/home-tv-launcher/actions/runs/53057086296) stalled during Gradle, [377da4c](https://github.com/mg10a/home-tv-launcher/commit/377da4cecf2efce44ddd5c51d4d1dc53a9f8ecc0) added only app/src/test/HALO_COLOURS.md to start a fresh run. The APK delivered here comes from that retry. Release documentation follows on main. No workflow changes in the promoted tree. Read the [palette table and review tests](HALO_HANDOVER_4.6.8_PREVIEW.md), [previous web release](HALO_WEB_4.2.9.md), [previous Android release](HALO_HANDOVER_4.6.7.md), [release instructions](../AGENTS.md) and [Family signing guide](HALO_FAMILY_SIGNING.md).

## Update and rollback

Extract Halo-4.6.8-signed.zip on the S26 and open Halo-4.6.8.apk. Choose Update for the existing Family installation. Stop on a signature conflict or unexpected new install. Keep the original Halo until settings have been compared. Reopen Home and check **Halo v4.6.8 · Web v4.2.10**. The browser alone shows Halo Web v4.2.10. Older APKs report their own installed version.

Original remains the default. In Home → Appearance choose 60:30:10, select a theme and Save. Check all four tabs, native TV and reopening. Return to Original and Save to revert. No data reset or downgrade. For a code regression revert the affected changes from bdde3f7 on review, bump the affected versions and cache revisions, repeat checks and obtain approval before release.

## Automated checks

[Dashboard](https://github.com/mg10a/home-tv-launcher/actions/runs/53057097837) passed 192/192, including palette parity, persistence and existing preferences. [Published page](https://github.com/mg10a/home-tv-launcher/actions/runs/53057136660) matched the root, versioned launch URL and 39 linked assets byte for byte. Clean Chrome checked four tabs and the web footer before and after reload at 360×800, 744×360, 1280×800 and 1920×1080 with external integrations blocked.

[Calendar](https://github.com/mg10a/home-tv-launcher/actions/runs/53057097796), [remote navigation](https://github.com/mg10a/home-tv-launcher/actions/runs/53057097843), [isolated recovery](https://github.com/mg10a/home-tv-launcher/actions/runs/53057097827) and [Android release](https://github.com/mg10a/home-tv-launcher/actions/runs/53057097831) passed.

[Family signing](https://github.com/mg10a/home-tv-launcher/actions/runs/53058929503) verified uk.homecinema.launcher.stable.family, version 4.6.8, code 468. Downloaded ZIP and its sole APK passed integrity and digest checks. The APK includes netflix-tv.js and twelve brand logos. Its signing certificate matches 4.6.7.

### SHA-256

```text
60510994cd2abd6ed68e531c394bf507e01b7cb60c672ea0dd04018072efb8ed  Halo-4.6.8-signed.zip
540f6a158a0fad772831343c41a9647be49c95eb7e5ff9c5a9580d6e13c3ebf6  Halo-4.6.8.apk
dbf5df24546d400e2612755cc07925e83eaa2e73421e125fcac2468508003e9b  Family signing certificate
```

## Acceptance still open

No emulator or physical test of this release. On S26 compare Original with Golden Hour in 60:30:10, rotate, swipe through TV both ways, check foreground recovery, startup, clock, glass contrast and saved settings. Carry forward [NOW Ireland and device checks](HALO_HANDOVER_4.5.5.md) including Galaxy Tab A9+ and Chromecast 4K with LG TV from 3 January 2027. HA interruptions remain unconfirmed on hardware. No live TV or HA actions without permission. Samsung local profile automation remains paused. No Accessibility automation.
