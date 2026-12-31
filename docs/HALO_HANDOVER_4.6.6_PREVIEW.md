> Archived preview. See the [4.6.6 release handover](HALO_HANDOVER_4.6.6.md) for current status.

# Halo 4.6.6 and Web 4.2.7 · review build · 31 December 2026

**Unpromoted.** [Halo 4.6.5 and Web 4.2.6](HALO_HANDOVER_4.6.5.md) are still the release baseline. The owner reported jumpy TV → Home and TV → Smart Home on the phone and navy surfaces in Golden Hour, particularly Family Organiser.

[Golden Hour comparison](https://github.com/mg10a/home-tv-launcher/blob/6a8874ec651b8be90664ef4062e6ba93914e4c66/docs/golden-hour/README.md) · [review branch](https://github.com/mg10a/home-tv-launcher/tree/review/halo-466-return-palette)

## Changes

- Android TV is a separate activity. The old return path could expose the underlying WebView before its JavaScript had selected the destination. TV now highlights the destination immediately. When the outgoing layout and dashboard match in size, the activity result carries a same-process weak reference to the outgoing view. MainActivity temporarily draws that layout above the dashboard without saving images or blocking WebView draws. The destination starts at frame zero and the WebView visual state callback releases the same 185 ms animation used by Smart Home → Organiser. A new input or rotation interrupts the hold. Native and browser watchdogs provide recovery if a callback never arrives. A missing view or size mismatch uses the normal direct navigation path.
- Halo Home resolves shared appearance colours for controls, borders, selections, focus, form fields, muted text, chart grids and dimming layers. The calendar, shopping, meals, tasks, map, birthdays, Groobarbs, room and vehicle details, weather, remote and settings interfaces inherit the selected palette. Streaming logos, data series, warning colours and connection state colours remain distinct.
- Native TV uses the palette for focus, dialogs and menu buttons. Startup reads the existing cached TV preference with a Mint fallback. No new permission, storage format or integration. The compact landscape calendar shares its heading with date navigation to keep both weeks visible. Denser dialogs use a stronger tint to suppress competing text behind them.

## Release boundaries

Keep the offline instrumentation and screenshot branches separate. Never merge those workflows or install debug APKs as updates. Before any promotion, obtain explicit approval, check the two release heads, [release instructions](../AGENTS.md) and [Family signing guide](HALO_FAMILY_SIGNING.md). If promoted, expect Halo v4.6.6 · Web v4.2.7 and code 466 with the existing Family package and signer. Reverify live linked files, the signed upgrade and footer. Supply only a signed APK in a ZIP. Keep the original Halo until settings are compared.

## Physical acceptance outstanding

- S26 landscape first. Try Home → TV → Smart Home, Smart Home → TV → Home, Back from TV and rapid reversals. Compare with Smart Home → Organiser, including selection feedback and any previous page flash. Repeat after rotating, with reduced motion, and after reopening from cold.
- In Golden Hour check connected calendar days, birthdays, shopping and meals, maps, heating, Kia, history, settings and TV menus. Switch palettes while Appearance is open and cancel to verify restoration. Confirm the selected scheme survives relaunch.
- Continue Tab A9+ and Chromecast 4K with LG TV from 3 January 2027. Carry forward the [NOW Ireland and January checklist](HALO_HANDOVER_4.5.5.md). No live TV actions or Home Assistant changes without explicit approval. Keep Samsung automation paused. No Accessibility automation. Preserve credentials, pairings, recordings and household privacy.

## Verification

[Review source](https://github.com/mg10a/home-tv-launcher/commit/478b1b45530a8e4d0d236409298a83990c444923) passed the [Android tests and build](https://github.com/mg10a/home-tv-launcher/actions/runs/53009886078), [173 dashboard tests](https://github.com/mg10a/home-tv-launcher/actions/runs/53009886074), [remote navigation](https://github.com/mg10a/home-tv-launcher/actions/runs/53009886093) and [browser recovery and interaction tests](https://github.com/mg10a/home-tv-launcher/actions/runs/53009886145). Browser checks exercised six palette selections, scanned Golden Hour surfaces in three web destinations and ten dialog flows with external requests blocked, and tested both slide directions, stale callbacks, rapid changes and reduced motion. Dense dialogs have 94% tint. The [compact fixture](https://github.com/mg10a/home-tv-launcher/actions/runs/53009578814) uses sample content. Status, brand, camera and live data colours require device review.

The [first offline emulator run](https://github.com/mg10a/home-tv-launcher/actions/runs/53009217244) reached the expected pages but its 300 ms fallback dropped the outgoing view too soon. The revised code acknowledges selection immediately, releases on readiness or new input and has a two-second safety limit. [Android 15 offline rerun](https://github.com/mg10a/home-tv-launcher/actions/runs/53009893656) verified that the outgoing view was still present at both visual callbacks. One sample measured 702 ms for Back to Home and 650 ms for TV → Smart Home from native cover setup to callback. Those intervals exclude the slide and do not measure physical device speed or frame smoothness. The emulator also verified Retry after an empty response, rotation, the footer, shortcuts, show shelves and return via Organiser. No signed or physical acceptance result yet.
