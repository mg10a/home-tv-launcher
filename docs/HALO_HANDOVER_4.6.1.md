# Halo 4.6.1 / Web 4.2.1 · 30 December 2026

[Promoted code](https://github.com/mg10a/home-tv-launcher/commit/c55b00058eba2a494f465b80bd9d1d3821c752cf) on main and release/halo-family. Android 461 retains the Family application ID and signing identity. The combined footer reads **Halo v4.6.1 · Web v4.2.1**. See [4.6.0](HALO_HANDOVER_4.6.0.md) for the appearance settings, two-pin policy, Classic layout and privacy choices.

## Changes

- On the Galaxy S26 the owner reported overlapping Appearance actions and a landscape TV screen with a tablet label and clipped shelves. The fix separates scrollable settings from fixed tabs and actions. Short windows use a wider colour grid. Home and TV navigation use four equal cells, allowing one pixel for rounding.
- Native TV determines the device label independently of current window width. Short landscape windows get two columns of favourites, compact local and remote controls and shorter cards. The shelf measures available width after insets and rail layout. Portrait and wide tablet and television screens retain the existing navigation and artwork flow.
- No changes to the Family library schema, provider links, HA commands, authentication or polling. Do not copy household screenshots into the repository.

## Verification

- [Review Android tests](https://github.com/mg10a/home-tv-launcher/actions/runs/52841412518) and [native measurements](https://github.com/mg10a/home-tv-launcher/actions/runs/52841447588) use Robolectric native graphics. The six phone, tablet and television configurations cover both orientations. A 695 × 324 dp usable phone window had a 274 dp content area, 200 dp shortcuts and the first shelf ending at 246 dp. The four 40 dp tall buttons measured 168, 168, 168 and 169 dp at mdpi. Television portrait is a constraint test only.
- [Browser checks](https://github.com/mg10a/home-tv-launcher/actions/runs/52841706962) cover 12 window sizes, including the small usable phone window. They check navigation equality, appearance controls, pins, favourites, highlights, footer and browser TV. [Remote navigation](https://github.com/mg10a/home-tv-launcher/actions/runs/52841706920) and [footer and safe widths](https://github.com/mg10a/home-tv-launcher/actions/runs/52841448271) were checked separately.

- [Published dashboard checks](https://github.com/mg10a/home-tv-launcher/actions/runs/52841874514) verified hosted assets and navigation across eight sizes after deployment, including reloads.
- [Family signing](https://github.com/mg10a/home-tv-launcher/actions/runs/52841702933) passed after retrying a dependency fetch failure. The archive contains only Halo-4.6.1.apk. Verified SHA-256 values follow.

```
a70aab9e298b848767a04cfb1949fa139dec41a37a8ae2e63b0815ac887fe0e5  Halo-4.6.1.apk
b6084c64a774586eb6082130797ca06c3bafe9136ffd3dffe4d889afb8787810  Halo-4.6.1-signed.zip
```

## Android 15 emulator

The [signed launch job](https://github.com/mg10a/home-tv-launcher/actions/runs/52842518587/job/163579496871) installed 4.6.0 and updated in place to 4.6.1. On a clean phone profile in both orientations it found the combined footer, opened Appearance, found Ember Red, Northern Lights, Save and Cancel, cancelled, opened TV, checked the phone label, Manage, + Show, Recent and All shows, and returned Home with Back. Both APKs passed v2 and v3 verification with the same single Family certificate and matching permissions.

The separate offline share job initially stopped at the 4.6.0 dialog before updating. [Offline repeat](https://github.com/mg10a/home-tv-launcher/actions/runs/52843037276) used a fixed display size and waited for the dialog. It passed the install identity comparison, rotation, Netflix, iPlayer, Prime GTI and Disney+ share fixtures and the default artwork checkbox. It did not contact the providers or check live artwork retrieval.

## Device acceptance still open

Extract the signed ZIP and choose Update over Halo Family. Do not uninstall or clear storage. Keep the original Halo until unique settings are compared. Appearance offers Classic for the earlier layout. For a code rollback, use a reviewed web revert and a higher-code Family build signed by the same key.

From 3 January 2027, confirm what the owner has already tested before following the [physical checklist](HALO_HANDOVER_4.5.5.md). Check S26 landscape with system bars, rotate the tablet, and use the television D-pad and Back. Confirm equal tabs, all Appearance options, saved pins and favourites, readable Recent cards and correct local and remote targets. Keep signed upgrade, settings, footer, Kia, organiser, setup and recovery, share text, live Netflix name lookup and artwork, series and exact links, provider resume and full Netflix TV cold start separate from simulated results. No physical checks or HA actions were performed here. Retain the NOW Ireland and Samsung restrictions in the earlier handover.
