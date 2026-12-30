# Halo release instructions

Read the newest handover linked in README.md and the [Family signing guide](https://github.com/mg10a/home-tv-launcher/blob/release/halo-family/docs/HALO_FAMILY_SIGNING.md) before preparing an update. Compare both current heads before editing. Use main for the hosted dashboard. At the [4.5.5 handover](docs/HALO_HANDOVER_4.5.5.md), release/halo-family contains Android updates missing from main. Only release/halo-family signs Halo. Preserve the existing Family package ID and key. Never publish an unsigned or preview build.

## Visible version is a release requirement

- On every Android update increment both versionCode and versionName for the correct variant. The bottom-left launcher label and launch URL must use the installed build's BuildConfig.VERSION_NAME. Never type a fixed APK number into the dashboard or infer it from a URL.
- On every hosted dashboard release increment the independent web revision in the launcher footer in index.html. Keep data-web-version and the visible Halo Web label identical. Update cache revisions for changed scripts and styles. Verify the public page and referenced assets after deployment. Browser-only updates do not change the installed app version. A new APK alone does not publish the dashboard.
- Check the bottom of Launcher in portrait, landscape and TV layouts, after reopening and after a page reload. Confirm the app version matches the signed APK and the Web version matches the page actually loaded. Run production launcher checks on main and the launcher version browser test and Android release tests on the consolidated source with the new dashboard files. Report the two expected numbers in the handover.
- Preserve the existing package ID, signer, origin checks, user data and settings. Do not merge or publish production changes without authorisation.
