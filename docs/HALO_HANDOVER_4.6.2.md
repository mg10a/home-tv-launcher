# Halo 4.6.2 / Web 4.2.2 · 30 December 2026

The release footer is **Halo v4.6.2 · Web v4.2.2**. Android versionCode 462 retains the existing Family package and key. Compare main and release/halo-family before editing. See the [previous release](HALO_HANDOVER_4.6.1.md) and [Family signing guide](HALO_FAMILY_SIGNING.md).

## Resume here · 31 December 2026

The four-screen design and both reviews are complete. The [4.6.0 appearance and rollback guide](HALO_HANDOVER_4.6.0.md) covers themes, two pins, automatic highlights, Classic and Shows-first. Earlier proposals and version numbers are historical. The [release instructions](../AGENTS.md) still apply. At this check, main and release/halo-family had identical application code. Only README and this handover differed. Recheck both heads, their diff, the hosted page and build results next time.

The signed update was supplied as `Halo-4.6.2-signed.zip`. Installation on household devices is unconfirmed. The screenshots that prompted this release predate it. Do not mark the fixes accepted based on those screenshots. Before asking for more tests, confirm the installed footer and what the owner has already checked on each device. Record browser and automated results, emulator evidence and physical results separately. Start with S26 landscape and compare Home and TV after rotation and after returning from playback. Verify saved programmes are visible beside Recent without scrolling at normal text size. Continue with the tablet and TV checklist below.

From 3 January 2027, separately explore NOW Ireland for Sky Sports Main Event and TNT Sports 1. Check supported links and favourites first. Follow the [TV Guide starting states and safeguards](HALO_HANDOVER_4.5.5.md) with the owner before considering a separate private remote sequence. Never change the working Netflix script for this experiment. No live TV operation or Home Assistant changes without explicit approval. No Accessibility automation. Samsung local profile automation remains paused.

Use anonymous fixtures and keep household details and screenshots out of public commits. No new release or deployment is authorised by this handover.

## What changed

- The S26 owner saw Android status and navigation bars return on TV, large Home and TV buttons, missing streaming logos and saved programmes below the fold. TV is a separate Android activity. It now shares the launcher’s bar policy at startup, on rotation and on focus return. Landscape touch phones use transient bars. Portrait keeps system navigation. Preserve cutout, keyboard and authentication handling.
- Four equal tabs with a slimmer visible background retain the full touch area. In short landscape the web rail uses 42 CSS pixels. Home actions and highlights use less space. Smart Home and Family Organiser share the revised navigation. The dashboard controls and integration logic are unchanged.
- TV restores the 12 launcher icons, packaged from the existing launcher favicon sources for offline use. The four favourites come first. Phone portrait shows the grid above programmes and landscape puts it at the side. Use Settings for local configuration. Netflix TV remains a separate living-room remote action.
- Native shelves page in place. Recent and All shows can appear together. The number of saved programmes per page varies with screen size. Page controls appear only for additional pages. A scroll container remains for accessibility text sizes and unusually small windows. Viewer selection, provider links, series routing, artwork and library storage are unchanged.

## Physical acceptance

No physical device or HA tests in this release. From 3 January 2027 first ask what the owner has tried. Check native TV on S26 with both navigation modes, transient bars, return from a streaming app, portrait and landscape, plus tablet rotation and Chromecast D-pad paging. Check all 12 logos, viewer, favourites, Recent and saved programmes together, App settings, Back and the footer. Use the [January checklist](HALO_HANDOVER_4.5.5.md) for settings, signed upgrade, Kia, organiser, setup and recovery, share text, live Netflix lookup, artwork, series and exact links, provider resume and Netflix TV cold start. Keep the original Halo until settings have been compared. Preserve existing restrictions on NOW, Samsung and live device actions.

Update Family in place. Do not clear storage. Appearance still offers Classic. For a code rollback restore reviewed sources and release with a higher Android version code and a fresh web revision.

## Verification

- [Promoted source](https://github.com/mg10a/home-tv-launcher/commit/d5585e7b9b62b4f9830fb15f5112dbd5d08aeef7). [Android tests](https://github.com/mg10a/home-tv-launcher/actions/runs/52848863710) passed after retrying a Maven fetch. [Native layout checks](https://github.com/mg10a/home-tv-launcher/actions/runs/52848872383) measured both orientations for phone, tablet and TV including 695 × 324 dp usable phone space. TV portrait is a synthetic constraint check only. Earlier visual inspection found partial rows losing artwork and a clipped filter. Rechecked after using equal column weights and compact filter widths. Tests include 12 decoded logos, single Recent item, multi-page saved fixtures and artwork height.
- [Browser checks](https://github.com/mg10a/home-tv-launcher/actions/runs/52849349633) cover 12 sizes. [Published page](https://github.com/mg10a/home-tv-launcher/actions/runs/52849494245) passed asset comparisons, footer, equal tabs, all destinations and reload at eight sizes. [Remote](https://github.com/mg10a/home-tv-launcher/actions/runs/52849349791) and [calendar](https://github.com/mg10a/home-tv-launcher/actions/runs/52849349589) suites passed.
- [Signing](https://github.com/mg10a/home-tv-launcher/actions/runs/52849346108) verified one existing Family signer. The downloaded ZIP contained only the signed APK and all 12 logos were present in its assets. SHA-256 values follow.

```
67747db833a50925ab18ba2a8f75846636c00ac676278bb8c48ffcb13a24f2c6  Halo-4.6.2.apk
ac7d07cf9702b57beccbc9a5bf2323b5749dea5bdbcfcfdc0aaa7fa3044c992d  Halo-4.6.2-signed.zip
```

## Emulator

The [offline signed upgrade](https://github.com/mg10a/home-tv-launcher/actions/runs/52849600402/job/163603605228) on Android 15 verified 4.6.1 to 4.6.2 in place, unchanged permission list, matching signer, rotation, four share formats and default artwork selection. The initial launch probe read the hierarchy before it was ready. The [portrait pass](https://github.com/mg10a/home-tv-launcher/actions/runs/52850646076/job/163607139658) verified footer, Appearance, TV, four named app shortcuts and Back. Its second launch returned no app nodes. An earlier rotation command between launches left Android in portrait, so do not count those attempts as landscape passes.

[Confirmed landscape on the same signed APK](https://github.com/mg10a/home-tv-launcher/actions/runs/52852232975) after waiting for the emulator launcher and rotating in the foreground. Android reported rotation 0 at 720 × 1560 and rotation 1 at 1560 × 720. Home and TV had identical 1560 × 720 bounds. The native tabs started 2 physical pixels from the top, with a left cutout inset. Appearance, app shortcuts, TV controls and Back passed. This is a disposable Android 15 phone emulator. No physical Samsung or Chromecast result is implied.

## Editor recovery review · 31 December 2026 · unpromoted

The owner has tried Halo on the S26 only. The installed footer and individual outcomes still need confirmation. Tablet and Chromecast access resumes 3 January. Keep physical checks open. No new emulator run, live TV operation or Home Assistant change in this review.

Review branch `review/halo-editor-recovery` keeps the production version labels. No release is approved. Before any hosted release increment the independent web revision, recheck cache references, rerun release checks and confirm the hosted footer after deployment. No Android source or signing changes. Preserve the original installation for the settings comparison.

The review assumes that household members frequently add tasks and personalise Home. Frequency is inferred from the controls, without usage tracking. The dashboard runs in both browsers and Halo. Native Shows, provider links and remote scripts are unchanged.

| Priority and risk | Observed on Web 4.2.2 | Review behaviour |
| --- | --- | --- |
| 1 · frequent task entry, potential lost edits | Add focused Close. Fields remained editable while a write was pending. | Add focuses Title. Reject whitespace. Freeze the submitted form and label the pending write and readback separately. Keep the draft on failure. Closing cannot cancel a sent request. Follow the task by ID when rows move. |
| 2 · occasional replacement, blocked save | Removing a favourite then switching panes left Save disabled without an explanation. | The footer names the remaining count and returns to an available choice. Keep the four-item order, cancellation and existing selection flow. |
| 3 · occasional local storage failure, hidden controls | Three failed attempts produced three messages. | Reuse one alert, retain selections and confirm only after storage succeeds. |

No new transition, pulse or scroll effect. Keep native modal navigation and immediate repeated input. Compare the [anonymous baseline](https://github.com/mg10a/home-tv-launcher/actions/runs/52898777697) with the [browser review](https://github.com/mg10a/home-tv-launcher/actions/runs/52899128433). At 695 × 324 the Home navigation remained 42 CSS pixels high. Check the keyboard and focus on real devices before treating these as hardware results.

For manual review on an isolated preview, switch from Favourites to Appearance with one slot open, follow the footer back and cancel. Check a failed pin save, then retry with storage restored. Add a disposable task using simulated replies, hold the request, reject it and check the draft before retrying. Rotate with the keyboard open. Check directional input and Back separately on TV. Keep household data out of fixtures and logs.

[Dashboard regression](https://github.com/mg10a/home-tv-launcher/actions/runs/52899128443) passed 173/173. Browser recovery covered held replies, no transient success on rejection, retry, keyboard focus after reordering identical task names, cancellation and reduced motion. The [Android build](https://github.com/mg10a/home-tv-launcher/actions/runs/52899000687) passed after retrying a Maven fetch. Signing was skipped. [Remote navigation](https://github.com/mg10a/home-tv-launcher/actions/runs/52899000743) passed. Those last two runs preceded the final web-only readback refinement. Local Chromium was missing, so browser evidence comes from Actions.
