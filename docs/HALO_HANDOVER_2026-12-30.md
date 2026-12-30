# Halo / Smart Home handover · 30 December 2026

> Historical snapshot. Start with the [4.5.5 handover and January device checklist](HALO_HANDOVER_4.5.5.md) for current versions, branch guidance and next steps.

**Both reviews are complete. Physical acceptance remains open.** Use this page for the current release and the [29 December history](HALO_HANDOVER_2026-12-29.md) for the architecture, older guides and integration contracts. Its two review prompts are historical.

## What should be on screen

Open Launcher and check the bottom left after a fresh start. Expect **Halo Family v4.4.4 · Web v4.1.1** on the current signed Family build. A browser shows **Halo Web v4.1.1**. The first number comes from the installed Android package. The second comes from the page that actually loaded. Web v4.1 included the dashboard improvements. Web v4.1.1 only changes the Kia selection colours, the stylesheet URL and the web label.

If an older web number persists, check connectivity, reload or close and reopen Halo, then compare the [hosted dashboard](https://mg10a.github.io/home-tv-launcher/) in a browser. Do not clear storage, uninstall, sign out or re-pair devices to refresh a page. An older APK may only show the web label. Check installed version in Android app info.

| Source | Use |
| --- | --- |
| [Web 4.1](https://github.com/mg10a/home-tv-launcher/commit/5ad8ac46bb13ea59620139ebc5f940cbdb008bbb) and [4.1.1](https://github.com/mg10a/home-tv-launcher/commit/d7cf3ba3401b7153e316019cf046f4c226e99c60) | GitHub Pages from main. The web release kept the existing main history and Android code. Only web files and relevant tests crossed from the reviewed build. |
| [Family 4.4.4 source](https://github.com/mg10a/home-tv-launcher/tree/aeeccb9fc354f9ad9e389c3ce40bbd819d928878) · [signed build](https://github.com/mg10a/home-tv-launcher/actions/runs/52691468350) · [signing guide](https://github.com/mg10a/home-tv-launcher/blob/aeeccb9fc354f9ad9e389c3ce40bbd819d928878/docs/HALO_FAMILY_SIGNING.md) | Separate release/halo-family path. Version code 444, package `uk.homecinema.launcher.stable.family`. Use the signed ZIP, extract the APK and choose Update. If the artifact has expired, use the protected signing process. Never substitute a debug or unsigned build. |
| [PR #19](https://github.com/mg10a/home-tv-launcher/pull/19) and [PR #20](https://github.com/mg10a/home-tv-launcher/pull/20) | Historical draft Shows and Family 4.4.1 work. Neither draft nor main alone represents the signed app. Check current heads before changes. Avoid copying older web files back from the Android branch. |

The 4.4.4 APK digest is `38afea25a7bfc424e6cf16c8fd37024f615410b81214a9f75fa03a8d5863f036` (SHA-256). The signer matched 4.4.3. Preserve the package, certificate and independent storage. Never commit signing material.

## Changes and reasons

- **4.4.1 baseline** brought native Shows and the remote Netflix TV selector together. Preserve Netflix, BBC iPlayer and UK Prime GTI shortcuts. Opening a local provider leaves profile choice and playback to that app. Netflix TV uses a separate private HA script on the target TV. A sent command does not prove which profile or title is visible.
- **4.4.2 [UX review and comparisons](https://github.com/mg10a/home-tv-launcher/blob/aeeccb9fc354f9ad9e389c3ce40bbd819d928878/docs/HALO_UX_REVIEW.md)** improved local playback labels, shelf focus, Manage Back and draft recovery. Netflix TV gained clearer pending and unread outcomes, single focus and return to the selected card. Setup preserves errors, offers an offline route and handles Back. Touch feedback stays immediate without extra animation on repeated input.
- **4.4.3 [engineering review and test recipe](https://github.com/mg10a/home-tv-launcher/blob/aeeccb9fc354f9ad9e389c3ce40bbd819d928878/docs/HALO_ENGINEERING_REVIEW.md)** reused the validated Shows snapshot, isolated account and socket state, rejected late responses and kept uncertain commands from replaying. No new backend, worker pool or database was warranted. Revisit only with evidence of a shared bottleneck.
- **4.4.4** derives the installed version from BuildConfig on the trusted launcher origin and preserves the page revision across reloads. No signing or Netflix TV asset change. Earlier APK updates alone did not publish the reviewed dashboard.
- **Web 4.1** shipped larger Launcher and TV targets, stronger focus, reduced motion support, Smart Home reported versus requested state, coffee confirmation, task draft and focus retention, clearer failures, shared reads and reconnect handling. Five scripts and the TV stylesheet received new cache revisions. HA remains authoritative. Registries expire on connection replacement. Only equivalent overlapping history reads within one second share work. Task background reads wait 15 seconds even after failure. Manual refresh and post-write checks can run sooner.
- **Web 4.1.1** removes the Climate-only blue pressed-state override in `home-screens.css`. Overview, Climate, Controls, Readings and selected options share green. A blue focus outline is intentional. Selection does not mean the car has accepted a command. No change to vehicle logic, wake behaviour or services.

## Evidence and limits

- Web 4.1 passed [169 dashboard tests](https://github.com/mg10a/home-tv-launcher/actions/runs/52692752306), Android build, calendar, device controls and Chromecast checks. [Compatibility fixtures](https://github.com/mg10a/home-tv-launcher/actions/runs/52692602087) covered the Family wrapper footer, touch and remote layouts, repeated input, Back, slow or failed responses, no false success flash, retry, account changes and rotation. [Public file verification](https://github.com/mg10a/home-tv-launcher/actions/runs/52692771390) matched the root, Family URL and six assets.
- Isolated Chrome results, one cold trial per workload with 200 synthetic sensors. Eight overlapping room opens fell from 56 to 5 requests. Warm reopen stayed at 2. A failed task read followed by 12 updates fell from 13 reads to 1. At 360 × 800 the navigation height went from 25 to 44 CSS pixels. These are fixture results, not household latency or device measurements.
- Android 15 emulator testing covered an offline 4.4.1 to 4.4.3 upgrade. The 4.4.4 build, signer and footer were checked separately. Earlier standalone TV switching and wake checks do not confirm a full signed-app cold start.
- Web 4.1.1 passed [170 dashboard tests](https://github.com/mg10a/home-tv-launcher/actions/runs/52694193373) including the synthetic Kia CSS test at six sizes, [Chromecast checks](https://github.com/mg10a/home-tv-launcher/actions/runs/52694193334) and [Android compatibility build](https://github.com/mg10a/home-tv-launcher/actions/runs/52694193276). The CSS fixture exercises selected, unselected and keyboard focus styles without connecting to a vehicle. [Live verification](https://github.com/mg10a/home-tv-launcher/actions/runs/52694431405) matched both public entry URLs and all seven revised assets byte for byte after [deployment](https://github.com/mg10a/home-tv-launcher/actions/runs/52694407478). See the [4.1.1 Family compatibility run](https://github.com/mg10a/home-tv-launcher/actions/runs/52694521522) for the combined dashboard and wrapper checks.

## Owner acceptance checklist · still open

Test only when convenient. Keep results private. Record device, both versions, orientation, starting screen, action, expected and actual outcome. Avoid names, account mappings, addresses, recordings and credentials in public issues or screenshots. Leave a failed item open with reproduction steps.

### Galaxy S26

- [ ] Cold open, check both labels, then background and resume. Check one-handed reach and swipe between all three screens. Reopen a detail and use Back. Check the same place and selection return.
- [ ] Smart Home → Kia. Switch between all four tabs. Check only the selected tab is green. If available, check selected options use the same fill. Close without confirming anything. Skip Wake & refresh. Compare a room chart after reopening and check that unavailable readings are clearly labelled.
- [ ] Family Organiser. Check calendar, shopping and tasks. If desired, use a disposable task for one edit and completion. Check it appears once after refresh. Try an unsent draft through a connection interruption and reconnect. If a save outcome is uncertain, read back before retrying.
- [ ] Shows. Check saved library, viewer choice, artwork and Recent after update. Open Manage, cancel an edit and return to the same shelf. Try local Netflix, iPlayer and Prime GTI shortcuts separately, then Back. Check a provider handoff actually opens the intended title.
- [ ] With the phone briefly offline, check the Netflix TV setup shortcut, dismiss with Back and reconnect without changing credentials. Confirm stale results do not appear as live. No commands needed.

### Galaxy Tab A9+

- [ ] Check the same footer in portrait and landscape. Rotate while viewing a list, room, Kia Climate and a task draft. Check for clipped controls, lost text, double panels or lost selection. Repeat with larger system text and reduced motion.
- [ ] Check Launcher and Shows touch spacing, scrolling, shelf return, TV selector dismissal and setup scrolling with the keyboard open. Check calendar and shopping remain reachable. Compare room and task freshness after sleep and resume.
- [ ] Check TalkBack labels and selected states if available. Use a keyboard if convenient to distinguish focus from selection. No app Accessibility service is required.

### Chromecast 4K and LG TV

- [ ] Where Halo is installed, check footer and text legibility from the sofa, screen edges and one clear D-pad focus. Traverse Launcher, Smart Home, Organiser, Shows, Manage, Kia tabs and setup. Back should dismiss one layer and restore focus. Verify occasional actions remain reachable.
- [ ] Separately test Netflix TV from the controlling device when safe to interrupt viewing. Start with the TV awake, then try standby and a cold app start. Check LG input, Chromecast wake, actual profile, intended programme or switch-only outcome, and any PIN screen. Privately check each configured choice. Distinguish wake time from playback time.
- [ ] During a normal request, check pending feedback, Back and reopening for one result. If it times out, inspect the TV before another attempt. Do not double-send or assume that hiding the menu cancels an action. Independent LG-only fallback remains unconfirmed.

## Continuing safely

1. Read the [release rules](../AGENTS.md). Compare main and release/halo-family before changes. Run `node --test tests/*.test.cjs tests/*.test.mjs` with the dashboard workflow dependencies. Repeat the linked engineering fixtures against the matching Family source and latest hosted files. Keep test credentials and household data out of fixtures.
2. Roll back a web regression with a reviewed forward commit restoring just the affected files and fresh asset URLs. Retain the release history and advance the visible web revision. An Android fix must use a higher signed version code. Do not uninstall or downgrade to debug.
3. **Next separate task — Eufy error in Home Assistant.** No diagnosis or repair in this release. Start with the exact current error, timestamp and affected surface. Distinguish the HA integration, bridge and Halo display. Preserve the stopped DEV backend, pairings, recordings, tokens and configuration. Get approval before live maintenance. Keep VTech on its official shortcut. Samsung local profile automation remains paused, other provider TV switching deferred and Accessibility automation excluded.
