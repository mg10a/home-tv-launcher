# Halo 4.7.2 (472) · Web 4.2.13 · review only · 2 January 2027

Production stays [4.7.1 / Web 4.2.12](HALO_HANDOVER_4.7.1.md). Read [release instructions](../AGENTS.md), [Family signing](HALO_FAMILY_SIGNING.md), [device checklist](HALO_HANDOVER_4.5.5.md) and [startup and HA history](HALO_HANDOVER_4.7.0.md). Owner approval is required before promotion. Use the existing Family identity, verify its signature against the previous release and supply only the signed ZIP. Keep the original installation until settings have been compared.

## Reason for the change

On the S26 recording of 471, Home was briefly visible at 1.167 s after TV had already selected Smart Home. The old activity path left the WebView on the prior tab. [Navigation study](https://github.com/mg10a/home-tv-launcher/blob/review/halo-tv-navigation-notes/docs/HALO_TV_NAVIGATION_STUDY.md). No private frames or logs belong in the repository.

## Code under review

[Source 170fb82](https://github.com/mg10a/home-tv-launcher/commit/170fb82bd0e6cdd204fc2f5789277906286cca3c) replaces the separate TV window on normal swipes with a dashboard panel, one set of buttons and the same clock, date and weather node. Browser, Classic and earlier app support remain. The Native TV button opens the previous TV activity. The startup retry screen also offers local access to saved shows. No changes to the library format, provider routing, HA transport, Eufy or signing configuration.

The trusted launcher negotiates a document-specific message port. Android builds a bounded page off the UI thread. Buttons use temporary handles for visible shows. Display titles, viewer labels, profile reminders and artwork are visible to the dashboard in memory. Saved provider links and full profile records stay native. Stale page replies are discarded. One ready page can be reused for eight seconds during reversals. Android still handles viewing profiles, Manage, import/export, editing, provider launches, series resolution and artwork caching. The existing Netflix TV menu stays in place.

## Verification

- [Release build and Android unit tests](https://github.com/mg10a/home-tv-launcher/actions/runs/53227665526) passed, including package and Accessibility component checks. No Family signing requested. [Four focused library tests](https://github.com/mg10a/home-tv-launcher/actions/runs/53227559489) cover hidden and personal items, Recent isolation, page bounds and manager exit.
- [Dashboard suite](https://github.com/mg10a/home-tv-launcher/actions/runs/53227665651) passed 207/207. Seven isolated Chrome viewports from 360×800 to 1920×1080, including 695×324 and 780×360. Across 126 synthetic swipes and 818 animation-frame samples, the selection matched the target, the buttons remained mounted and the banner stayed within one CSS pixel of its original bounds. No extra shelf reads during the reversal sequence. Simulated actions include all twelve shortcuts, settings, remote entry, show actions, delayed responses, filters, both pagers, Recent pin and Back. These are DOM samples, not Android frame-time measurements.
- [Remote checks](https://github.com/mg10a/home-tv-launcher/actions/runs/53227665530) and [isolated recovery](https://github.com/mg10a/home-tv-launcher/actions/runs/53227665572) passed. Test workflows are on separate branches. Never merge those workflows into production.
- [Additional compatibility checks](https://github.com/mg10a/home-tv-launcher/actions/runs/53227908455) passed for the simulated older Android bridge, Classic, the TV-first handshake, twelve colour combinations, reduced motion, D-pad focus and Enter, series metadata updates, rotation, viewer refresh and the fallback request. This test does not open live streaming services.
- [Extended dashboard suite](https://github.com/mg10a/home-tv-launcher/actions/runs/53227908546) on the same application source passed 208/208 with the extra compatibility case. This includes the original 207.

## Android emulator

[Offline Android 15 run](https://github.com/mg10a/home-tv-launcher/actions/runs/53227744473) used a disposable debug build, intercepted dashboard files, disabled Wi-Fi and data and an empty initial response. The installed and web labels were verified before and after rotation and on restart. Device swipes produced Home → TV → Smart Home → TV → Home. No native TV activity started. During sampled transitions no selected-button mismatch was reported. The shared information group started at x=381 CSS pixels at each landscape tab change after rotation. This probe observes DOM state rather than SurfaceFlinger or physical display timing.

An early run could not locate TV controls after Manage → Done. A diagnostic run passed with a D-pad input. The final source refreshes shelves on return from editing, including clearing Recent. The final run passed without that extra key, showed three synthetic cards on resume and verified app settings, Back, tab taps and restart. The original failure mechanism is unconfirmed. Repeat Manage → Done on hardware. Import and export buttons were inspected without performing a household import or export.

## Acceptance still required

1. Confirm the version footer on the eventual signed update, including reopen and rotation. Compare all four tabs, fast Home → TV → Smart Home, the reverse, partial reversals, minute changes and sustained use. Compare with Smart Home ↔ Family Organiser. Inspect real frames on S26 before calling the visual symptom resolved. Check tablet and Chromecast/LG from 3 January.
2. Confirm pinned shortcut order, title and artwork readability with two shelves, large libraries and per-viewer history. Verify user-controlled profile changes, Add, long press, edit, reorder, undo, share, import/export, first-screen preference, provider return focus and offline fallback. No test should overwrite the household library. Keep both Android TV routes until device acceptance.
3. No real provider playback, Netflix remote, live TV, camera or HA actions were performed. Keep NOW Ireland Sky Sports Main Event and TNT Sports 1 research pending. UK VPN reliability is an observation only. Retain startup, HA and Eufy diagnostics. Samsung local profile automation stays paused. No Accessibility automation.
4. Before promotion compare review, main and release/halo-family again. After approval publish the matching Web files and verify cache revisions and hosted footer, then use only the existing Family signing path. Until both halves are present the compatible legacy route may still be active.
