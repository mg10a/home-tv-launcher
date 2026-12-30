# Halo 4.5.0 · 30 December 2026

> Historical snapshot. Start with the [4.5.5 handover and January device checklist](HALO_HANDOVER_4.5.5.md) for current versions, branch guidance and next steps.

One Android release, code 450. The signed Halo APK updates Family 4.4.4 (444) in place. It keeps `uk.homecinema.launcher.stable.family`, its certificate, launcher activity, WebView origin, permissions, preferences, library schema and provider links. No storage reset, new permission or data migration. The installed footer should read **Halo v4.5.0 · Web v4.1.1** when loading the current page. No web files changed in this consolidation.

## S26 acceptance first

1. Keep both existing installations. Optionally export the Family Shows library privately from Manage. The export is unencrypted and does not back up dashboard settings or sign-in.
2. Extract Halo-4.5.0-signed.zip. Open Halo-4.5.0.apk and choose Update. Stop if Android offers a new installation or a conflict. Do not uninstall or clear storage.
3. Two icons can temporarily say Halo. Identify the updated one by its footer or Android app info. Check viewer selection, Shows, Recent, artwork, startup choice, launcher layout, photos and HA connection. A provider can still expire a session. Verify Back, reopen and local shortcuts. The owner confirmed doorbell live view before consolidation.
4. The original Halo package has separate private storage. Compare any unique settings, shortcuts and automations before retiring it. Keep it through tablet and TV acceptance. No automatic transfer from another package. Use the [device checklist](HALO_HANDOVER_2026-12-30.md) with the new footer. Full Netflix TV cold start still needs physical confirmation.

## Release procedure

Compare main and release/halo-family first. Keep newer native work on the Android side and the latest hosted dashboard on the web side. Review on a short-lived branch. Run the Android release build, dashboard suite, Chromecast checks and isolated journey tests. The recovery workflow includes the UX and Netflix fixtures. Legacy Android preview artifacts are retired. For a new APK increase both Android version fields and follow [the protected signing guide](HALO_FAMILY_SIGNING.md). Only promote the reviewed commit to release/halo-family for signing. A push to main alone does not sign. Never distribute the intermediate unsigned artifact. Any repair after installation must retain the signer and use a higher version code.

The earlier [UX](HALO_UX_REVIEW.md) and [engineering](HALO_ENGINEERING_REVIEW.md) reports are historical. Reproduce current Android checks with `gradle -Pandroid.useAndroidX=true :app:testReleaseUnitTest :app:assembleRelease --no-daemon`. Use the current workflow for browser dependencies. Do not publish private diagnostics, real profiles or credentials.
