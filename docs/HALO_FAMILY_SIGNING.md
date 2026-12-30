# Halo Family automatic signing

Only promote reviewed source to release/halo-family. This is the signing trust boundary. Anyone able to change the workflow on this branch could misuse the key. Restrict write access accordingly. The environment allows only this exact branch. No tags, PR jobs or development builds need signing credentials.

A push matching the Android workflow paths triggers tests and an unsigned Family build. A fresh runner downloads only that run's unsigned artifact, checks the package and manifest, signs with the environment secrets and verifies the 4.3.0 signer before uploading Halo-VERSION-signed. No checkout or project code runs in the signing job. No releases or store publications are made. Never install the unsigned or debug artifacts as Family updates.

For each new version, increment versionCode and versionName in app/build.gradle, test the feature branch, review the workflow diff and promote the approved commit to the release branch. Preserve signing automation when merging future changes. Keep the existing private offline recovery files separate. The environment uses HALO_FAMILY_KEYSTORE_BASE64 and HALO_FAMILY_PASSWORD. Never print their values or put them in the repository. A failed signing check must stop delivery. Restore from the matching backup if necessary, never generate a replacement identity.

## Verify the visible version

Follow [AGENTS.md](../AGENTS.md) for every release. Starting with Family 4.4.4, the installed build supplies the launcher footer version automatically. For example, Family 4.4.4 loading the original hosted page displays **Halo Family v4.4.4 · Web v4.0**. From 4.5.0 the same Android identity is labelled Halo. See [the upgrade guide](HALO_4.5.0.md). Report the two revisions independently. Never change the website to claim that an older installed app has been upgraded.

Before promotion, run `node --test tests/launcher-version.test.cjs tests/production-launcher.test.cjs` with Playwright and Chromium installed. Run the Android release tests, compare the footer version with the manifest, and check the signed artifact and certificate. After installation, reopen Launcher and check the bottom label. Record any hardware checks that remain outstanding.
