# Halo 4.6.0 / Web 4.2.0 release · 30 December 2026

The approved release was promoted to main and release/halo-family at [413d4928](https://github.com/mg10a/home-tv-launcher/commit/413d49285c0cca783f10f8bfbbabec92e334250c). The commit retains both histories and the reviewed tree. Read the [4.5.5 handover](HALO_HANDOVER_4.5.5.md) for the outstanding January acceptance, original installation, remote-control and NOW Ireland boundaries.

## Baselines

- The review branch started from main b7fb5553d7e03152f7307e5dd9f8acfeb013602b, which includes the documentation update. The hosted dashboard was Web 4.1.1 at review time.
- Android changes were carried forward from release/halo-family ce409d1d69ca1e80afe8bf0497d8637400796e5e. The 4.5.x history in this branch combines both copies. Check both current heads before future updates.
- Android 460 retains the Family application ID and existing storage. No new permissions or changes to protected signing. The installed footer is Halo v4.6.0 · Web v4.2.0. Browser alone shows Halo Web v4.2.0.

## Release evidence

- [GitHub Pages](https://github.com/mg10a/home-tv-launcher/actions/runs/52837809570) deployed the [dashboard](https://mg10a.github.io/home-tv-launcher/). [Published asset verification](https://github.com/mg10a/home-tv-launcher/actions/runs/52838007913) matched the HTML and versioned layout assets, checked the footer, navigated Home and TV and repeated after reload at 360×800, 1280×800 and 960×540.
- [Protected signing](https://github.com/mg10a/home-tv-launcher/actions/runs/52837807995) verified uk.homecinema.launcher.stable.family, version code 460, version 4.6.0 and the single original Family certificate. [Signed ZIP while retained](https://github.com/mg10a/home-tv-launcher/actions/runs/52837807995/artifacts/18277575113) contains only Halo-4.6.0.apk. The ZIP and APK were independently checked against the GitHub artifact digest and signing log.
- ZIP SHA-256 `76d19e33890fe5c71f0f8f8482b289a783688c00f1f97a5910d987b73662334c`
- APK SHA-256 `d72696435570da21e7ed602867f9bb960705b541f76a8be9a9915b81fcc982e8`
- [Production Android tests](https://github.com/mg10a/home-tv-launcher/actions/runs/52837811589), [isolated recovery](https://github.com/mg10a/home-tv-launcher/actions/runs/52837811620), [remote navigation](https://github.com/mg10a/home-tv-launcher/actions/runs/52837811637), [calendar](https://github.com/mg10a/home-tv-launcher/actions/runs/52837811581) and [shared Eufy checks](https://github.com/mg10a/home-tv-launcher/actions/runs/52837811550) passed.
- [Android 15 signed update](https://github.com/mg10a/home-tv-launcher/actions/runs/52838107872) passed. The first run title repeated the target version. The actual APK hashes, package output and install script verify 4.5.5 (455) → 4.6.0 (460), unchanged permissions, same single signer, unchanged first install time, rotation, four share formats, known ID and automatic artwork defaults. This is emulator evidence only.
- [Device dashboard controls on preinstalled Chrome](https://github.com/mg10a/home-tv-launcher/actions/runs/52838423201) passed the existing vehicle, map, coffee, pet, layout and room checks independently of the slower Chromium download in the main workflow.

- [Installed application and published dashboard](https://github.com/mg10a/home-tv-launcher/actions/runs/52838964719) passed twice on a clean Android 15 emulator after a signed upgrade. Each cold launch found Appearance, TV and Halo v4.6.0 · Web v4.2.0. TV opened native Manage, + Show, Recent and All shows. Back returned to Appearance and Edit pins. An [earlier transition from offline to online](https://github.com/mg10a/home-tv-launcher/actions/runs/52838275963) did not find all expected Home labels in time. Recheck reconnect on actual devices. No provider playback, HA session or household device was used.

## Installation

Extract Halo-4.6.0-signed.zip on the device. Open Halo-4.6.0.apk and choose Update over the Family-lineage Halo installation. Stop on conflict or an unexpected fresh install. Keep the original separate Halo app until unique settings are compared. Do not clear storage.

## Use and rollback

1. Home → Appearance previews Halo Mint, Atlantic Blue, Golden Hour, Forest Walk, Ember Red or Northern Lights. Save commits the selection on this device. Cancel or Back discards the preview. Palette colours apply to the shell, cards, navigation and native TV. Keep status, focus, provider artwork and specialist control colours distinct.
2. Appearance → Favourites lets you deselect an app and select its replacement. Select four in the desired order. Default order is Netflix, NOW, BBC iPlayer, Prime Video. More apps keeps the full launcher list. App settings retains the existing opening preferences.
3. Home → Edit pins allows zero to two pins. A connection notice or vehicle alert comes first, then pins and automatic highlights up to three in total. Summary buttons navigate to details. They never issue a control command. Shared TV suppresses personal viewing, range, individual vehicle states and calendar times on Home. Detailed pages retain their existing content.
4. To return to the previous arrangement, open Appearance, choose Halo Mint for the original colours, switch Layout to Classic launcher and Save. To undo, use Appearance in the classic launcher footer. This changes presentation only. The existing Shows-first setting remains in Manage. Pins and favourites survive switching layouts.
5. The local appearance key is halo-appearance-v1. The native family preference tvPage caches presentation options for cold Shows-first launch. Neither contains a library export, provider links, credentials, calendar entries or readings. No storage clearing or downgrades. For a post-release repair use the same signer with a higher code and increment visible versions and web cache URLs as applicable.

## Implementation and evidence

- The original launcher key represents Home. The home key still means Smart Home. The added tv key provides a full provider page in browsers and older wrappers. Native TV requires both the new APK and dashboard. Preserve the existing hidden Shows and Netflix entry hooks for older wrappers and the remote dialog.
- Home consumes the existing HA state, task, shopping, calendar and vehicle snapshots and weather data. No new background service, polling timer, stream or wake. Stale or undated reports are labelled. The app uses the existing album stage and slideshow controls.
- TvPage hosts native Recent and All shows with viewer filters and existing editor, artwork, provider and exact-link logic. MainActivity checks the dashboard URL and obtains bounded presentation options. The library stays native. Remote Netflix actions still use the separate authenticated selector. Dismissing a pending operation does not cancel it.
- Run the production tests and Android release tasks in [AGENTS.md](../AGENTS.md). Additional checks include tests/halo-home.test.cjs, tests/halo-ux.py, tests/halo-recovery.py, tests/netflix-tv.py, tests/launcher-version.test.cjs, tests/viewport-fit.test.cjs and TvPageTest. Browser fixtures prevent access to live household services.
- Review code at 8ba40769. See [Android checks](https://github.com/mg10a/home-tv-launcher/actions/runs/52825670127), [recovery and layout](https://github.com/mg10a/home-tv-launcher/actions/runs/52825670119), [remote navigation](https://github.com/mg10a/home-tv-launcher/actions/runs/52825670102), [Eufy regression](https://github.com/mg10a/home-tv-launcher/actions/runs/52825670165) and [isolated footer and safe-width checks](https://github.com/mg10a/home-tv-launcher/actions/runs/52825701127). Additional validation workflows stay off production branches. The [validation Android build](https://github.com/mg10a/home-tv-launcher/actions/runs/52825701110) passed unit tests and assembly on an identical application tree after a review runner failed to download Robolectric dependencies. Package and code were verified from the build output.

## Still to verify

Physical acceptance is outstanding. From 3 January 2027 first ask which checks the owner has already completed. Follow the [full checklist](HALO_HANDOVER_4.5.5.md), also testing classic round trips, saved favourites, colour preview and cancellation, shared TV privacy, cold Shows-first, two pins with an alert, offline state, screen rotation, focus and Back from each shelf. Verify footer labels after reload, existing settings and signed replacement. Retain the original installation for comparison. No live TV actions or HA changes without explicit approval. Keep the NOW Ireland experiment separate. No Accessibility automation.

For future releases follow the [signing guide](HALO_FAMILY_SIGNING.md) only after approval. Verify the signed package and upgrade separately. Supply the verified APK in a ZIP. Never install an intermediate build.
