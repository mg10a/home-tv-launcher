# Halo release instructions

Read the current project handover and docs/HALO_FAMILY_SIGNING.md before preparing an update. Keep production and the signed Family preview separate.

## Visible version is a release requirement

- On every Android update increment both versionCode and versionName for the correct variant. The bottom-left launcher label and launch URL must use the installed build's BuildConfig.VERSION_NAME. Never type a fixed APK number into the dashboard or infer it from a URL.
- On every hosted dashboard release increment the independent web revision in the launcher footer in index.html. Keep data-web-version and the visible Halo Web label identical. Browser-only updates do not change the installed app version. A new APK alone does not publish the dashboard.
- Check the bottom of Launcher in portrait, landscape and TV layouts, after reopening and after a page reload. Confirm the app version matches the signed APK and the Web version matches the page actually loaded. Run the launcher version browser test, production launcher checks and Android variant tests. Report the two expected numbers in the handover.
- Preserve the existing package ID, signer, origin checks, user data and settings. Do not merge or publish production changes without authorisation.
