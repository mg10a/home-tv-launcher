# Halo 4.7.1 (471) landscape review · 2 January 2027

Review only. [Production](HALO_HANDOVER_4.7.0.md) remains 4.7.0 (470) with Web 4.2.12. Read [release instructions](../AGENTS.md), [signing](HALO_FAMILY_SIGNING.md) and the [device checklist](HALO_HANDOVER_4.5.5.md). The owner must approve promotion. Only release/halo-family may sign. Supply a verified signed ZIP after approval. Leave test workflows on their isolated branches.

## Physical observations

The owner reports persistent landscape jitter entering and leaving TV on S26 and a visible difference in both top bars. Startup, HA and Eufy appeared more reliable on a UK VPN route than on an Ireland route. This is an observation without a controlled comparison. Keep the previous diagnostics available. No new HA, camera or TV operations. No physical 471 result.

## Evidence and change

Home, Smart Home and Family Organiser share a WebView navigation bar. Home and the dashboard have separate information rows styled with the same CSS grid. FamilyActivity builds TV with Android buttons and TextClocks. The browser TV fallback does not exercise that activity.

- [Isolated Chromium](https://github.com/mg10a/home-tv-launcher/actions/runs/53222190112) measured 6 CSS px at each edge and 5 px gaps. At 780 × 360 the buttons occupy y=1–41 and the information row centres at y=67. At 1280 × 800 the buttons occupy y=3–54.
- [470 offline Android 15 baseline](https://github.com/mg10a/home-tv-launcher/actions/runs/53222107600) used a synthetic document, 1560 × 720 display at 320 dpi and a cutout. The first tab began at physical x=95 in WebView and x=89 in TV. Bottom edges were y=82 and y=84. The clock started within about one pixel. The native exit also cleared the underline before the web animation restarted it from TV.
- [Candidate source](https://github.com/mg10a/home-tv-launcher/commit/6c892bacc8bfdaf1700be9cca290758793277f41) matches landscape tab geometry on non-television windows at least 600 dp wide. It aligns typography, selected and inactive colours, glass treatment, weather and date tones and maintains the existing time column. The native gradient approximates CSS. The TV device label stays distinct.
- One 185 ms animation now drives content and underline. Only content moves horizontally. On exit, the selected button changes immediately while the marker stays at TV for the web slide. Replacing shelves cancels the previous animation. The native activity and WebView return cover remain. No additional connections, background renderer, screenshot cache or new permissions.
- Android only. No web assets or cache URLs changed. Preserve the current key, original installation, data, provider shortcuts, all six themes and both colour modes.

## Review verification

- [Release tests and assembly](https://github.com/mg10a/home-tv-launcher/actions/runs/53222556151) passed with 37 dashboard checks, Family package identity and version 471 / 4.7.1. Signing skipped. [Launcher and production tests](https://github.com/mg10a/home-tv-launcher/actions/runs/53222645564) passed 21/21 including clock rollover, wake, six themes and footer. Suites overlap.
- [First emulator check](https://github.com/mg10a/home-tv-launcher/actions/runs/53222437810) stopped on an invalid edge assertion. It assumed the app began at display x=0, ignoring the 83 px cutout inset. The measured native left edge was 95 px, matching the web edge. The corrected test compares the actual WebView bounds and keeps the 10 physical pixel gap and 80 pixel button height checks.

- [Final offline Android 15 debug run](https://github.com/mg10a/home-tv-launcher/actions/runs/53222595386) passed rotation to landscape, Back, four swipe directions, footer, shortcut presence and restart. Maximum rail edge difference was 1 physical pixel. All four entries finished at zero translation and the intended marker position. Return cover to visual callback took 587, 448, 788 and 235 ms. Runner load varies. These are readiness delays before the slide, with no demonstrated latency improvement or physical frame pacing result.

## Acceptance

Confirm Halo v4.7.1 · Web v4.2.12 after a future signed update. On S26 compare both directions of Home ↔ TV and TV ↔ Smart Home against Smart Home ↔ Family Organiser. Distinguish a pause before motion, dropped frames during motion and a jump after settling. Check fast reversals, Back, rotation, reduced motion, minute change, two weather lines and large text. Verify selected state, shelves and settings after returning. If pauses persist, trace activity launch, first layout, renderer readiness and presented frames separately. No physical speedup established.

Tablet and Chromecast/LG acceptance remains pending from 3 January. Keep NOW Ireland research separate from Netflix TV. No live actions without approval. Samsung automation remains paused and Accessibility automation stays off. For rollback before promotion leave this branch unmerged. After promotion use a higher signed Family version with the affected changes reverted on review.
