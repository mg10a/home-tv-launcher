# Halo Family 4.3.0 · 28 December 2026

This preview supersedes the 4.2.1 and 4.2.2 diagnostic instructions. Disable both old profile pickers in Android settings. Export the old Shows library before removing older previews. The new package cannot revoke an old package's permission. Production Halo, Halo Shows, the single hosted dashboard and Home Assistant do not need any changes.

## Entertainment

Open Shows, choose a viewer, and enter optional provider display names locally. In Manage, import an existing JSON library or choose to start the Family preview in Shows on cold launch. The Halo dashboard button returns to the existing launcher. All includes the selected viewer's own and shared programmes. Mine lists assigned titles. Family lists shared favourites. Kids is a manual category within visible shows, initially including PAW Patrol. Neither Kids nor viewer filtering enforces access restrictions. Manage sees every title. Keep parental controls and PINs in each service.

Recent remembers up to ten unique programme links per viewer on this device after Android accepts a direct launch. This does not establish playback, correct profile, successful resolution inside the provider or watch position. Hidden, removed and unassigned programmes are filtered out. Clear the current viewer's history in Manage. History and launch preference stay outside JSON exports. Private exports contain viewer names and images. Save them somewhere private.

The original three links, including the precise Prime UK Season 1 GTI, remain. Three original offline illustrations are bundled, not official cover images. A custom cover takes priority. Add a show from Android Share or paste a full provider link. Unrecognised short links may require a full programme URL. The service owns Continue Watching. Use provider selection for each account, especially for children.

## Provider review

No documented public Android intent was identified for setting a named streaming profile from a third-party launcher on phone, tablet or Google TV. No external screen control, access service, gesture injection, session extraction or undocumented provider calls are used.

- [Netflix](https://help.netflix.com/en/node/322532375336036) documents selection inside its apps. Samsung previously showed an active session or a chooser.
- [Prime Video](https://www.primevideo.com/help?nodeId=G5K5H8YYNEXNYEXH) documents Switch profiles. Samsung kept the existing profile. Its GTI identifies a programme only.
- [BBC iPlayer](https://play.google.com/store/apps/details?id=bbc.iplayer.android) showed its own account selection during Samsung testing. No supported skip parameter verified.
- [Disney+](https://help.disneyplus.com/en-GB/article/disneyplus-en-ae-profiles) remains optional and untested.
- [Samsung tablet users](https://www.samsung.com/us/support/answer/ANS10003303/) can isolate app sessions on supported tablets. They require manual Android user changes. [Google TV profiles](https://support.google.com/googletv/answer/10050564) personalise Google services. Do not assume a matching streaming profile is selected. A phone launch does not remotely control a TV.

## Signing and updates

Stable preview ID: uk.homecinema.launcher.stable.family. Version 430. Increase versionCode with every published update and keep the same package ID and certificate. Use the Family release variant only. Never install a debug build under the stable ID.

Certificate SHA-256: dbf5df24546d400e2612755cc07925e83eaa2e73421e125fcac2468508003e9b

The branch workflow runs the dashboard tests and Family release tests and emits Halo-Family-unsigned. It never receives the private signing key. Verify the source revision, workflow result and archive checksum. Sign on a trusted system with Android SDK Build Tools apksigner. Use the private PKCS12 key alias halo-family and password file stored separately by the owner. Never add either to the repository, a release, a build log or a public comment. The script below checks the certificate and refuses to deliver an unexpected signer.

```sh
bash scripts/sign-family.sh app-release-unsigned.apk "$PRIVATE_KEYSTORE" "$PASSWORD_FILE" Halo-Family-4.3.0.apk
```

A private backup of both parts is required for later updates. If the key is unavailable, stop before generating a different identity. See [Android signing guidance](https://developer.android.com/studio/publish/app-signing). Physical Samsung and TV testing remains separate from automated builds. No production merge or live service change is implied.

## Release verification

[Build 52374116225](https://github.com/mg10a/home-tv-launcher/actions/runs/52374116225) produced the unsigned release from 39341ca. Both the first build and the illustrated release verified with the pinned certificate and Android v2 and v3 signatures. The final archive contains one signed APK. Its SHA-256 is f5d0da1cfa3ceed0245d7d6c2b21d41f49b56a2810c00ca62da9d941a8470eb3. The installed update path still needs device confirmation at the next version.
