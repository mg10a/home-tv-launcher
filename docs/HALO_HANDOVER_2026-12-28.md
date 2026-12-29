# Halo handover · 28 December 2026

> **Superseded by the [29 December 2026 handover](HALO_HANDOVER_2026-12-29.md).** Start there for Halo Family 4.4.1 and the UX/UI and codebase reviews. The earlier prompt below is historical.

**Start here for entertainment work.** [PR #19](https://github.com/mg10a/home-tv-launcher/pull/19) contains the working Android Shows preview. At handover it is separate from main. The user confirmed that Clarkson’s Farm now opens after testing 4.1.7. The next priorities are family profile mapping and editable programme tiles. Neither feature is implemented. The prompt below supersedes the task order in older handovers.

## Find the working version

- Repository: [mg10a/home-tv-launcher](https://github.com/mg10a/home-tv-launcher). Check PR status and compare branches before editing. The tested source is [35a7678](https://github.com/mg10a/home-tv-launcher/commit/35a767838345324c690d7e097bb233012dbcd225) on `feature/halo-programme-links`. The pre-preview main baseline is `f6b477b` (PR #18). Do not start from the older uploaded 4.1.1 APK.
- [Build 52360089854](https://github.com/mg10a/home-tv-launcher/actions/runs/52360089854) passed the dashboard checks, Android unit tests and all three APK builds. Use **Halo-Shows-4.1.7-APK** for the tested preview. The archive contains `app-debug.apk`. Downloaded copies may be renamed. If the artifact expires, rebuild the pinned source using the workflow.
- Standard Halo uses `uk.homecinema.launcher`. Halo Shows uses `uk.homecinema.launcher.shows` with `-PshowsPreview=true`. VTech Preview is a separate package again. Each has its own WebView storage. The debug signing certificates differed between 4.1.5, 4.1.6 and 4.1.7. Check compatibility before suggesting updates. Uninstalling a preview loses its local data. Preserve the original installation. Plan stable signing and export/import before people invest time in personalising profiles.
- Keep one hosted dashboard (`index.html`). The APK loads GitHub Pages, so current web content can differ from the APK build date. For wider context see [2 December](HALO_HANDOVER_2026-12-02.md), [28 November](HALO_HANDOVER_2026-11-28.md) and [refactoring notes](REFACTORING.md). The stopped DEV Eufy backend is separate from the retired DEV dashboard.

## What the user tested

| Programme | Result on Samsung | Preserve |
| --- | --- | --- |
| PAW Patrol · Netflix | Opened using the currently active Netflix profile. | Netflix title ID `80026226`. Active profile reuse does not demonstrate switching. |
| Monarch of the Glen · BBC iPlayer | Opened the programme after the user chose an account. | BBC series ID `p00tky0j`. The picker remains a provider step. |
| Clarkson’s Farm · Prime Video | 4.1.5 could not open the web link directly. 4.1.6 opened Prime but showed a request error. The user confirmed success with 4.1.7. | Season 1 GTI `amzn1.dv.gti.e1255a8e-97c3-421d-b4ef-189178a4fc3b` from Prime’s own UK Share link. |

The Prime app link is `https://app.primevideo.com/detail?gti=amzn1.dv.gti.e1255a8e-97c3-421d-b4ef-189178a4fc3b&territory=GB`. The website ID `0SHGKA0J8D4G01ZGD647627NEJ` failed as a GTI. The fix maps that one known ID, including older saved values. Do not assume other website IDs work as GTIs. Android accepting an intent does not prove the provider displayed the right title. An in-app error cannot trigger Halo’s launch-exception fallback. Continue Watching belongs to the provider and its current profile. No evidence yet of automatic profile selection, autoplay, remote TV launch or Google TV parity.

## Implementation map

- Under `app/src/main/java/uk/homecinema/launcher/`, `MainActivity.java` inserts **Shows** beside **App settings** on the trusted dashboard. A native dialog lists three fixed shows. `tryProgramme` uses package-scoped Android VIEW intents. If none resolves, the menu falls back to launching the service. Existing app tiles use a different launch path.
- `PrimeShareActivity.java` receives plain text via the manifest, extracts a supported title ID and requests confirmation. It saves one local preference (`shows/clarksonTitle`) and opens Prime. Sharing another Prime programme currently **replaces the target of the Clarkson’s Farm shortcut** without changing its label. It is not a general library. Do not overwrite that preference when adding other titles.
- `PrimeShareTest.java` covers the UK share link, fresh and legacy defaults, a saved override and rejected inputs. Preserve host validation and avoid storing tracking information. See `.github/workflows/android-apk.yml` for the exact test/build commands. The launcher subset passed 35 checks. Test with real provider apps as well.

## Separate Home Assistant follow-up

The last inspection found the original Eufy bridge running but requiring verification. The user reached the code screen after using YAML. Completion was not confirmed. Keep DEV stopped. OneDrive authentication and backup upload needed attention, although a local automatic backup was listed. Salus reported repeated session errors. Printer, SwitchBot, TP-Link and an older router entry were retrying. Kia and Album Slideshow updates were offered. These are historical observations, not current diagnoses or completed repairs. Recheck before any later maintenance. Do not publish credentials, private account names, home URLs or recordings. The daylight doorbell popup test remains unconfirmed.

## Copy into the next chat

> Continue my existing Halo / Smart Home project at https://github.com/mg10a/home-tv-launcher. Read docs/HALO_HANDOVER_2026-12-28.md on main first. Check PR #19 and the latest commits. If it is still open, branch from the tested Shows code and bring in the current documentation. Preserve the working shortcuts and the single dashboard. I use Samsung Android devices including a Galaxy Tab A9+ and have no development PC. Do the repo, build and test work yourself.
> 
> First, let us choose a family member on the Halo home page. Map that person to their differently named profiles in Netflix, Prime Video and BBC iPlayer. Carry the selection through to the streaming app automatically wherever supported. Check each service on Android mobile/tablet and Google TV separately. Distinguish opening an app locally from controlling a separate TV. Tell me which profile switches you can verify. Where switching isn't supported, show the intended profile and minimise the extra taps. Never silently assume the current profile is correct, especially for children. Keep mappings private and ask me for display names only when needed.
> 
> Then make Shows editable per family member. Let me add programmes via Android Share or a pasted link, choose service, edit title and artwork, reorder, hide or remove tiles, and share favourites across family members. Keep the three tested shows as defaults. Preserve Prime's GTI handling, app-first launch and provider-managed Continue Watching. Support touch and TV remote navigation. Build a separate test APK, run regression tests and give me a short device checklist. Keep Home Assistant maintenance separate. Do not change live services or replace my installed Halo without approval.
