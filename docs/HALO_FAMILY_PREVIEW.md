> Historical 4.2.0 notes. For the current release and signing procedure see [4.3.0](HALO_FAMILY_4.3.0.md).

# Halo Family 4.2.0 preview

This branch includes the tested PR #19 source and the 28 December handover on main. Keep both older installed apps. Use the **Halo-Family-4.2.0-APK** artifact only. Package uk.homecinema.launcher.family has independent WebView and native storage. The single hosted dashboard stays unchanged.

## Profiles and device limits

The viewer button beside Shows sets a local viewer. Enter display names only. The Halo name appears on the trusted home page. Provider names stay in native storage. Everyone shows shared favourites only. A viewer sees those plus their own. Manage sees all entries. These are filters, never parental controls. Use provider PINs and restrictions. The app never reads sessions, simulates taps, enters PINs or claims to know which profile is active.

| App | Android phone / tablet | Google TV |
| --- | --- | --- |
| [Netflix](https://help.netflix.com/en/node/322532375336036) | 4.1.7 opened PAW Patrol with the active profile. Switch in My Netflix. | Try the TV package, switch via the profile icon in the TV menu. |
| [Prime Video](https://www.primevideo.com/help?nodeId=G8DVZYELKS6BAWKS) | Season 1 GTI worked on Samsung. Use Prime's own profile controls. | Try the living room package. Profile support varies by device. |
| BBC iPlayer | Monarch opened after the user chose an account. Keep the picker. | Try installed iPlayer handlers then service launch. Account prompt and link support unverified. |
| [Disney+](https://help.disneyplus.com/en-GB/article/disneyplus-en-cz-profiles) | Try full programme links. Profile icon is in the app. | Try the installed Disney+ package. Check the profile in the side menu. |

No documented public intent identified for a third-party launcher to set a named profile in these apps. Check the reminder before each launch. Shows tiles display it inline, direct app buttons show it in a dialog. Continue Watching opens the service for its own resume list. No playback history is imported. This is local launch only. A tablet does not switch a separate TV. [Google TV integration](https://developer.android.com/training/tv/get-started/google-tv) is provider-dependent. [Separate Samsung tablet users](https://www.samsung.com/us/support/answer/ANS10003303/) can isolate app data but require OS switching and separate setup.

## Managing shows

Share text to Halo Family or use + Show. Provide a title and optionally an image from the device picker. Full HTTPS programme links only. Short redirect URLs and opaque retail IDs are unsupported. The service comes from the validated link. Preserve the known UK GTI mapping. Shared Prime links add independent tiles. No tracker query strings or external artwork URLs are saved. Untick all viewers for a family favourite. Manage or long press to edit, move, hide or remove. Visibility and order are global. Native buttons and cards support touch and D-pad focus. Test actual remote, Back and device-specific file picker support.

Export before changing preview builds. Manage → Export creates an unencrypted private JSON file with viewer names, service mappings and artwork, limited to 4 MiB. Import replaces the whole local library after confirmation. No HA session or dashboard settings are included. No automatic cross-device sync.

## Build and updates

Run gradle -Pandroid.useAndroidX=true -PfamilyPreview=true :app:testDebugUnitTest :app:assembleDebug. The workflow checks package and signing certificate. Without secrets the artifact uses an ephemeral debug key. Never commit or cache a signing key. For subsequent stable previews provision a dedicated private single-key PKCS12 in HALO_FAMILY_KEYSTORE_BASE64 with matching store and key password in HALO_FAMILY_PASSWORD via GitHub Actions secrets. Retain a private backup, restrict signing to trusted code and compare fingerprints. Increase versionCode on updates. The first stable signature will not update a differently signed temporary APK. [Android update requirements](https://developer.android.com/google/play/app-updates).

Device acceptance should cover Samsung phone, Tab A9+ and Google TV independently. Try two viewers, a shared show, a personal show, existing three links, a second Prime share, a Disney+ share, file round-trip, remote focus and return from each service. No physical hardware success is inferred from CI.
