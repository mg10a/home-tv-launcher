[Review the unpromoted 4.6.5 glass preview](HALO_HANDOVER_4.6.5_PREVIEW.md)

# Halo 4.6.4 / Web 4.2.5 · 31 December 2026

**Expected installed footer · Halo v4.6.4 · Web v4.2.5**. A browser displays Halo Web v4.2.5. Android versionCode 464 uses the existing Family package `uk.homecinema.launcher.stable.family`. Updating the website alone cannot change the installed APK version.

## Release and installation

[Signed release source](https://github.com/mg10a/home-tv-launcher/commit/d850703a17dc00713b9013cf1923eb0a6be236d9) includes the approved startup, navigation and forecast work. Both main and release/halo-family were advanced to this commit. Handover edits follow on main only. Compare both heads, their diff, the live dashboard and build evidence before editing. See the [previous release](HALO_HANDOVER_4.6.3.md), [release instructions](../AGENTS.md) and [Family signing guide](HALO_FAMILY_SIGNING.md).

Extract `Halo-4.6.4-signed.zip` and open `Halo-4.6.4.apk`. Choose **Update** over the Family installation. If Android offers a fresh install when an update was expected or reports a signature conflict, stop and check the package. Do not clear storage, sign out, uninstall or remove the separate original Halo before comparing its settings and automations. Reopen and verify both footer numbers.

## What changed

- **Startup** · Native loading feedback replaces the empty black WebView. Retry appears after six seconds if the page is still pending, or earlier on a failed load. Retry is manual. A stopped dashboard renderer can be recreated. The web restore path no longer hides the whole body. These changes address plausible failure paths. The original intermittent Samsung issue has not been conclusively traced.
- **Navigation** · The header stays in place while content moves. TV uses the same 185 ms easing and direction as the web tabs. Reduced motion is respected. The old pre-draw veto has been removed. The swipe handler no longer suppresses every click for 400 ms. Native TV entry uses one renderer request, reuses packaged logos and avoids redundant library reads.
- **Weather** · Home mirrors the full date, time, forecast, rain chance and sun times from the dashboard when available. Native TV has a ticking clock and full date. Its weather is a snapshot from entry and expires after 30 minutes. A cold Shows-first launch may have no forecast until the dashboard has loaded. Forecast text is kept out of saved viewer preferences.

## Physical acceptance · S26 first

The owner confirmed the previous 4.6.3 / 4.2.4 footer and reported occasional black launches, uneven transitions and inconsistent headers. Those observations predate this update. No physical 4.6.4 results have been recorded. Ask what has already been tested before repeating any checks.

1. On the S26 verify Update and retained settings. Repeat cold launches and warm resumes in landscape. If startup stalls, record whether the Halo panel or Retry appears and whether a single retry succeeds. Note timing and the starting screen without sharing household data.
2. Swipe Home → TV → Smart Home → Family Organiser and back. Reverse quickly and tap a tab immediately after swiping. Check for flashes, delayed or missed taps, wrong direction and keyboard or system bar issues. Rotate and return from playback. Check the header, all 12 logos and both shelves without vertical scrolling at standard size.
3. Check Home highlights, focus on dismissal, palette coverage on Kia and sensor history, task recovery and settings comparison. From 3 January 2027 continue Galaxy Tab A9+ rotation and Chromecast 4K with LG TV focus, paging and Back. Use the [full January checklist and NOW Ireland safeguards](HALO_HANDOVER_4.5.5.md). Record physical, emulator and automated evidence separately.

Keep Netflix TV unchanged while exploring NOW Ireland links and favourites for Sky Sports Main Event and TNT Sports 1. No live TV actions or Home Assistant changes without explicit approval. Samsung automation stays paused. No Accessibility automation. Keep credentials, recordings, camera pairings and household details private. Obtain approval for any further promotion. For rollback, Classic remains available in Appearance. Code rollback requires reviewed sources, a higher Android version code signed by the Family key and a fresh web revision.

## Verification

- **Release candidate** · [Android build and tests](https://github.com/mg10a/home-tv-launcher/actions/runs/52934823803), [173 dashboard tests](https://github.com/mg10a/home-tv-launcher/actions/runs/52934823791), [recovery and layout](https://github.com/mg10a/home-tv-launcher/actions/runs/52934823807) and [remote navigation](https://github.com/mg10a/home-tv-launcher/actions/runs/52934823806) passed. Browser fixtures checked delayed restoration, rapid reversals, immediate selection and forecast mirroring. Android tests cover retry, preserved preferences and six measured windows.
- **Separate preview evidence** · The [isolated Android 15 test](https://github.com/mg10a/home-tv-launcher/actions/runs/52932476623) deliberately served an empty first response. Retry opened the bundled test dashboard. That was a disposable debug build with local fixtures. Never install or promote the test workflow or debug artifact.
- **Live dashboard** · [Hosted verification](https://github.com/mg10a/home-tv-launcher/actions/runs/52935020838) matched the root, versioned launch URL and 39 referenced scripts and styles to the promoted source. Four-tab navigation and footer after reload passed at 695 × 324, 360 × 800, 800 × 1280, 1280 × 800, 960 × 540 and 1920 × 1080. The [main Android build](https://github.com/mg10a/home-tv-launcher/actions/runs/52935014855) and [calendar checks](https://github.com/mg10a/home-tv-launcher/actions/runs/52935014857) also passed.
- **Signing** · The first [release job](https://github.com/mg10a/home-tv-launcher/actions/runs/52934991002) stalled during testing. The [only subsequent source change](https://github.com/mg10a/home-tv-launcher/compare/acad7988607b88e905bb0229bc3abe132d4d62e6...d850703a17dc00713b9013cf1923eb0a6be236d9) added a footer test. No production code, resources or workflow changed. Use [Family signing run 52935967995](https://github.com/mg10a/home-tv-launcher/actions/runs/52935967995) as the authoritative artifact. It passed the Android tests, package and single original certificate checks. The ZIP matched the artifact digest. It contains only the APK, which matched the signing log and includes all 12 logos.

### SHA-256

```text
1865c35be08d6acfc2437692dec09bfe262d4953f17794f7c3da219353fd9e89  Halo-4.6.4.apk
6f00da8c14c22de5345386c217d456242788c884e4994836251cad852d65daae  Halo-4.6.4-signed.zip
```

## Signed Android 15 emulator

[Signed upgrade and navigation](https://github.com/mg10a/home-tv-launcher/actions/runs/52936195808) passed. The two APKs matched their hashes and original single signer, passed v2 and v3 verification and had identical declared permissions. A clean emulator installed 4.6.3 then updated to 4.6.4 in place. The installed footer matched before and after rotation. Both Home and TV occupied 1560 × 720 landscape. The run located Appearance, four named streaming shortcuts, Recent and All shows. Back returned to Home. A second sequence tapped through TV, Smart Home and Organiser to Home and rechecked the footer. Animations were enabled. These results establish navigation destinations, not motion quality or reliability on the physical S26. No live TV or Home Assistant actions were taken.
