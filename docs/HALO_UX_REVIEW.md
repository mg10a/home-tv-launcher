# Halo UX review · 29 December 2026

This is an isolated review branch. It starts at Family 4.4.1 (013af4a), including the work from PR #19. At orientation, main 3c9e18e had one extra documentation commit. Keep its handovers when reconciling later. The signed branch remained at 405d806. The review version is 4.4.2 (442), unsigned. No dashboard deployment, signing, migration or household operation took place.

## Scope and priorities

I assumed frequent use of the launcher, task list and home controls, with higher consequences for remote playback and equipment commands. There is no usage telemetry behind that ranking. Measurements use anonymous Chrome fixtures. The findings about Android navigation and auth callback ordering also use source inspection.

| Priority and surface | Earlier friction | Change and evidence |
| --- | --- | --- |
| High · Netflix TV | Back closed the whole selector. A hidden request could finish without the viewer seeing its result. Pointer hover could show a second focus outline. | Back returns to the chosen card. The launcher shows waiting and unread result states. Reopening shows the result once. Only focus gets a ring. A rejected request in a double activation test made one write and showed no success, including after hide and reopen. |
| High · Family Organiser | A successful reread could erase a write error. Every list update replaced focused controls. | Show saving, accepted or unconfirmed status separately from reads. Keep drafts on failure. Preserve list position and matching controls, block repeats and ignore superseded reads. Refresh is a read only. |
| High · Smart Home | Background power checks led with the requested state. Panel rebuilds removed focus. | Separate reported state from requests and retain matching focused buttons. Existing power guards, late replies, explicit off, disconnect, brew confirmation and no-replay cases remain covered. |
| Frequent · Launcher | Compact navigation and entertainment controls had small hit areas. | Increase targets, keep the same panel order and use a stronger selected edge and keyboard outline. Keep the existing swipe and saved view. |
| Frequent · native Shows | Local titles and the remote selector were adjacent. Manage Back exited Shows. Rebuilding the shelf moved focus to a tab. | Label local playback, use flexible tab widths, restore the card by programme link when possible, retain a failed editor draft, and return from Manage to the same shelf. Robolectric checks Manage Back. Card restoration and app handoff still need hardware. |
| Recovery · setup | Opening setup could overwrite the auth outcome. TV offline recovery required leaving the flow. | Open setup before reporting the outcome. Add a direct setup action to the offline TV menu. Bound setup height and allow scrolling. Browser tests cover invalid input, Escape and focus return. The Family wrapper passes Back to the existing modal handler. |

Local launch acceptance cannot establish playback or select a streaming profile. Remote completion only confirms commands were sent. Check the TV for the actual profile, PIN or unexpected screens. A hidden or timed-out command can continue. No automatic replay. Provider links, private configuration, app identity and signing are unchanged.

## Before and after

CSS pixel heights from the [baseline run](https://github.com/mg10a/home-tv-launcher/actions/runs/52616710578) and the isolated review. The Family launcher buttons were injected into the real page using an anonymous stand-in for the Android bridge.

| Viewport | Navigation | Shows and Netflix TV |
| --- | --- | --- |
| 360 × 800 | 25 → 44 | 21 → 44 |
| 800 × 400 | 22 → 34 | 23 → 34 |
| 800 × 1280 | 25 → 44 | 21 → 44 |
| 1280 × 800 | 25 → 42 | 29 → 40 |
| 960 × 540 | 22 → 34 | 27 → 34 |
| 1920 × 1080 | 25 → 42 | 30 → 40 |

The 34 px short-window compromise leaves space for launcher content. The larger breakpoints model viewing distance. The 1280 × 800 browser uses a fine pointer. Motion is limited to direct press feedback and existing platform behaviours. Skip custom bounce, pulses, blur and masked reveals because repeated actions and live data updates should stay immediate. Reduced motion suppresses transitions and repeated CSS animation.

| Before | Review branch |
| --- | --- |
| ![Compact phone navigation](ux/before-nav.png) | ![Larger phone navigation](ux/after-nav.png) |
| ![Two outlines in the selector](ux/before-tv.png) | ![One focus outline on the primary action](ux/after-tv.png) |

These are Chrome crops of the navigation at 360 × 800 and a standalone anonymous Netflix TV selector at 1280 × 800. The latter uses a generic host to isolate the asset. The before and after runs use the same pointer action. Other tests load the selector into the full dashboard.

## Verification and limitations

- [Journey checks](https://github.com/mg10a/home-tv-launcher/actions/runs/52618023041) at cb8cf75 passed. A progress indicator had layout by the next animation frame at 9.2 ms in the phone fixture and 6.4 ms at 960 × 540. These are individual samples measured from synthetic activation to a frame callback. Physical display latency and Netflix duration remain unknown.
- The six viewport checks found no horizontal document overflow. A 1280 × 800 to 800 × 1280 resize retained Family Organiser and the expanded task dialog fit horizontally with enlarged button text. Offline coffee Details opened with touch, keyboard activation opened the card, and the Machine tab retained focus. Test coverage also includes a failed task save followed by a failed read, manual refresh without losing input, confirmed acceptance, an empty list and a failed TV operation without transient success. The separate selector suite exercised all four anonymous slots at widths 320, 800, 960 and 1920.
- [166 dashboard checks](https://github.com/mg10a/home-tv-launcher/actions/runs/52618022949) passed, as did [remote navigation](https://github.com/mg10a/home-tv-launcher/actions/runs/52618022961) and 35 local Node checks. The local browser binary was missing, so browser runs used Chrome on Actions. Earlier red runs exposed a coffee test coupled to old status text, two matching task buttons and an ambiguous coffee card centre click. Tests now check the new label, explicitly select the open task dialog, use the Details touch target and exercise keyboard activation separately. Treat arbitrary taps on the coffee tile as unverified. It also contains a distinct routine button.
- [Android build](https://github.com/mg10a/home-tv-launcher/actions/runs/52617778224) at 67bbcc4 passed with the same native sources. Tests covered Family release, existing launch contracts, package checks and the separate debug variants. Signing was skipped. The [follow-up build](https://github.com/mg10a/home-tv-launcher/actions/runs/52618022945) passed after the web changes. The APK normally loads the hosted dashboard. Installing it alone would not load the branch dashboard.
- The protected update path stays separate. Do not install an unsigned artifact as an update. No device-confirmed result was added by this review. A prior standalone switch and wake check do not verify a combined cold start. Physical TV distance, provider PIN handling, signed upgrade, IME, screen reader, system font scaling, large libraries and one-handed comfort still need hardware acceptance. The journey checks sample common interactions. They do not establish that every integration and every screen state works.

## Short acceptance sequence for a later isolated preview

1. On phone, open each screen and return. Open Netflix TV while offline, choose Connect, enter invalid input, then use Back. Confirm the launcher focus returns.
2. On tablet, open the test task list, rotate, edit an anonymous item, simulate a failed save and failed reread. Refresh and check the draft. Check Meals and Shopping remain reachable.
3. With the remote, open Shows, choose a shelf and enter Manage. Check import and export are discoverable without using either. Back should restore the shelf. Compare local title labelling with the living room selector.
4. In a simulated TV menu choose a profile, go Back once and check selection. Simulate a delayed rejection, hide and reopen. Check for one request and an uncertain result. Leave actual playback and power tests for a separately authorised hardware session.

## Handover for the next prompt

The relevant changes are in tv-remote.css, family-tasks.js, coffee-controls.js, ha-auth.js, FamilyActivity.java, MainActivity.java, netflix-tv.js and app/build.gradle. Test coverage lives in tests/halo-ux.py, tests/coffee-confirmation.test.mjs, FamilyJourneyTest.java and the branch-only workflow. Use this review branch for the next pass and reconcile any newer changes to main and Family first. The separate codebase review has not started. To discard this preview, leave the original branches in place. No household rollback is required.
