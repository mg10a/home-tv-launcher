# Halo / Smart Home handover · 29 December 2026

**Next work: UX/UI review first, codebase review second.** The owner has a separate prompt for each. Read this document first, use the supplied design brief, and carry the outcome forward into the later engineering review. If the first brief has not arrived, complete the orientation and ask for it. Earlier task lists and copyable prompts are historical.

## 1. Find the right code

The [repository](https://github.com/mg10a/home-tv-launcher) contains one [hosted dashboard](https://mg10a.github.io/home-tv-launcher/) and several Android packages. GitHub Pages serves the dashboard independently of APK releases. An older installation can show newer web content. Verify branch heads, PR states and changes since these snapshots.

| Snapshot before this documentation update | Where to look | What it covers |
| --- | --- | --- |
| Hosted production | [main at 3fb7c2b](https://github.com/mg10a/home-tv-launcher/tree/3fb7c2bd9a1ace346766a5dfb1c27789040b1b29) | Single dashboard, smart home and family organiser. The old DEV page forwards to it. |
| Shows 4.1.7 | [Draft PR #19](https://github.com/mg10a/home-tv-launcher/pull/19) · `feature/halo-programme-links` · `35a7678` | Historical Samsung-tested programme launching. Family already incorporates this work. Avoid applying the patch twice. |
| Current Family development | [Draft PR #20](https://github.com/mg10a/home-tv-launcher/pull/20) · [feature/halo-family-shows at 013af4a](https://github.com/mg10a/home-tv-launcher/tree/013af4a07009f9db16ba9e202f057821203df1e4) | Review this alongside main. Includes the native library, private TV menu integration, tests and signing workflow. |
| Signed Family 4.4.1 | [release/halo-family at 405d806](https://github.com/mg10a/home-tv-launcher/tree/405d8065a0a8eb4c1eaf26713de651076a625de6) | Version code 441. Feature was one documentation-only commit ahead. No production merge. |

For changes covering both layers, branch from the latest verified Family source and reconcile main carefully. A change to a branch copy of `index.html` does not automatically appear in the APK. Test unpublished web work in an isolated preview with simulated HA data. Keep the WebView trusted-origin checks intact.

### Reading order

1. [28 December](HALO_HANDOVER_2026-12-28.md) for the Samsung shortcuts and Prime failure history, [2 December](HALO_HANDOVER_2026-12-02.md) for consolidation, [28 November](HALO_HANDOVER_2026-11-28.md) for household features and recovery, and [refactoring notes](REFACTORING.md) for extraction and rollback. Read later corrections within each file.
2. On the Family branch read [4.3.0 library](https://github.com/mg10a/home-tv-launcher/blob/013af4a07009f9db16ba9e202f057821203df1e4/docs/HALO_FAMILY_4.3.0.md), [4.4.0 TV selector](https://github.com/mg10a/home-tv-launcher/blob/013af4a07009f9db16ba9e202f057821203df1e4/docs/HALO_FAMILY_4.4.0.md), [4.4.1 power](https://github.com/mg10a/home-tv-launcher/blob/013af4a07009f9db16ba9e202f057821203df1e4/docs/HALO_FAMILY_4.4.1.md) and [automatic signing](https://github.com/mg10a/home-tv-launcher/blob/013af4a07009f9db16ba9e202f057821203df1e4/docs/HALO_FAMILY_SIGNING.md). The power guide supersedes the earlier requirement to turn the Chromecast on manually. Automatic signing supersedes early offline-only instructions.

## 2. Scope for the two reviews

The owner uses a Galaxy S26, Galaxy Tab A9+ and Chromecast 4K with an LG TV, and has no development PC. Handle engineering, testing, GitHub work and requested builds directly. The installed version on each device has not been confirmed. Do not infer it from a download or a successful CI run.

**UX/UI first.** Follow the owner's design prompt. Audit the existing experience before changing it. Trace each task from the entry point to completion and return. Cover compact phone portrait, tablet landscape and portrait, and TV from sofa distance. Check visual hierarchy, legibility, focus contrast, touch targets, text clipping, scrolling, D-pad reachability, modal focus containment, Back and focus restoration. Include loading, empty, offline, timeout, partial failure and stale data. Distinguish an unavailable device from an off device. Pay particular attention to which screen will play a title, which profile is intended and whether a command is still running.

**Codebase second.** Wait for the owner's engineering prompt. Use the resulting UX baseline and record what changed. Trace WebView/native boundaries, storage migrations, socket request IDs, subscriptions and reconnects, timers, lifecycle cleanup, focus handling and automated coverage. Check evidence before recommending extractions. For example, main already loads `ha-auth.js` and `ha-connection.js`, despite older notes proposing that work. Preserve behaviour through small testable changes and record rollback steps. Keep unrelated refactoring out of the design pass.

### Surface map

| Area | Inspect | Preserve |
| --- | --- | --- |
| Launcher | `index.html`, `halo.css`, `viewport-fit.css`, `dashboard-details.css`, `home-screens.*`, `view-state.js` | Three full screens, swipe and saved view, photos, fullscreen, weather, app settings and launch fallbacks |
| Navigation and setup | `tv-remote.js`, `tv-remote.css`, `ha-remote-focus.js`, `modal-controls.js`, HA auth and connection scripts | TV focus, touch, modal boundaries, authentication return, reconnect and state readiness |
| Smart Home | Eufy camera/live/night scripts, `baby-camera.js`, Kia, climate, coffee, room, sensor, pet and location modules | Live and recorded camera access, stream cleanup, battery states, bounded vehicle wakes, heating history, controls and error feedback |
| Family Organiser | `family-calendar.*`, `organiser-fit.css`, tasks, shopping, Samsung Food and planner scripts | Calendar source and colours, Europe/London dates, all-day boundaries, birthday checklists, meal plans, tasks and shopping. Preserve existing sync and local data. |
| Android and Shows | `app/src/main/java/uk/homecinema/launcher/` including `MainActivity`, `FamilyActivity`, `FamilyLibrary`, `ShowLinks`, `Covers`, `PrimeShareActivity` | Native activities and dialogs, trusted dashboard injection, Android Share, app-first intent routing, local preferences and exports |
| Netflix TV | `app/src/main/assets/netflix-tv.js`, `tests/netflix-tv.py`, private HA script contract below | Remote TV menu, power only, profile switching, programme handoff, foreground checks and honest progress feedback |

## 3. Behaviour to preserve

### Local Shows and streaming

Family 4.3 introduced the stable preview identity and removed the 4.2.1/4.2.2 Accessibility experiments. Keep Accessibility, overlays and debugging permissions out. The local viewer can have different display names for each provider. Viewer filtering and Kids tags are conveniences. Provider PINs and restrictions remain necessary.

Preserve All, Mine, Family, Kids and Recent, shared and individual ownership, adding via Share or paste, artwork, editing, reordering, hiding, deletion, optional startup in Shows, return to dashboard and private JSON export/import. Import replaces the library after confirmation. Recent tracks up to ten unique local launches per viewer. History and startup settings stay outside the export. Continue Watching belongs to the provider. A local launch cannot establish the active streaming profile or successful playback.

The owner confirmed these three programme routes on Samsung in 4.1.7.

| Programme | Launch detail |
| --- | --- |
| PAW Patrol | Netflix title `80026226` using the active profile |
| Monarch of the Glen | BBC iPlayer series `p00tky0j` after provider profile selection |
| Clarkson’s Farm, season 1 | Preserve [the working UK Prime GTI](https://app.primevideo.com/detail?gti=amzn1.dv.gti.e1255a8e-97c3-421d-b4ef-189178a4fc3b&territory=GB). Keep migration from `0SHGKA0J8D4G01ZGD647627NEJ` and the saved override. Other website IDs cannot be assumed to be GTIs. |

**Paused:** local Samsung profile automation, Modes and Routines, Routines+, Bixby and tap macros. The screenshot showed Open Netflix. No reliable built-in named profile switch was demonstrated. Do not spend the next reviews investigating this. Other providers' TV switching is deferred. Samsung Food is an existing, separate feature to preserve.

### Remote Netflix TV

The living room Chromecast can be controlled from Halo Family on a phone, tablet or the TV via the existing authenticated HA dashboard. Access Netflix TV beside Shows, in the viewer menu or from Shows. A matching local display name can receive initial focus. Choosing a TV profile leaves local library ownership and active viewer untouched. Four ordered positions are configured privately. Three have assigned titles and the fourth is switch-only. Keep names and household assignments out of public code and screenshots.

- The client uses the existing WebSocket request dispatcher (`eufyWsCommand`) to call `script.halo_netflix_tv` with `return_response`. Preserve the response contract if refactoring shared request handling. Never add credentials to the APK.
- `menu` returns the private people list. `preview` returns the planned keys and title ID. Both return before power changes. `power` wakes the TV and Chromecast if needed, waits up to 25 seconds for both and returns status `on` without starting Netflix. Avoid power toggles. `switch` and `watch` also check power. The client allows 12 seconds for menu and 75 seconds for other calls.
- The script runs one sequence at a time. When needed it launches `netflix://`, waits up to 15 seconds for `com.netflix.ninja` and allows three seconds to settle. If the picker is already visible, the user can choose the shorter starting mode. Foreground checks cannot identify the current Netflix screen, highlighted control or active profile.
- From playback or home send Back ×4, Left ×6, OK. Skip this prefix for the visible picker. Then send Up ×4, Down ×(position − 1), OK. Use separate sequential HA actions, adding 10 ms after Back and Left and 20 ms between remaining keys. Earlier overlapping browser requests were unreliable. For `watch`, wait two seconds, check foreground again and request `https://www.netflix.com/title/<id>?source=30`. The source parameter does not select a profile.
- A `sent` response confirms command completion only. Hiding the panel does not cancel execution. Do not automatically retry on timeout or claim the selected child profile is verified.

### Evidence and remaining checks

| Confirmed | Still open |
| --- | --- |
| Owner verified the third-position switch from playback in a standalone HA test. Runtime fell from 13.23 s to 7.52 s for 18 keys, excluding title loading. PAW Patrol opened on the TV in a separate test. | Full signed-app journey from each starting screen, all four profile outcomes, PIN prompts and every assigned title. Timing can vary. |
| All four positions and the shorter picker route were previewed. After the power update the menu and third-position plan still matched. | Physical touch, D-pad and Back checks on the final installed APK. |
| A standalone Chromecast wake brought the primary LG status online on the Google input about five seconds later. The secondary LG signal lagged. Power-only returned on when already awake. | Full standby-to-programme journey and independent LG-only fallback. |
| [Android build](https://github.com/mg10a/home-tv-launcher/actions/runs/52407697377), [dashboard regressions](https://github.com/mg10a/home-tv-launcher/actions/runs/52407697486), [Chrome selector tests](https://github.com/mg10a/home-tv-launcher/actions/runs/52407697490) and [signed release](https://github.com/mg10a/home-tv-launcher/actions/runs/52408106627) passed. Browser fixtures exercised widths 320, 800, 960 and 1920 with simulated HA replies. | Physical device acceptance and the actual installed upgrade path. No new hardware run is required for review. |

## 4. Release and operational boundaries

- Stable Family preview `uk.homecinema.launcher.stable.family`, separate from production `uk.homecinema.launcher`, Shows `uk.homecinema.launcher.shows` and VTech Preview. Packages have independent storage and HA sessions. Preserve existing installs. Avoid uninstalling or clearing data. Export privately before migration.
- Signed artifact `Halo-Family-4.4.1-signed` contains `Halo-Family-4.4.1.apk`. APK SHA-256 `38efe7c3dacfc2b4e7a82218ec8c5ed48562cfe43052a097638f2b0871865f12`. Verified a single signer and v2/v3 signatures matching 4.4.0. Certificate SHA-256 `dbf5df24546d400e2612755cc07925e83eaa2e73421e125fcac2468508003e9b`.
- For a requested new build increment both Family version values. Review workflow changes before promotion. Use the Android workflow, Family release tests and signed artifact only. The protected signing environment runs on qualifying pushes to `release/halo-family`. Do not push review work there, expose signing files, regenerate keys or use a debug APK as an update. Check workflow filters before assuming a new review branch ran all checks.
- During review use isolated fixtures. Keep production, live HA, integrations, credentials, recordings, camera pairings, backups, histories and private settings intact. Do not send live remote commands, change physical devices or restart services as part of review. Keep the preserved DEV Eufy backend stopped. Keep VTech as the official app shortcut only. Historical maintenance observations in older documents require fresh evidence in a separate maintenance task.

## 5. Prompt for the next chat

> Continue my existing Halo / Smart Home project at https://github.com/mg10a/home-tv-launcher.
>
> Start with the complete handover on main:
> https://github.com/mg10a/home-tv-launcher/blob/main/docs/HALO_HANDOVER_2026-12-29.md
>
> Read the linked history and Family guides. Inspect the latest main, PR #19, draft PR #20, feature/halo-family-shows and release/halo-family. Check their current differences and build results before editing. At handover, main hosts the single dashboard. PR #20 contains the newer native Halo Family 4.4.1 preview, including Shows and Netflix TV. Reviewing main alone misses those features. Preserve any newer work.
>
> I have two separate prompts. Use this message for context and follow my UX/UI prompt first. If I haven't supplied it yet, finish the orientation, briefly confirm the baseline and ask for that prompt. Don't invent its contents or begin the codebase review. After the UX/UI work, record findings, changes, tests and open issues. Wait for my separate codebase review prompt, then review the resulting code including those changes.
>
> Review the real user journeys across Launcher, Smart Home, Family Organiser, native Shows, Netflix TV, setup and recovery. I use a Galaxy S26, Galaxy Tab A9+ and Chromecast 4K with an LG TV. Consider touch, TV viewing distance, D-pad focus, Back, portrait and landscape, loading, offline and error states. Distinguish the hosted page, Android wrapper, local streaming apps and remote TV controls. Use safe fixtures for UI tests. Separate simulated results from device-confirmed behaviour.
>
> I have no development PC. Handle repository work, testing and builds yourself when requested. Preserve my existing design, integrations, credentials, recordings, data and settings. Keep private family information out of public GitHub. Do not rebuild from scratch, merge or publish production changes, operate household devices, or perform live Home Assistant maintenance as part of these reviews. Preserve the separate signed Family update path and the working Netflix, iPlayer and Prime GTI shortcuts. Keep Accessibility out. Samsung local profile automation is paused. Other providers' TV switching can wait.
>
> My UX/UI prompt follows.
