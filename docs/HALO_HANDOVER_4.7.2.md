# Halo 4.7.2 (472) and Web 4.2.13 · 2 January 2027

Owner approved [a1ddb32](https://github.com/mg10a/home-tv-launcher/commit/a1ddb32b7861b7352de3c922361fa17f9419878e). Main and release/halo-family advanced to the same source. Documentation follows on main. [Shared TV engineering review and test history](HALO_HANDOVER_4.7.2_PREVIEW.md), [previous production](HALO_HANDOVER_4.7.1.md), [release instructions](../AGENTS.md), [signing](HALO_FAMILY_SIGNING.md), [device checklist](HALO_HANDOVER_4.5.5.md).

## Update

Extract Halo-4.7.2-signed.zip and open Halo-4.7.2.apk. Choose Update over the existing signed Family app. Stop on an unexpected fresh installation or signature conflict. Keep the original Halo installation until settings have been compared. After reopening check **Halo v4.7.2 · Web v4.2.13**. Browser alone shows Halo Web v4.2.13.

## Production evidence

[Pages deployment](https://github.com/mg10a/home-tv-launcher/actions/runs/53228976059) passed. The [static check](https://github.com/mg10a/home-tv-launcher/actions/runs/53229040742) matched the public index and all 41 versioned JS and CSS files byte for byte. [Dashboard checks](https://github.com/mg10a/home-tv-launcher/actions/runs/53228977590) passed 207/207. [Main release build](https://github.com/mg10a/home-tv-launcher/actions/runs/53228977631) and [Family build and signing](https://github.com/mg10a/home-tv-launcher/actions/runs/53229128474) passed. Family package uk.homecinema.launcher.stable.family. Verified the signed ZIP contains one APK, the 4.7.1 certificate matches and the 41 bundled assets match the hosted revision.

ZIP SHA-256 `d551b92a1b55a0f95e673805e137249f0aad0645b41d9ebc0e8a86eef717f665`

APK SHA-256 `043946f4ae7ded4a9be9d35f18b8d9b9a3cbc3cfb6da1c6b0c2528202f94547f`

## Acceptance pending

Android 15 emulator and synthetic tests are separate from physical results. On S26 repeat Home → TV → Smart Home, reverse, rapid reversals and Manage → Done. Check the selected button and full page for a Home flash, the clock through a minute change, shortcut order, profiles, artwork, Recent, focus and return from providers. Native TV remains available as a fallback. Tab A9+ and Chromecast 4K with LG TV testing follows from 3 January. No real-device performance claim yet.

Keep UK/Ireland VPN observations separate from causation. Retain startup, HA and Eufy checks, NOW Ireland Sky Sports Main Event and TNT Sports 1 investigation, existing Netflix TV support, no live actions without approval, no Accessibility automation and paused Samsung automation. Keep future work on review branches and obtain approval before promotion.
