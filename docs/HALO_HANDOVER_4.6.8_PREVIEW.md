# Halo 4.6.8 and Web 4.2.10 colour preview

Review only. [Production handover](HALO_WEB_4.2.9.md) remains the starting point for installed builds. No signing, release promotion or hosted update in this review.

## Appearance

Original is the default for new and existing devices. One switch applies to the selected theme independently of layout. The existing halo-appearance-v1 preference carries a boolean balanced. Save commits locally, Cancel discards the preview and Undo restores the previous settings. Choose Original and Save to revert without clearing app data. Native TV and startup need the matching Android build.

|Theme|60 background|30 glass panels|10 accent|
|---|---|---|---|
|Halo Mint|#101b2d|#164746|#ffce94|
|Atlantic Blue|#0a1930|#303f69|#ffe18a|
|Golden Hour|#211d18|#194448|#ffda7c|
|Forest Walk|#0e221e|#384429|#ffc29b|
|Ember Red|#26161f|#493052|#ffae99|
|Northern Lights|#1a1832|#174456|#dfbdff|

Swatch bars show the exact proportions. Content, imagery, transparency and device aspect ratio change the actual area on screen. Keep halo-home.js and TvPage.java pairs in the same order.

## Verification

Code bdde3f7. Re-run these GitHub Actions on changes.

- [Dashboard](https://github.com/mg10a/home-tv-launcher/actions/runs/53055878156) passed. tests/launcher-version.test.cjs checks all six pairs against native constants and tests colour contrast, existing preferences, preview, Enter/Space, Cancel, Save, Undo, reload and retained pins and favourites. Checks the dialog for overflow at 695×324, 360×800, 1280×800 and 960×540. Solid accent on panel ratios 6.44 to 8.03. Inspect actual glass over artwork on devices.
- [Android](https://github.com/mg10a/home-tv-launcher/actions/runs/53055878182) passed including TvPageTest for startup, original and balanced palettes. Family signing skipped.
- [Recovery](https://github.com/mg10a/home-tv-launcher/actions/runs/53055878185) and [remote](https://github.com/mg10a/home-tv-launcher/actions/runs/53055878195) passed. Separate synthetic browser previews are outside the release branch.

No emulator or physical acceptance in this review. After approval check S26 rotation, all four pages, minute rollover, rapid swipes, startup, settings retention and glass readability. Carry forward Tab A9+ and Chromecast 4K with LG TV focus and distance checks, NOW Ireland shortcut investigation and prior acceptance list. Keep the original installation for settings comparison. Preserve Family identity and require approval before promotion. Supply signed updates as ZIP only. No live TV or HA actions without permission. Samsung local automation stays paused and Accessibility automation stays off.
