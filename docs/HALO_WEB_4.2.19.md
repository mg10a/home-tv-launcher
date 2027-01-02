# Web 4.2.19 review · Halo Android 4.7.5 (475) · 2 January 2027

Continue from [Web 4.2.18](HALO_WEB_4.2.18.md). Follow the [release rules](../AGENTS.md) and [Family signing guide](HALO_FAMILY_SIGNING.md). This is a hosted dashboard update. Keep the installed APK, signing branch, HA configuration, bridge and mappings unchanged.

## Room controls

The previous working controls took extra steps. In this revision the light name, brightness slider and percentage share a row. The Fire section stays below the scrolling lights in the same room dialog as climate history. All room dialogs use the same compact lighting rows, including on/off lights and extra pages. Only Living Room shows fire controls.

Each available button sends immediately on one deliberate tap, including power toggle and heat on. There is no second panel or confirmation. Use within sight of the appliance. A sent request cannot establish physical power or heat state. Check the appliance if the outcome is unknown. The dashboard never retries. Buttons wait for the current connection's allowed actions and stay disabled while a command is pending and for two seconds after its response. Keep the existing administrator restriction and keep commands out of voice and automation.

## Checks

[Focused browser run](https://github.com/mg10a/home-tv-launcher/actions/runs/53324313176) passed 25 tests. The isolated fixture checked five viewport sizes, compact rows, unobstructed buttons, chart space, unavailable actions, stale data, all five single taps, the repeat lock and an unknown outcome. It uses simulated responses and cannot establish infrared reception. [Navigation](https://github.com/mg10a/home-tv-launcher/actions/runs/53324304394) and [recovery](https://github.com/mg10a/home-tv-launcher/actions/runs/53324304403) passed.

[Dashboard regression](https://github.com/mg10a/home-tv-launcher/actions/runs/53324304409) passed 212 tests including overlapping browser coverage. The [Android build](https://github.com/mg10a/home-tv-launcher/actions/runs/53324304408) passed with signing skipped.

After approval verify the hosted HTML, referenced assets and footer on reload. Physical acceptance of this layout is pending. Check scrolling, slider adjustment, chart visibility and remote focus on phone, tablet and TV without activating the fire. Keep live appliance testing separate.
