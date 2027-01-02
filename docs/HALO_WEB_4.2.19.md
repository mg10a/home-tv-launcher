# Web 4.2.19 production · Halo Android 4.7.5 (475) · 2 January 2027

Continue from [Web 4.2.18](HALO_WEB_4.2.18.md). Follow the [release rules](../AGENTS.md) and [Family signing guide](HALO_FAMILY_SIGNING.md). This is a hosted dashboard update. Keep the installed APK, signing branch, HA configuration, bridge and mappings unchanged.

## Room controls

The previous working controls took extra steps. In this revision the light name, brightness slider and percentage share a row. The Fire section stays below the scrolling lights in the same room dialog as climate history. All room dialogs use the same compact lighting rows, including on/off lights and extra pages. Only Living Room shows fire controls.

Each available button sends immediately on one deliberate tap, including power toggle and heat on. There is no second panel or confirmation. Use within sight of the appliance. A sent request cannot establish physical power or heat state. Check the appliance if the outcome is unknown. The dashboard never retries. Buttons wait for the current connection's allowed actions and stay disabled while a command is pending and for two seconds after its response. Keep the existing administrator restriction and keep commands out of voice and automation.

## Deployment and verification

[Promoted source](https://github.com/mg10a/home-tv-launcher/commit/f7d599bbe1c1a868334ba8c93decc77320437838) passed the [25 focused Chromium tests](https://github.com/mg10a/home-tv-launcher/actions/runs/53325606436) and [212 dashboard tests on main](https://github.com/mg10a/home-tv-launcher/actions/runs/53325798342) with overlapping coverage. The synthetic room fixtures checked all seven configured rooms, dimmable and on/off rows, pagination, chart space, five direct actions, stale data, unavailable mappings, duplicate suppression and uncertain outcomes. No live appliance commands were issued.

[Hosted verification](https://github.com/mg10a/home-tv-launcher/actions/runs/53325816835) matched the HTML, Web 4.2.19 footer and 43 versioned assets byte for byte. Navigation, recovery, device dashboard and calendar checks passed. The [review Android build](https://github.com/mg10a/home-tv-launcher/actions/runs/53325596212) passed. The [main build](https://github.com/mg10a/home-tv-launcher/actions/runs/53325798229) passed on an unchanged retry after a Maven dependency download failure. No new Family release.

## Physical acceptance

The previous fire controls were reported working. The revised layout still needs physical checks on phone, tablet and TV. Check the footer after relaunch, lighting alignment, scrolling, slider adjustment, graph visibility and remote focus. Keep live fire testing separate. The IR bridge reports request acceptance only.
