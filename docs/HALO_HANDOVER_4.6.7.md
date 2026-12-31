# Halo 4.6.7 · Web 4.2.8 · 31 December 2026

Review branch only · [Web 4.2.9 performance measurements and rollback](HALO_WEB_4.2.9_REVIEW.md). No deployment.

**Released with owner approval.** The [approved application source](https://github.com/mg10a/home-tv-launcher/commit/e55a876bcec8a2b2528f18dd5cd864c2fb1632a9) was fast-forwarded to main and release/halo-family. Documentation follows on main. No review workflows were promoted. See [engineering notes](HALO_HANDOVER_4.6.7_PREVIEW.md), [previous release](HALO_HANDOVER_4.6.6.md), [release instructions](../AGENTS.md) and [Family signing](HALO_FAMILY_SIGNING.md).

## S26 update

Extract Halo-4.6.7-signed.zip, open Halo-4.6.7.apk and choose **Update**. Stop if offered a new installation or a signature conflict. Keep the original Halo installation until settings have been compared. Reopen Home and check **Halo v4.6.7 · Web v4.2.8**. An older APK can display Web 4.2.8 independently.

## What changed

- TV waits for layout before entry motion and shares decoded artwork across shelves. Photo refresh is deferred on return. The startup panel waits for visual readiness. The TV screen remains a separate Android activity.
- Web tabs use a single local minute and date update. The native clock uses Android time. Headers use corresponding dimensions. Native TV takes the current forecast on entry and expires it after 30 minutes.
- HA now probes on wake, times out missing snapshots, checks subscription failures and limits recovery with a rejected session. The HA badge opens an on-device summary of message age, interruptions and the latest reason. The actual cause of physical interruptions remains open. No live HA changes or TV commands were performed.

## Automated release evidence

[180 dashboard tests](https://github.com/mg10a/home-tv-launcher/actions/runs/53039082163), [calendar](https://github.com/mg10a/home-tv-launcher/actions/runs/53039082099), [remote navigation](https://github.com/mg10a/home-tv-launcher/actions/runs/53039082046), [recovery and interaction](https://github.com/mg10a/home-tv-launcher/actions/runs/53039082177) and [Android release assembly](https://github.com/mg10a/home-tv-launcher/actions/runs/53039082087) passed. The [live root, versioned launch and 39 linked assets](https://github.com/mg10a/home-tv-launcher/actions/runs/53039134030) matched the production tree byte for byte.

[Family signing](https://github.com/mg10a/home-tv-launcher/actions/runs/53039084245) verified uk.homecinema.launcher.stable.family, code 467, name 4.6.7 and one original signer. The downloaded ZIP matched the artifact digest. Its only member matched the signed APK digest. Both archives passed integrity checks. The APK includes netflix-tv.js and twelve streaming logos.

### SHA-256

```text
f5c55fa40fe5387ea0d0d8fdab60da006d30ffded6b961f75e5612d14240694c  Halo-4.6.7-signed.zip
93962029b7eed0785a2bcaa0025755749e3320aee867b21dd3e963ce35a2ae71  Halo-4.6.7.apk
dbf5df24546d400e2612755cc07925e83eaa2e73421e125fcac2468508003e9b  Family signing certificate
```

## Emulator evidence

[Offline debug tests](https://github.com/mg10a/home-tv-launcher/actions/runs/53036100222) isolated the service worker and exercised simulated empty responses, Retry, Back and four TV swipe directions. Clock left edges differed by one physical emulator pixel. Cover-to-readiness delays were 305–605 ms before the slide. These samples do not establish S26 frame pacing or resolve the intermittent black startup.

[Signed Android 15 upgrade](https://github.com/mg10a/home-tv-launcher/actions/runs/53039315530) passed. Both APKs verified under v2 and v3 with the same signer and permissions. The emulator installed 4.6.6 and updated in place to 4.6.7. It verified the live combined footer, rotation, Appearance and favourites controls, four shortcuts, both shelves, Back to Home, equal 1560×720 bounds, the TV → Smart Home → Family Organiser → Home path and force-stop relaunch.

## Physical checks still open

1. Only the S26 has physical feedback on 4.6.6. No physical 4.6.7 result yet. Test repeated cold launches, rotation, sleep, rapid changes, Back, reduced motion and both directions across Home ↔ TV ↔ Smart Home against Smart Home ↔ Organiser. Check both populated shelves, streaming shortcuts, Golden Hour, pins and retained settings.
2. Compare time and weather across a minute change and after wake. If HA drops out, check the badge summary and note whether it followed sleep, a network change or TV navigation. Keep personal screenshots, raw messages, household information and credentials out of GitHub.
3. From 3 January 2027, follow the [full provider and device checklist](HALO_HANDOVER_4.5.5.md). Test Galaxy Tab A9+ in both orientations, then Chromecast 4K with LG TV for focus, D-pad paging, Back, readability and provider behaviour. Keep Netflix TV intact. NOW Ireland Big Sports remains research only for Sky Sports Main Event and TNT Sports 1. Explore supported links or favourites before repeatable guide paths. Simulate first and stop at unexpected screens, PIN, login or purchase prompts.
4. Obtain fresh approval for future promotion, live HA changes or TV actions. Samsung local profile automation remains paused. No Accessibility automation. Preserve recordings, pairings, integrations and the Family signer. Rollback requires a higher code signed by the same key and a new web revision.
