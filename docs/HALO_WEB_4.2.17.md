# Web 4.2.17 · 2 January 2027

Web-only deployment on [main](https://github.com/mg10a/home-tv-launcher/commit/030b539ee9e8fe1941c5a9cfe356785687f37d7c). The installed Family app remains [Halo 4.7.5 (475)](HALO_HANDOVER_4.7.5.md). Read [voice continuation](HALO_VOICE_CONTINUATION.md), [release rules](../AGENTS.md) and [Family signing](HALO_FAMILY_SIGNING.md). Do not deliver another APK for this change.

The living room summary, room details and comparison history use a single room-labelled Hub 2 temperature and humidity pair. Resolution runs once per HA snapshot. If a Hub 2 channel is missing, show a gap rather than mixing readings. Ambiguous pairs return no readings. If neither channel exists, the original room mapping remains as a compatibility fallback. Reassign the old meter's identifiers when physically relocating it so that fallback cannot point into the wrong room. Preserve recorder history. Check readings after a reconnect and reopen. Bluetooth refresh eligibility remains limited to the existing integration.

[Dashboard](https://github.com/mg10a/home-tv-launcher/actions/runs/53318545124) passed 211 tests on the review branch. [Hosted verification](https://github.com/mg10a/home-tv-launcher/actions/runs/53319118218) matched public HTML and all 43 versioned assets. Physical acceptance on installed devices remains open. No new remote commands or heating changes shipped here.

## Subsequent review only

Keep any newer UI work on its own review branch until approved. A thermostat's periodic cloud poll can read an old report. Preserve all start guards, including freshness, and never queue a boost after a diagnostic refresh. Test with synthetic data. For learned IR, require deliberate local confirmation, no automatic retries and no inferred power state. Check server-side support independently of the app. Keep household details, secrets and traces outside Git.

The [main Android verification](https://github.com/mg10a/home-tv-launcher/actions/runs/53319109854) hit a Robolectric Maven dependency fetch error and passed on unchanged retry. No signing workflow changes.
