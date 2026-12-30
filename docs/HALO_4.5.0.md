# Halo 4.5.0 · 30 December 2026

> Historical snapshot. Start with the [4.5.5 handover and January device checklist](HALO_HANDOVER_4.5.5.md) for current versions, branch guidance and next steps.

## 4.5.5 · Open the series

Halo v4.5.5 · Web v4.1.1. Saved shows and new shares use the same resolver as tiles appear. No editing or migration. The saved URL stays the artwork, history and backup key. Long press → Edit show → Open the original link keeps an exact shortcut. The provider controls resume and profiles.

Two known BBC episode IDs resolve offline. Other eligible episode links use an explicit same-service partOfSeries URL or a unique matching programme slug on the BBC episode page. Netflix title pages retain the title ID, dropping clip and tracking parameters. Existing known Prime season GTI stays intact. Unsupported or ambiguous links retain their original target. The Series label indicates a resolved parent. Custom names are preserved in storage.

When the shared message has no name, Halo checks bundled titles then public page metadata. This can contact the provider during paste or share. Series checks can also contact the provider on shelf display independently of artwork. Only cleaned links are sent. Up to 100 successful series mappings stay on device, separate from exports. Failed requests can retry after five minutes. Verify with a real UK profile, exact-link override, missing metadata and offline launch. No guarantee of automatic playback or a specific episode.

## 4.5.4 · Existing Shows artwork

Halo v4.5.4 · Web v4.1.1. Open Shows → All. Older tiles with only initials now request public previews in the background when displayed. Manage displays the full library across viewers. No editing, resaving or library migration. Custom pictures, bundled covers and explicit opt-outs are preserved. An explicit opt-in still allows a preview over a bundled cover. Before 4.5.3 there was no recorded opt-out, so a reset to initials from that period also qualifies.

The same provider requests and private cache limits described below apply. If offline or a provider has no usable preview, the tile remains usable. Reopen Shows after five minutes to retry. Check an older placeholder, a manual cover and a disabled tile after updating. Verify stored preferences and launch targets remain unchanged.

## 4.5.3 · Automatic Shows artwork

Halo v4.5.3 · Web v4.1.1. Save a supported programme with Find artwork checked. For an older show without artwork, edit and save it once. Existing manual images take precedence. Restore default cover turns lookup off until selected again. Missing or unavailable images leave the original tile intact. No key, account or new permission is required.

Only a cleaned programme URL and public image requests go to provider sites and their image hosts. The provider may see the requested programme and device IP. No title search, custom names, original share text or household data. Downloaded images are disposable local cache files, excluded from library exports. The per-show preference travels with the library. Images can be fetched again when reopening Shows. Two workers, 80 cached files, 30-day disk freshness and a five-minute in-process failure cooldown. Check offline saves, overrides and actual provider coverage on a phone. Public previews vary by title, region and provider.

## 4.5.2 · Shows share text

Halo v4.5.2 · Web v4.1.1. Paste the complete English Netflix, Prime Video, Disney+ or iPlayer message in the link field, or share plain text directly. Review the suggested name and clean link before saving. Keep a custom name. Android share subject or title can supply a missing name. With an ID-only link and no title, enter the name manually. Parsing stays on device. No redirect lookup, provider metadata service or account access. Prime still needs a supported GTI link. Test app handoff separately on hardware.

## 4.5.1 · iPlayer share update

Expected footer **Halo v4.5.1 · Web v4.1.1**. Android code 451 updates 450 using the same signed identity. Paste the complete BBC share message into the link field in + Show, or share plain text directly to Halo. A recognised BBC episode address gets HTTPS and the editor suggests an editable title from the BBC prefix when blank. Check the programme and press Save. Keep an existing title, artwork and viewer selections. Test a bare BBC episode link, a complete message, cancellation and opening the saved show on a device. No web or provider changes.

## 4.5.0 baseline

One Android release, code 450. The signed Halo APK updates Family 4.4.4 (444) in place. It keeps `uk.homecinema.launcher.stable.family`, its certificate, launcher activity, WebView origin, permissions, preferences, library schema and provider links. No storage reset, new permission or data migration. The installed footer should read **Halo v4.5.0 · Web v4.1.1** when loading the current page. No web files changed in this consolidation.

## S26 acceptance first

1. Keep both existing installations. Optionally export the Family Shows library privately from Manage. The export is unencrypted and does not back up dashboard settings or sign-in.
2. Extract Halo-4.5.0-signed.zip. Open Halo-4.5.0.apk and choose Update. Stop if Android offers a new installation or a conflict. Do not uninstall or clear storage.
3. Two icons can temporarily say Halo. Identify the updated one by its footer or Android app info. Check viewer selection, Shows, Recent, artwork, startup choice, launcher layout, photos and HA connection. A provider can still expire a session. Verify Back, reopen and local shortcuts. The owner confirmed doorbell live view before consolidation.
4. The original Halo package has separate private storage. Compare any unique settings, shortcuts and automations before retiring it. Keep it through tablet and TV acceptance. No automatic transfer from another package. Use the [device checklist](HALO_HANDOVER_2026-12-30.md) with the new footer. Full Netflix TV cold start still needs physical confirmation.

## Release procedure

Compare main and release/halo-family first. Keep newer native work on the Android side and the latest hosted dashboard on the web side. Review on a short-lived branch. Run the Android release build, dashboard suite, Chromecast checks and isolated journey tests. The recovery workflow includes the UX and Netflix fixtures. Legacy Android preview artifacts are retired. For a new APK increase both Android version fields and follow [the protected signing guide](HALO_FAMILY_SIGNING.md). Only promote the reviewed commit to release/halo-family for signing. A push to main alone does not sign. Never distribute the intermediate unsigned artifact. Any repair after installation must retain the signer and use a higher version code.

The earlier [UX](HALO_UX_REVIEW.md) and [engineering](HALO_ENGINEERING_REVIEW.md) reports are historical. Reproduce current Android checks with `gradle -Pandroid.useAndroidX=true :app:testReleaseUnitTest :app:assembleRelease --no-daemon`. Use the current workflow for browser dependencies. Do not publish private diagnostics, real profiles or credentials.
