# Halo Family 4.4.3 · controlled preview

[Signed build](https://github.com/mg10a/home-tv-launcher/actions/runs/52626828979) from eccb269bff2839aff90eedae34bab75b245230a7, version code 443. The APK embeds that revision. One signer matches the existing stable Family certificate. The first runner hit a Maven Central HTTP 429 before testing. The retry succeeded without changing code, tests or signing. [Dashboard tests](https://github.com/mg10a/home-tv-launcher/actions/runs/52626828875) passed 169 of 169 and [Chromecast checks](https://github.com/mg10a/home-tv-launcher/actions/runs/52626829010) passed.

- Package `uk.homecinema.launcher.stable.family`
- APK SHA-256 `0ec5943687a773ca71aff695dc7cfcd499d912ee4a127d582aae0bdaa9c48c60`
- Certificate SHA-256 `dbf5df24546d400e2612755cc07925e83eaa2e73421e125fcac2468508003e9b`

The Family preview contains the Android wrapper, Shows and Netflix TV asset. It still opens the existing trusted GitHub Pages dashboard. Task recovery, coffee feedback, dashboard hit areas and HA connection and room changes remain staged in [the engineering branch](https://github.com/mg10a/home-tv-launcher/tree/review/halo-family-engineering). Main has not been merged or published by this release.

## Device acceptance

Start on one phone. Export the existing library from Shows → Manage → Export to a private location. An export includes private viewer data and artwork. It excludes recent history and the startup setting. Use the signed APK as an update to the stable Family preview. If an existing Family installation asks for removal, stop. Keep the installation and its storage intact. An older APK is a reference build, not a supported in-place downgrade.

1. Check saved viewers, titles and artwork. Choose a shelf, open Manage and press Back. Expect the same shelf. Rotate with an editor open, then cancel.
2. Open Netflix TV and choose a profile. Back should return to that card. Stop before Watch, Switch or Turn on TV. A menu check does not verify playback.
3. On tablet repeat in both orientations. On TV check D-pad selection and Back. Record only the device, version, steps and outcome. Keep private details out of screenshots and public reports.

A physical device test is still needed. Standby-to-programme playback, provider sign-in and PIN screens require separate acceptance. No household action is part of the emulator rehearsal. For a regression, stop further installations. A fix for an updated device needs a higher version code with the same signer.

## Emulator evidence

[Android 15 offline rehearsal](https://github.com/mg10a/home-tv-launcher/actions/runs/52629325137) passed. The runner verified v2 and v3 signatures on each signed APK, checked the matching signer and permissions, installed 4.4.1 and replaced it in place with 4.4.3. The first-install timestamp was unchanged and Android reported version code 443. Sharing a synthetic text link opened the Add show editor on both versions. The updated editor remained visible after rotation from portrait to landscape. The workflow sent D-pad and Back inputs without asserting the resulting focus or navigation. It did not import household data, save a test library, authenticate to HA or launch playback. Existing viewer and artwork retention remains a physical acceptance check.

Two earlier attempts stopped during emulator setup. The runner needed explicit virtual-device and platform-tools paths. Only the validation workflow changed. The same signed APK was used throughout.
