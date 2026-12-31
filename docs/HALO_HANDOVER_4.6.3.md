> Superseded by [Halo 4.6.4 and Web 4.2.5](HALO_HANDOVER_4.6.4.md). The startup preview described below has since been promoted.

# Halo 4.6.3 / Web 4.2.4 · 31 December 2026

**Expected installed footer · Halo v4.6.3 · Web v4.2.4**. A browser displays Halo Web v4.2.4. The Android version is supplied by the installed app. A new Web number alone does not confirm the Android update.

## Release and installation

[Approved source](https://github.com/mg10a/home-tv-launcher/commit/af23c2de652e6c77b4342515a03eee3f34d42031) combines the reviewed tab changes with the previous main history. Both main and release/halo-family were advanced to this source. Handover updates follow on main only. Compare the current heads and workflows before editing. See the [release rules](../AGENTS.md), [Family signing guide](HALO_FAMILY_SIGNING.md) and [previous release](HALO_HANDOVER_4.6.2.md).

Extract `Halo-4.6.3-signed.zip` and open `Halo-4.6.3.apk` on the S26. Choose Update over the Family installation. If Android offers a fresh install where an update was expected, or reports a signature conflict, stop and check the package. Do not uninstall, clear storage or remove the separate original Halo. Compare settings, shortcuts and automations first. Reopen Halo and check both footer numbers.

## Changes and limits

- Home, TV, Smart Home and Family Organiser use a consistent tab order. Web transitions are interruptible and respect reduced motion. TV is a separate Android activity. On return the app waits for the destination frame for up to 250 ms and suppresses the default reverse activity transition. Confirm the perceived direction and check for a flash of Home on Samsung.
- The selected palette now covers additional dialog surfaces, Kia Connect and the sensor history shortcut and page. Confirm contrast and warning states in the actual dialogs. Native and system pickers still need visual inspection.
- Home and browser TV show compact time, date and temperature. Native TV shows a clock and the temperature available when the dashboard opened it. That snapshot expires after 30 minutes. A dash is expected without a fresh value, including a cold Shows-first launch. Native TV does not continuously fetch weather.
- Highlights open details over Home. Closing should retain Home and return focus. Recent shows offers an explicit step into TV. Private vehicle details stay hidden in shared mode. The Web 4.2.3 task editor and preference recovery remain in place.

## Device acceptance · from 3 January 2027

No household acceptance of this release is recorded. Earlier S26 reports prompted these changes. First ask which checks the owner has already completed and confirm the footer on each device. Record the starting state, actual result and relevant timing privately.

1. S26 landscape first. Swipe in both directions across all tabs, reverse quickly, tap tabs and use Back. Check both navigation modes, transient bars, rotation, return from a provider, clock, weather and all 12 logos. Confirm Recent and saved programmes fit without vertical scrolling at standard text size. Try a non-default palette on Kia, sensor history and dialogs. Close highlights by Close and Back. Confirm preferences and viewer data survived the update.
2. Galaxy Tab A9+. Repeat in both orientations, with larger text, keyboard, interrupted drafts, sleep and resume.
3. Chromecast 4K with LG TV. Check safe edges, readability, D-pad focus, paging, Back, shared-screen privacy and playback return. Only test live actions with the owner present and explicit permission.

Continue the [full January checklist and NOW Ireland plan](HALO_HANDOVER_4.5.5.md), including provider links, artwork, series overrides, organiser recovery, Kia and Netflix TV cold start. Explore supported NOW links and favourites for Sky Sports Main Event and TNT Sports 1 first. Keep Netflix TV unchanged. No live TV actions or Home Assistant changes without explicit approval. Samsung local profile automation remains paused. No Accessibility automation. Keep credentials, household data, recordings and screenshots private.

For rollback, Classic remains available in Appearance. A code rollback requires reviewed sources, a fresh Web revision and a higher Android version code signed by the same Family key. Obtain approval before another promotion.

## Verification

- **Automated** · [Android release](https://github.com/mg10a/home-tv-launcher/actions/runs/52922979289), [173 dashboard tests](https://github.com/mg10a/home-tv-launcher/actions/runs/52922979182), [isolated recovery and highlights](https://github.com/mg10a/home-tv-launcher/actions/runs/52922979268) and [remote navigation](https://github.com/mg10a/home-tv-launcher/actions/runs/52922979305) passed on the release commit. Fixtures cover seven highlight destinations, privacy, theme, direction and task recovery. No household commands were used.
- **Published web** · [Hosted verification](https://github.com/mg10a/home-tv-launcher/actions/runs/52923194275) matched the root, versioned launch URL and 39 CSS and JavaScript assets. All four tabs and the reloaded footer passed at 695 × 324, 360 × 800, 800 × 1280, 1280 × 800, 960 × 540 and 1920 × 1080. The [calendar suite](https://github.com/mg10a/home-tv-launcher/actions/runs/52923188902) also passed.
- **Signed build** · [Family signing](https://github.com/mg10a/home-tv-launcher/actions/runs/52923174040) verified package `uk.homecinema.launcher.stable.family`, version 4.6.3 (463), and one original Family signer. The downloaded ZIP matched the artifact digest, contained only the signed APK and passed archive checks including all 12 logos. No key or permission changes.

### SHA-256

```text
a18629ea1db8752bba804598b3dccf821fe8311754d3ebb7d9dceb7a3aecdd92  Halo-4.6.3.apk
9c70714a8ad0067ecace13cba472ad97065226922ebc39f3bcf9079db9bf626c  Halo-4.6.3-signed.zip
```

## Emulator evidence

The [Android 15 signed upgrade](https://github.com/mg10a/home-tv-launcher/actions/runs/52923423770) passed. Both APKs passed v2 and v3 verification with the original single certificate and identical permissions. Android installed 4.6.2 and accepted 4.6.3 in place. The installed footer matched before and after rotation. Home and TV each occupied 1560 × 720 in landscape. The run located Appearance, four named app shortcuts, Recent, All shows, Manage and Add Show. Back returned to Home. A second sequence tapped TV, Smart Home, Family Organiser and Home and found the expected footer again. This test used a clean emulator with Android animations disabled. It cannot confirm visible swipe quality, the S26 keyboard, household data retention or physical TV behaviour.

## S26 follow-up · startup and navigation review · unpublished

The owner confirmed the 4.6.3 / 4.2.4 footer in S26 landscape. The TV screen showed twelve launcher logos and both shelves together. The owner reported intermittent black launches, inconsistent transitions and a preference for the full Smart Home and Organiser weather header on Home and TV. A still image cannot establish the cause of the black screen or show frame timing. No private images are in the repository.

[Review source](https://github.com/mg10a/home-tv-launcher/commit/a2bd14881d0e70d39bd16718d06b33afc6b9e51c) is an Android 4.6.4 candidate. The preview retains the current Web label until promotion. Obtain approval first. On release increment the independent web revision, verify cached assets and the hosted footer, check the signed upgrade and supply only a signed ZIP. Keep the existing Family identity. Do not merge the separate disposable emulator workflow.

- The native launcher previously showed a black background while waiting for the remote dashboard. The web restore path could also hide the whole body. The preview uses a visible loading panel, shows Retry after six seconds or an earlier failed load, and can recreate the launcher after renderer loss. It removes the page-wide restore hiding and the previous return-time pre-draw veto. A retry is manual and does not clear data.
- The previous input handler suppressed all clicks for 400 ms after a swipe. Scope suppression to the matching synthetic click. Keep the header stationary and match the content motion direction, 185 ms duration and easing across web and native TV. Respect reduced motion. TV launch collects presentation data in one renderer request instead of two. Reuse packaged logos, avoid reparsing the library for the hidden Classic viewer and use the loaded viewer in TV.
- Home mirrors the dashboard weather text and sun times. Native TV uses a transient snapshot from entry with a full date and updating clock. The snapshot expires after 30 minutes. Cold Shows-first or missing data can show weather unavailable. Do not persist forecast text or location in viewer settings.
- [Android tests and build](https://github.com/mg10a/home-tv-launcher/actions/runs/52932386558) include slow-start retry with retained preferences and six measured native windows with a sample forecast. [Browser fixtures](https://github.com/mg10a/home-tv-launcher/actions/runs/52932386552) cover delayed view restoration, rapid direction changes, immediate selection and forecast mirroring. [Dashboard tests](https://github.com/mg10a/home-tv-launcher/actions/runs/52932386647) passed 173/173. These are isolated checks. No physical speed improvement has been measured.

After approval test repeated cold and warm starts on S26, session recovery on a weak connection, rapid swipes both ways, tapping immediately after a swipe, return from streaming and portrait rotation. Compare header contents on all four tabs. Check the real library with a named viewer, large fonts and both navigation modes. Preserve the January sequence and live-action restrictions above.

[Android 15 offline emulator](https://github.com/mg10a/home-tv-launcher/actions/runs/52932476623) used a disposable debug build with the first document response deliberately empty and subsequent loads served from bundled test files. The retry control appeared, Retry opened the dashboard and the app footer survived rotation. Home and TV both measured 1560 × 720 landscape. The run located four provider buttons and both shelves, returned via Back, then tapped through TV, Smart Home, Organiser and Home. Animations were enabled. The run verified destinations, not subjective smoothness. Production network behaviour, renderer termination and signed upgrade were not exercised in this test.
