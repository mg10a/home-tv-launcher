# Halo 4.7.1 · TV navigation investigation · 2 January 2027

Review only. [Release handover](HALO_HANDOVER_4.7.1.md) still applies. Android 471 and Web 4.2.12 unchanged. Keep the study workflow off production branches.

## Physical evidence

On a landscape Home → TV → Smart Home swipe, Smart Home is already selected above TV content at 1.067 s. Home, including its body, appears at 1.167 s. Smart Home is visible at 1.183 s. This is one observed flash. The recording cannot identify the Android compositor event. Retest the reverse path separately.

## Why the previous page is available

- In home-screens.js, navigateHome exits at haloLaunchTv before changing active, data-home-screen or aria-pressed. The WebView retains whichever page launched TV. Internally launcher means Home and home means Smart Home.
- halo-home.js calls AndroidLauncher.tvPage. MainActivity.startTv opens FamilyActivity. TvPage.go selects the destination on the native rail and finishes. MainActivity.returnFromTv tries to draw a temporary cover using a weak reference and matching view dimensions while haloReturn changes the DOM and the renderer catches up. This cannot guarantee that a previous window frame never reaches the display. The JS animation itself starts at TV.
- Distinguish content flashing from small layout mismatches. Longer delays or more styling changes cannot eliminate the window switch.

## Proposed reversible implementation

1. Put a capability-gated TV panel inside the current dashboard document. Use one navigation bar and one persistent clock, date and weather group outside the animated content. Vary only the left contextual controls. Commit selection once per gesture and cancel superseded animations. Keep the current HA connection. Do not start an activity, reload the page or wait for library I/O on a swipe.
2. Keep FamilyLibrary, preferences, provider routing, artwork cache and edits on Android. Expose only the visible page of display data over an origin-restricted main-frame channel with short-lived item handles. Reject stale requests after viewer or library changes. Keep raw links, credentials and full profile records out of the DOM. Read off the UI thread, reserve artwork space, cancel stale results and refresh on changes or return from a provider. No polling.
3. Preserve viewer selection, Recent entry from Home, All/Mine/Family/Kids/Recent, independent shelf pagination and focus. Keep Add Show, Manage, reorder, undo, profiles, share, import/export and artwork editing native. Return to the same TV shelf. Preserve app order, bundled logos, web/app preferences, install guides, all shortcuts and Netflix TV. Update showsFirst, haloRemoteReturn, launchSettings close, Back and Escape together to prevent a second TV launch.
4. Retain native TV as rollback, including for unsupported builds. Leave Classic and browser-only behaviour intact. Require isolated Android tests for offline launch, rotation, process restore, remote focus and Back, rapid reversals, theme variants, reduced motion and large libraries. Compare frame captures and frame timing on identical emulator configurations. Test with fake providers and a single fake HA session. Physical S26, tablet and Chromecast acceptance remain separate. No release until parity and approval.

## Automated evidence

[Isolated Chrome run](https://github.com/mg10a/home-tv-launcher/actions/runs/53226049117) on [test code](https://github.com/mg10a/home-tv-launcher/blob/84cdfef538efa462c9eb81ac3997740991c20656/tests/tv-navigation-study.cjs) passed at 780×360, 890×412, 1280×800 and 960×540. The native stub left Home selected underneath on forward entry and Smart Home underneath on reverse entry. Bypassing the launch in the test only exercised the existing web fallback. Across 32 synthetic transitions and 364 animation-frame samples the same visible button nodes stayed mounted, with the expected selection and body state. These are DOM checks. They do not measure presented frames, Android WebView performance or saved-show functionality. No new emulator or physical build was tested.
