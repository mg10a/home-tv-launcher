# Halo 4.7.4 (474) · Web 4.2.15 · 2 January 2027

Approved production update. [Promoted source](https://github.com/mg10a/home-tv-launcher/commit/0155ff62990d0c9d29e1d1050ee268a8e81bd8c1) on main and release/halo-family. Documentation follows on main. Read the [Phase 5 review and acceptance plan](HALO_HANDOVER_4.7.4_PREVIEW.md), [prior release](HALO_HANDOVER_4.7.3.md), [release instructions](../AGENTS.md), [signing guide](HALO_FAMILY_SIGNING.md) and [device checklist](HALO_HANDOVER_4.5.5.md).

Extract Halo-4.7.4-signed.zip. Open Halo-4.7.4.apk and choose Update. Stop on a fresh install or signer conflict. Retain the original installation for settings comparison. Relaunch and verify **Halo v4.7.4 · Web v4.2.15**. The browser shows Halo Web v4.2.15.

Tap once to speak. Recognition sends the final request automatically. General requests may reach OpenAI. Tap again to stop listening or speaking. Stopping playback cannot undo a submitted request. No wake service. Heating uses existing guarded phrases and bounded history. TV playback and the private doorbell viewer require an additional tap. No new speaker integration or HA configuration change.

## Production verification

- [Family build and signing](https://github.com/mg10a/home-tv-launcher/actions/runs/53309093676) passed. One APK, version 474, uk.homecinema.launcher.stable.family. One signer matched 4.7.3 and the original workflow pin. Checked the ZIP digest against Actions and the APK digest against the signing job.
- ZIP SHA-256 `ccd3063e3b11988c1ea5bd6e26db326c6612fba31a648b4c040f9ceb3165b436`
- APK SHA-256 `506f6fcb15a62b28e8d8b7eb0a981bc3b5066615d5405dbacfd5d0687c3ea7b0`
- [Public dashboard](https://github.com/mg10a/home-tv-launcher/actions/runs/53309133796) matched the promoted HTML and 43 versioned assets. All 43 also matched the signed APK. Dashboard, navigation, calendar and recovery checks passed.
- [Main Android build](https://github.com/mg10a/home-tv-launcher/actions/runs/53309095701) hit a Robolectric Maven fetch error on its first attempt. The unchanged retry passed.

## Voice continuation

Read [Halo Voice phases 1–5, acceptance queue and Echo feasibility](HALO_VOICE_CONTINUATION.md) before further work. Start with device feedback. The app-specific routes and confirmation taps are not inherited by shared speakers.

## Physical acceptance pending

S26, Tab A9+ and Chromecast/LG checks remain separate from emulator results. Verify the mic, spoken replies, visible version, reconnection, offline handling and remote navigation. Preserve the existing one-hour safeguards, calendar and camera privacy, paused Samsung automation, NOW Ireland investigation and Netflix shortcuts. No live TV, heating, camera or HA changes without explicit approval. Use review branches and obtain approval before another release.
