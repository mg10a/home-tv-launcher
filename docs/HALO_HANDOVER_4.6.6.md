# Halo 4.6.6 / Web 4.2.7 · 31 December 2026

**Expected installed footer · Halo v4.6.6 · Web v4.2.7**. The browser shows Halo Web v4.2.7. A phone still running 4.6.5 can load the new web theme without the native TV return fix.

## Install the Family update

Extract `Halo-4.6.6-signed.zip` and open `Halo-4.6.6.apk` on the S26. Choose **Update**. If Android offers a new installation or a signature conflict, stop and check the package. Keep both the Family app data and the original Halo installation until settings have been compared. Reopen Launcher and check the footer.

The [approved source](https://github.com/mg10a/home-tv-launcher/commit/9f432375e556ab68f616a3a5a082edbed3e00aa1) was promoted to main and release/halo-family. Documentation follows on main. No workflow changes were promoted. Recheck both heads, their differences, live assets and build results next time. See the [previous release](HALO_HANDOVER_4.6.5.md), [engineering notes](HALO_HANDOVER_4.6.6_PREVIEW.md), [release instructions](../AGENTS.md) and [Family signing guide](HALO_FAMILY_SIGNING.md).

## Changes

- Native TV acknowledges the destination, keeps the outgoing layout visible while the dashboard prepares and releases the same 185 ms slide used between Smart Home and Organiser. New input or rotation interrupts the hold. A two-second watchdog prevents an indefinite wait. The code stores no screenshots.
- All six themes supply colours for controls, selections, focus, form fields and overlays across the dashboard, Organiser and native TV. Dense dialogs have a stronger tint. The short landscape calendar gives both weeks more space. Warning states, service logos and data series retain distinct colours. See [Golden Hour before and after](https://github.com/mg10a/home-tv-launcher/blob/6a8874ec651b8be90664ef4062e6ba93914e4c66/docs/golden-hour/README.md).

## Automated release checks

- [173 dashboard tests](https://github.com/mg10a/home-tv-launcher/actions/runs/53013529363), including installed and web version rendering, passed on main. [Recovery and interaction](https://github.com/mg10a/home-tv-launcher/actions/runs/53013529414), [remote navigation](https://github.com/mg10a/home-tv-launcher/actions/runs/53013529392), [calendar](https://github.com/mg10a/home-tv-launcher/actions/runs/53013529364), [device controls](https://github.com/mg10a/home-tv-launcher/actions/runs/53013529341) and [Android release assembly](https://github.com/mg10a/home-tv-launcher/actions/runs/53013529397) also passed. These checks do not constitute physical device acceptance.
- [Hosted Web 4.2.7](https://github.com/mg10a/home-tv-launcher/actions/runs/53013583044) matched the root, versioned launch URL and all 39 linked scripts and styles byte for byte. Four-tab navigation and footer visibility after reload passed at 695 × 324, 360 × 800, 800 × 1280, 1280 × 800, 960 × 540 and 1920 × 1080.
- [Family build and signing](https://github.com/mg10a/home-tv-launcher/actions/runs/53013532787) verified `uk.homecinema.launcher.stable.family`, versionCode 466, versionName 4.6.6 and one original signer. The ZIP digest matched the GitHub artifact and its only member matched the signed APK digest. Archive integrity, the bundled TV menu and twelve service logos were checked.

### SHA-256

```text
866dde84b1914d3b82a02ec46aa5d45c6761aeca5d96daedc059816e9da19a59  Halo-4.6.6-signed.zip
d3ed58c4b90ea7ebb2dd34e5351d4988ac455dbe9d49ae4ccc427e9ea524ce72  Halo-4.6.6.apk
dbf5df24546d400e2612755cc07925e83eaa2e73421e125fcac2468508003e9b  Family signing certificate
```

## Emulator evidence

The [Android 15 signed upgrade](https://github.com/mg10a/home-tv-launcher/actions/runs/53013768670) passed. The two packages had the same signer and permissions and verified under v2 and v3. A clean emulator installed 4.6.5 then updated to 4.6.6 in place. The combined footer was correct before and after rotation and after force-stop and relaunch. The run located Appearance, Favourites, two reorder controls, four streaming shortcuts and both shelves. Back returned from TV to Home. Both screens measured 1560 × 720 landscape. The TV → Smart Home → Family Organiser → Home path passed. No streams or Home Assistant commands were started.

The separate [offline debug timing check](https://github.com/mg10a/home-tv-launcher/actions/runs/53009893656) confirmed that TV remained covered until both destination callbacks. These checks do not establish frame smoothness or resolve the intermittent black launch on physical hardware.

## Physical acceptance pending

1. S26 landscape first. Confirm the footer, cold launches and resume. Test Home → TV → Smart Home and Smart Home → TV → Home with taps, swipes and Back. Compare both returns to Smart Home → Organiser. Look for an old page flash, delay, missed input or wrong direction. Repeat after rotation and with reduced motion.
2. Select Golden Hour. Inspect both calendar weeks, expanded calendar, tasks, meals, shopping, maps, birthdays, heating, Kia, history, settings and TV menus with real data. Test palette preview, Cancel and persistence on relaunch.
3. From 3 January 2027, check the Galaxy Tab A9+ in both orientations, followed by Chromecast 4K with LG TV for directional focus, paging, Back, contrast and legibility. Carry forward the [January checklist and NOW Ireland plan](HALO_HANDOVER_4.5.5.md). Keep Netflix TV unchanged.

No live TV actions or Home Assistant changes without explicit approval. Samsung automation remains paused. No Accessibility automation. Keep credentials, recordings, pairings and household information private. Obtain approval before further promotion. Never merge lab or gallery workflows. Classic remains available in Appearance. Code rollback requires a reviewed update using the Family key with a higher version code and a fresh web revision.
