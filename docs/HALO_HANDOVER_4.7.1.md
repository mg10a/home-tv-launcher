# Halo 4.7.1 (471) and Web 4.2.12 · 2 January 2027

Owner approved [source 3b95022](https://github.com/mg10a/home-tv-launcher/commit/3b95022f5ae3d5428ae01cf507e37b6da8916d6e). Both main and release/halo-family advanced to that commit. Documentation follows on main. No signing, production workflow or web asset changes. Read the [landscape review and emulator evidence](HALO_HANDOVER_4.7.1_PREVIEW.md), [startup and HA history](HALO_HANDOVER_4.7.0.md), [device checklist](HALO_HANDOVER_4.5.5.md), [release instructions](../AGENTS.md) and [signing guide](HALO_FAMILY_SIGNING.md).

## Update and acceptance

Extract Halo-4.7.1-signed.zip and open Halo-4.7.1.apk. Choose Update. Stop on a signature conflict or unexpected fresh installation. Keep the original installation until settings have been compared. Confirm **Halo v4.7.1 · Web v4.2.12** after reopening Home. Browser alone shows Halo Web v4.2.12.

Physical acceptance of 471 remains pending. On S26 compare landscape Home ↔ TV and TV ↔ Smart Home against Smart Home ↔ Family Organiser. Check tab and weather alignment, time through a minute change, Back, fast reversals and rotation. The offline Android 15 emulator reduced maximum measured tab edge mismatch from 6 pixels to 1. The native TV activity still has a separate return path. Distinguish a pause before the slide from uneven motion or movement of the header. No physical latency improvement established.

The owner reported more reliable startup, HA and doorbell on a UK VPN route compared with Ireland. Causation remains open. No transport or camera change here. Retain the previous startup and HA diagnostics. Track Eufy first frame, list, thumbnails and playback separately. Tablet and Chromecast/LG checks remain pending from 3 January. Carry forward NOW Ireland Sky Sports Main Event and TNT Sports 1 research. Preserve Netflix TV and existing shortcuts.

Work on review branches. No live HA changes, TV operation or camera access without explicit permission. Keep household data private. Samsung local automation remains paused. No Accessibility automation. Require new approval for any further promotion. For a regression revert on review with a higher signed Family code. Preserve the signer and user data.

## Release checks

[Hosted check](https://github.com/mg10a/home-tv-launcher/actions/runs/53223933021) matched both HTML routes and all 39 linked assets and verified navigation and footer at four viewport sizes before and after reload. [Isolated recovery](https://github.com/mg10a/home-tv-launcher/actions/runs/53223861716) passed.

[Main Android](https://github.com/mg10a/home-tv-launcher/actions/runs/53223861692) and [Family release and signing](https://github.com/mg10a/home-tv-launcher/actions/runs/53223858993) passed. Downloaded artifact 18433744744 contains one APK, uk.homecinema.launcher.stable.family, code 471, version 4.7.1. ZIP and APK integrity, both digests and the single original signing certificate verified. All 39 packaged scripts and styles match the source. Netflix TV and 12 PNG assets present.

### SHA-256

```text
d541320affc5ede2586ec25d4cc5b655b365f131118c9cdfec1914e3b555e0e8  Halo-4.7.1-signed.zip
9f73ab062b7be4c59b80036c077c693a9dc2586f2c30a2b73ca2558d9ff5f711  Halo-4.7.1.apk
dbf5df24546d400e2612755cc07925e83eaa2e73421e125fcac2468508003e9b  Family certificate
```
