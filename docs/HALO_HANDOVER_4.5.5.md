# Halo / Smart Home · 4.5.5 handover · 30 December 2026

**Expected Launcher footer — Halo v4.5.5 · Web v4.1.1.** Browser alone shows Halo Web v4.1.1. The UX/UI and engineering reviews are complete. Physical acceptance remains open. Next session starts with layout exploration. Resume device checks from **3 January 2027** when the owner is available.

## Start here

- [main](https://github.com/mg10a/home-tv-launcher/tree/main) hosts the [single web dashboard](https://mg10a.github.io/home-tv-launcher/). Its Android source at this handover is 4.5.0. The signed Android 4.5.5 source is on [release/halo-family](https://github.com/mg10a/home-tv-launcher/tree/release/halo-family), six commits beyond [the pre-handover main snapshot](https://github.com/mg10a/home-tv-launcher/tree/f86024e388d7ca902a486bcd1c827448e812ce4f). [Pinned signed source](https://github.com/mg10a/home-tv-launcher/tree/ce409d1d69ca1e80afe8bf0497d8637400796e5e) · [4.5.x change history](https://github.com/mg10a/home-tv-launcher/blob/ce409d1d69ca1e80afe8bf0497d8637400796e5e/docs/HALO_4.5.0.md). This supersedes older guidance to start Android work from main alone.
- Compare both current heads before changes. Preserve newer work on either side. Use a short-lived review branch with the latest Android features and corresponding web files. Leave production, protected signing and live integrations alone until authorised. PRs [#19](https://github.com/mg10a/home-tv-launcher/pull/19) and [#20](https://github.com/mg10a/home-tv-launcher/pull/20) are history.
- Read [release instructions](../AGENTS.md), [signing guide](HALO_FAMILY_SIGNING.md), [30 December evidence](HALO_HANDOVER_2026-12-30.md) and [29 December architecture](HALO_HANDOVER_2026-12-29.md). The earlier release numbers, review prompts and Eufy priority are historical.
- The owner has no development PC. Handle repository work, synthetic tests and builds when requested. Use anonymous fixtures and private device notes. Never commit household names, assigned titles, HA addresses, tokens, credentials, recordings, private exports, identifying screenshots or raw share tracking data.

## First discussion in the next chat · explore before building

Explore a **Home** first screen led by the existing photos plus a short, glanceable summary from across the house. Choose a few high-value items from the existing tabs, such as a genuinely urgent alert, next event, today's tasks or a useful home reading. Make each summary lead to the relevant detail. Show when data is unavailable or stale. Avoid exposing sensitive information on a shared TV. Reuse existing reads and avoid extra polling, camera streams or vehicle wakes.

Explore a dedicated **TV** screen with provider shortcuts, local Shows shelves directly on the page, viewer selection, Recent and clearly separate remote TV actions. Keep Smart Home and Family Organiser full screens. Preserve setup, Manage, backups, startup choice, photos, swipe, Back and focus restoration. Check how a Shows-first preference should interact with Home before changing defaults.

The hosted launcher and native Android Shows have different state and capabilities. Inspect the existing bridge, trusted origin checks and native library before proposing an embedded shelf. Compare a native TV surface with a minimal, read-only presentation of Shows in the trusted wrapper. Keep a useful browser fallback. Avoid duplicating the library in web storage or exposing private data to a public page. Present phone, tablet and TV wireframes, navigation and trade-offs for owner review first. No layout has been approved or shipped.

## What shipped

| Version | Behaviour to preserve |
| --- | --- |
| Family 4.4.1–4.4.4 | Native Shows and separate Netflix TV selector, clearer pending and unknown states, draft and focus recovery, account and socket isolation, fewer repeated reads, installed version in footer. [UX review](HALO_UX_REVIEW.md) · [engineering review](HALO_ENGINEERING_REVIEW.md). |
| Web 4.1 → 4.1.1 | Larger targets, focus and reduced motion, draft retention, HA readback and reconnect recovery. Kia Climate uses the same green selection as the other tabs. Blue keyboard focus is intentional. Last published web revision remains 4.1.1. |
| Halo 4.5.0 | One intended Android app using the signed Family identity. Separate original Halo storage is not transferred. Retain the old installation until acceptance and comparison of unique settings. |
| 4.5.1–4.5.2 | Paste full English share messages or share text directly from BBC iPlayer, Netflix, Prime Video and Disney+. Clean links, editable title suggestions, Android subject fallback and existing Prime GTI support. |
| 4.5.3–4.5.4 | Public preview artwork for eligible saves and existing tiles as displayed. No individual resaving. Preserve manual images, built-in defaults and explicit opt-outs. A reset to initials before 4.5.3 cannot be distinguished from missing artwork. Cache up to 80 disk images for 30 days, retry failures after five minutes on reopening. Downloads are excluded from exports. |
| 4.5.5 | Missing names use known IDs or public metadata. Existing and new shelves resolve eligible episode links without rewriting original URLs, history or artwork keys. Two BBC samples resolve offline. Other matches require a supported same-provider parent or a unique matching BBC programme slug. Netflix title IDs are retained without clip or tracking parameters. The established Prime season GTI is deliberately preserved. |

**Series** on a tile means Halo resolved a parent destination. While checking, a tap offers Cancel or Open original. Long press → Edit show → Open the original link keeps an exact shortcut. Missing or ambiguous metadata leaves the original destination. The provider chooses profile, resume position and playback. No guaranteed next episode. Cleaned public URLs can be requested while pasting or displaying the shelf even with artwork disabled. Up to 100 successful series mappings stay local. Keep private library data out of provider requests.

## Build evidence and safe update

- Android code 455, package `uk.homecinema.launcher.stable.family`. [Review build](https://github.com/mg10a/home-tv-launcher/actions/runs/52719089981), [isolated recovery](https://github.com/mg10a/home-tv-launcher/actions/runs/52719089984), [protected signing](https://github.com/mg10a/home-tv-launcher/actions/runs/52719315613) and [Android 15 upgrade and footer](https://github.com/mg10a/home-tv-launcher/actions/runs/52720258485) passed. [Signed ZIP artifact while retained](https://github.com/mg10a/home-tv-launcher/actions/runs/52719315613/artifacts/18227892321). APK SHA-256 `8d3b2b074178f8c5ac8e57ed849d86ca8b4817250ce8adb42374f6b4f3c8d0ec`.
- Emulator verified signed 4.5.4 → 4.5.5 replacement, signer, unchanged permissions, rotation, four share formats, known Netflix ID and artwork default after scrolling. The first checkbox assertion missed an off-screen control. The corrected test passed on the same APK. Synthetic tests covered name fallback, existing BBC destination, exact override and rejected matches. These checks do not prove live provider behaviour.
- Extract Halo-4.5.5-signed.zip and choose **Update** over the Family-lineage installation. Stop on conflict or unexpected fresh install. Do not clear storage, uninstall, downgrade or substitute debug builds. Optional private Shows export is unencrypted and excludes dashboard settings and sign-in. Compare original Halo settings before retirement.
- For future authorised updates bump both Android version fields, preserve the signer and use only release/halo-family for protected signing. Increment the visible Web revision and asset cache URLs on web releases. Verify both footer labels on reload and reopen. A repair needs a higher signed code. Run dashboard and recovery workflows, launcher version checks and `gradle -Pandroid.useAndroidX=true :app:testReleaseUnitTest :app:assembleRelease --no-daemon`. Never distribute intermediate artifacts.

## Physical checklist · 3 January 2027 onward

Record privately for each check the device, both versions, starting state, expected and actual outcome, and any timing. Only mark observed behaviour complete. Carry forward any S26 items already verified by the owner. Use disposable fixtures for writes, never trigger household commands for routine UI checks.

### Galaxy S26 · upgrade and end-to-end checks

- [ ] Verify Update, footer, cold open, reload, resume, HA connection, layout, photos, startup preference, viewer, assignments, Kids, hidden shows, order, Recent, manual artwork and settings. Compare any unique shortcuts or automations in the old installation.
- [ ] Swipe between Launcher, Smart Home and Organiser. Check reach, detail return, Back and restored position. Kia Overview, Climate, Controls and Readings should show one green selection. Inspect without waking the car. Reopen room charts and distinguish unavailable data from off.
- [ ] Calendar, shopping and tasks remain reachable. Check a cancelled draft, interrupted connection, reconnect and uncertain save readback. Check offline setup and Netflix selector dismissal without changing credentials. No stale state or duplicate submission.
- [ ] Shows → All and Manage. Check automatic artwork on old placeholders, retained overrides, disabled lookup, missing image fallback and retry. Cancel an edit, reopen the same shelf, check viewer filtering and Back.
- [ ] Try paste and Android Share for all four providers. Test URL-only Netflix with a known and unfamiliar ID, editable names, rapid replacement, cancellation, offline fallback, real artwork and actual local app handoff. Check the known Prime GTI still opens.
- [ ] Test an existing iPlayer episode and a newly shared episode, Series label, exact override, unknown link, early tap, profile-specific Continue Watching and return. Confirm the provider actually opens the intended page and the saved shortcut survives.

### Galaxy Tab A9+

- [ ] Repeat upgrade, retained data, footer and local provider checks. Rotate lists, rooms, Kia Climate, task drafts, Shows editor and share form. Check portrait and landscape with larger text, keyboard open and reduced motion. Look for clipping, doubled panels, lost drafts and focus.
- [ ] Check scrolling to artwork and exact-link options, setup, shelf return, TV selector dismissal, calendar and shopping. Check room and task freshness after sleep. Verify selected states, keyboard focus and screen reader labels where available.

### Chromecast 4K and LG TV

- [ ] Where installed, check footer and readability from the sofa, screen edges, D-pad focus and Back through Launcher, Smart Home, Organiser, Shows, Manage, Kia and setup. Check shelf restoration and local provider launches separately from remote commands.
- [ ] With the owner present and permission to interrupt viewing, test Netflix TV from awake, standby, cold start, profile picker and playback. Verify power-only, correct LG input, Chromecast wake, all configured positions, switch-only and assigned programme outcomes, PIN handling and independent LG fallback. Time wake, switching and title loading separately.
- [ ] Earlier standalone switching took 7.52 seconds excluding title loading. Separate wake and launch checks succeeded. Full cold-start acceptance remains open. Check pending, Back, hide and reopen, timeout and recovery. Inspect the TV before retrying. Hiding a dialog does not cancel a command.

## NOW Ireland · proposed experiment only

Use the **Ireland Big Sports** context. Both **Sky Sports Main Event** and **TNT Sports 1** are targets in NOW. [Irish membership information](https://www.nowtv.com/ie/membership/sports/watch-sports-extra). A stable direct channel link has not been verified. No NOW control was added in 4.5.5.

1. With the owner available, first inspect the Irish app for supported channel links or favourites. If unavailable, manually trace the shortest TV Guide path for each channel from cold launch, warm resume, existing playback and returning from another channel. Check whether focus and channel order persist across days.
2. Consider the existing Netflix TV pattern of Halo → private HA script → Chromecast remote commands. Keep NOW separate from the working Netflix script. Test with simulated replies first. Require explicit permission before live HA changes or TV operation. No Accessibility automation.
3. Proceed only from a repeatable starting state. Stop at unexpected screens, login, PIN or purchase prompts. Avoid blind repeated key sequences. Include duplicate protection, bounded waits, an unknown outcome and manual fallback. Confirm the actual channel and live picture on screen before reporting success.

## Other boundaries

The owner confirmed Eufy doorbell live view after authentication troubleshooting. The unsupported-device warning has no documented final identification here. If it persists, capture a current redacted warning before concluding anything. Preserve bridge configuration, stopped DEV backend, tokens, pairings and recordings. Keep VTech on its official shortcut. Samsung local profile automation remains paused. Other provider TV switching remains deferred outside the proposed NOW trial.
