[Next review · TV returns and theme coverage](HALO_HANDOVER_4.6.6_PREVIEW.md)

# Halo 4.6.5 / Web 4.2.6 · 31 December 2026

**Expected installed footer · Halo v4.6.5 · Web v4.2.6**. A browser displays Halo Web v4.2.6. The website updates independently. The older 4.6.4 installation can display Web 4.2.6 before the APK is updated.

## Update and continuity

Extract `Halo-4.6.5-signed.zip` and open `Halo-4.6.5.apk` on the S26. Choose **Update** for the Family installation. Stop if Android offers a separate install or reports a signature conflict. Keep app data, sign-ins, settings, recordings and the original Halo until its configuration has been compared. Reopen and check both numbers.

[Approved source](https://github.com/mg10a/home-tv-launcher/commit/710e625b437bca14c631769e601c16e6b3953742) was promoted to main and release/halo-family. Handover edits follow on main only. No signing workflow changed. Compare the heads and their differences, hosted source and builds before the next change. Read [release instructions](../AGENTS.md), [Family signing](HALO_FAMILY_SIGNING.md) and [previous handover](HALO_HANDOVER_4.6.4.md). Keep verification workflows and the gallery out of production. Future promotions need owner approval.

## What to try

- Theme-tinted translucent cards and dialogs with a restrained rim. Blur is limited to selected web dialogs. TV uses static gradients and keeps streaming logos clear. Tab indicators follow the existing slide timing, with reduced-motion support.
- Hold a pinnable Home highlight or select Edit pins. Use drag handles or move buttons, save and try Undo. In short landscape, Favourites puts the order beside all twelve choices. Pending photo refresh blocks duplicate submissions.
- TV → Manage offers a drag grip and the previous menu. Moving and hiding a show offer Undo after saving. Later edits invalidate stale Undo. Shared deletion still needs confirmation. No live command can be undone through these controls.
- [Browser comparisons](https://github.com/mg10a/home-tv-launcher/blob/cc2c80620b3b98fbdfbd2d72c63a7b95ed7b1d70/docs/glass/README.md) use synthetic data. See the [design notes](HALO_HANDOVER_4.6.5_PREVIEW.md). Doorbell and vehicle animations await reliable event signals. Search remains an idea.

## Automated checks

- [173 dashboard tests](https://github.com/mg10a/home-tv-launcher/actions/runs/52986350200) including installed-version rendering passed on main. [Remote focus](https://github.com/mg10a/home-tv-launcher/actions/runs/52986350369) and [calendar](https://github.com/mg10a/home-tv-launcher/actions/runs/52986350300) passed.
- [Hosted check](https://github.com/mg10a/home-tv-launcher/actions/runs/52986394377) matched both the root and versioned launch URL plus all 39 linked scripts and styles byte for byte. All four web tabs and footer visibility after reload passed at 695 × 324, 360 × 800, 800 × 1280, 1280 × 800, 960 × 540 and 1920 × 1080.
- [Isolated recovery and UX](https://github.com/mg10a/home-tv-launcher/actions/runs/52986350213) passed, covering rapid navigation, long press, reduced motion, drag and button reordering, preference recovery and failure feedback. [Main Android build](https://github.com/mg10a/home-tv-launcher/actions/runs/52986350228) passed.
- [Family signing and tests](https://github.com/mg10a/home-tv-launcher/actions/runs/52986353326) passed for `uk.homecinema.launcher.stable.family`, versionCode 465. Verified one original signer, ZIP digest against Actions and APK digest against signing output. The ZIP contains one APK, which includes all twelve streaming logos.

### SHA-256

```text
5ba05b1999b0063e7b3f092236dbc5b2bed59f3581fcd864ce4e457b1482e115  Halo-4.6.5-signed.zip
a4359845d60037f709e791945584e7f09dd623795a78a69dcce6a2ab57e20847  Halo-4.6.5.apk
dbf5df24546d400e2612755cc07925e83eaa2e73421e125fcac2468508003e9b  Family signing certificate
```

## Android 15 emulator

[Signed upgrade and navigation run](https://github.com/mg10a/home-tv-launcher/actions/runs/52986686468) passed. Both APKs passed v2 and v3 verification with the same single signing certificate and unchanged permissions. Installed 4.6.4 and updated to 4.6.5 in place. Verified the combined footer before and after rotation and after force-stop and relaunch. Opened Appearance and Favourites, found the Netflix and NOW move controls and cancelled. Verified four streaming shortcuts, both show shelves, Back to Home, equal 1560 × 720 Home and TV bounds, and the TV → Smart Home → Family Organiser → Home route. No external stream, physical TV or Home Assistant command was triggered.

## Physical acceptance pending

No physical results for this release yet. Do not infer frame rate, motion quality or black-screen resolution from browser or emulator checks. Record each device and version separately.

1. S26 landscape first. Verify both footer versions, repeated cold launches, resume, rotation, rapid swipes and reversals. Check time, full date and weather across all tabs. Confirm each Home highlight closes back to Home. Compare Golden Hour and Mint with bright photos, test focus and reduced motion. Reorder favourites and pins, cancel, save, undo and reopen. Check TV logos, shelves, settings and library. Use a test show for hide, move and Undo. Keep the original installation.
2. From 3 January 2027, Galaxy Tab A9+ portrait, landscape and rotation, followed by Chromecast 4K with LG TV. Verify D-pad focus, equivalent move buttons, Back, paging and legibility from a distance. Continue the [January checklist and NOW Ireland plan](HALO_HANDOVER_4.5.5.md) for Sky Sports Main Event and TNT Sports 1. Keep Netflix TV intact.
3. No live TV actions or Home Assistant changes without explicit approval. Keep Samsung profile automation paused. No Accessibility automation. Protect household details, credentials, pairings and recordings. Classic remains available in Appearance. A code rollback requires reviewed source, a higher Family version code with the same signer and a new web revision.
