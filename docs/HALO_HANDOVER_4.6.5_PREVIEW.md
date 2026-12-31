> Archived preview. See the [promoted 4.6.5 release and verification](HALO_HANDOVER_4.6.5.md) for current status.

# Halo 4.6.5 and Web 4.2.6 · design preview · 31 December 2026

**Review only.** [Halo 4.6.4 and Web 4.2.5](HALO_HANDOVER_4.6.4.md) remain the installed-release baseline. No promotion or Family signing has been requested for this preview. Start with the [visual comparison](https://github.com/mg10a/home-tv-launcher/blob/cc2c80620b3b98fbdfbd2d72c63a7b95ed7b1d70/docs/glass/README.md) and [candidate diff](https://github.com/mg10a/home-tv-launcher/compare/486e64ee40354948ddc4169d491aa6ffd7d65c94...9983b72278176f4f0b7c76b761e50bdb6338835a).

## Design and behaviour

- Home, Smart Home and Organiser use palette-tinted translucent surfaces with static highlights. The Appearance and compact detail dialogs can blur the backdrop. Live media and scrolling card collections avoid blur. Alerts keep distinct warning colours. Native TV uses gradient drawables and keeps system dialogs native.
- The active tab gains a moving underline using the existing 185 ms timing on supported devices. Hit areas and labels stay anchored. Reduced motion bypasses movement. TV remote focus stays immediate.
- Hold an eligible highlight to open Pins. Edit pins is still visible. Drag selected pins and favourites or use move buttons. Save offers Undo, guarded against intervening storage changes. Priority alerts retain their positions. In short landscape the order sits beside the app choices.
- Manage shows supports a local drag grip and the previous menu. Moving and hiding a show offer Undo after a successful library save. A later edit invalidates Undo. Removal for all viewers still requires confirmation. No shared or live command is reversed automatically.
- Temporary status messages use a compact pill. Refresh photos has an explicit pending state and duplicate guard. No new live operations were added. Doorbell ring and vehicle charging animations are deferred until trustworthy event signals can be tested. Universal search is outside this pass.

## Evidence

- [173 dashboard checks](https://github.com/mg10a/home-tv-launcher/actions/runs/52985266774) and [recovery and browser journeys](https://github.com/mg10a/home-tv-launcher/actions/runs/52985266772) passed. Coverage includes tab reversals, reduced motion, highlight return, long press, pointer drag, move controls, storage failure, Undo and no success flash on failed requests. The first tab indicator exceeded its button bounds. The revised one passed. The 695 × 324 editor test checks that Favourites fits without vertical scrolling.
- [Android tests and release assembly](https://github.com/mg10a/home-tv-launcher/actions/runs/52984815702) passed on retry after a test dependency download failed. Includes moving, undoing and rejecting stale Undo. Subsequent changes were web and documentation only. [Remote navigation checks](https://github.com/mg10a/home-tv-launcher/actions/runs/52984616568) passed earlier in the preview. No signing workflow changed.
- [Visual fixture](https://github.com/mg10a/home-tv-launcher/actions/runs/52985262413) used isolated synthetic browser content. Keep the visual-check and gallery branches separate from release code. No new emulator or physical results. No measured improvement in startup time or frame rate is claimed.

## Next acceptance

1. Obtain approval before promotion. Recheck current heads, relevant diffs, [release instructions](../AGENTS.md) and [signing](HALO_FAMILY_SIGNING.md). Use only reviewed source and the protected Family signing branch. Verify hosted files, footer, package and signer. Supply the signed APK in a ZIP. Expected promoted footer is Halo v4.6.5 · Web v4.2.6.
2. S26 landscape first. Cold open repeatedly, resume, reverse tab swipes and check weather. Compare Golden Hour and Mint with bright photos. Hold a pin, reorder, cancel, save and undo. Try moving a test show and Undo. Keep the original installation while comparing settings.
3. From 3 January 2027, Tab A9+ rotation and Chromecast 4K with LG TV. Check focus contrast, remote move controls, Back and reduced motion. Record physical and emulator results separately. Carry forward the January checklist and NOW Ireland exploration in the previous handover. No live TV actions or Home Assistant changes without explicit approval. Keep Samsung automation paused. No Accessibility automation.
