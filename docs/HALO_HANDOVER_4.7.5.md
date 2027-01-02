# Halo 4.7.5 (475) · Web 4.2.16 · 2 January 2027

Read [previous release](HALO_HANDOVER_4.7.4.md), [voice history](HALO_VOICE_CONTINUATION.md), [device checklist](HALO_HANDOVER_4.5.5.md), [signing](HALO_FAMILY_SIGNING.md) and [release rules](../AGENTS.md). Family updates use the existing package and signer. Extract the signed ZIP and choose Update. Stop if offered a fresh install or a signer conflict. Preserve the original installation.

## Voice and response time

A start request received a status-like answer. The earlier client already mapped “put the boost on” to the exact one-hour sentence. The live transcript, trigger selection, guard outcome and actual change remain unverified. No HA configuration change.

- Status reads the shared snapshot only. Require a known boost state, online gateway and a report aged 0–15 minutes. Uncertain data gives no conclusion. No Assist call, so this route cannot consume the automation cooldown. Other callers of the original HA status sentence can still affect it.
- Start and cancel retain the exact guarded HA sentences, verified Halo pipeline, isolated context and no replay. Use intent only and local speech for these replies. Show the HA explanation separately. Report the current sensor state without attributing a transition or duration to the request. The indicator may lag. Check before repeating. Never substitute raw climate services. If status-like replies persist, inspect the existing pipeline and automation trace privately with approval.
- History uses fresh current demand or an attribute-free seven-day history query. Only adjacent on to off observations count. Unknown or missing rows break continuity. This measures demand, not burner activity.
- Timing labels in milliseconds are held only in memory during the request. Mic measures tap to ready. Final measures speech end callback to submission. Setup covers pipeline lookup on a cache miss. HA covers request to intent or history reply. Voice covers reply to playback start callback, or submission to playback for a local response. Callbacks approximate perceived sound. Absent stages are omitted. Typed and spoken inputs share the same routes. No recording or analytics.
- Compare cold and warm typed and spoken read-only questions, offline English speech, captions, Stop, backgrounding, permission denial, resume, stale readings and reconnect. Check the version after rotation, reload and relaunch. Keep network conditions comparable. Physical timings, tablet and TV work remain open. No live control, camera or configuration tests without approval.

## Follow-up

Keep the shared WebView, themes, banner, streaming links, NOW Ireland investigation, separate Eufy paths and private screen boundaries. No speaker, wake word, Samsung profile or Accessibility changes. For a future sensor replacement, compare readings and timestamps in parallel before remapping room displays, history and pins. Check the integration type before using the Bluetooth refresh path. Treat learned IR as unconfirmed momentary actions, never assume state, never replay and keep any heat-capable action out of unattended control.

## Release evidence

- [Reviewed source](https://github.com/mg10a/home-tv-launcher/commit/6d5b800cb30ae1a45ba61a2ce839e5e56141b042) promoted to main and release/halo-family. Documentation follows on main. No workflow changes promoted.
- [Dashboard](https://github.com/mg10a/home-tv-launcher/actions/runs/53317140582) 210 passed and [focused browser](https://github.com/mg10a/home-tv-launcher/actions/runs/53317166681) 25 passed with overlap. [Android 15](https://github.com/mg10a/home-tv-launcher/actions/runs/53317163716) passed with simulated recognition and offline fixtures. No physical audio timing claim.
- [Main build](https://github.com/mg10a/home-tv-launcher/actions/runs/53317746570), [Family signing](https://github.com/mg10a/home-tv-launcher/actions/runs/53317742410), navigation, recovery, calendar and [hosted HTML plus 43 assets](https://github.com/mg10a/home-tv-launcher/actions/runs/53317761267) passed. Single signed APK, signer matched 4.7.4. Compared both digests and all 43 bundled assets.
- ZIP SHA-256 `9c9c90580dffc2bd0ea7219d5f5c2364c8a80cd4bece8677280b8de255139b4d`
- APK SHA-256 `2a96239bcb797f7a174804eeea1e4ce3a7bf7ef521a5f820c5a6c23bb4a9ddca`
