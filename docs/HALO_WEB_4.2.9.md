# Halo 4.6.7 · Web 4.2.9 release

**Promoted with owner approval.** The [approved source](https://github.com/mg10a/home-tv-launcher/commit/0b0deceecb27250f74ec09b1cac322913b50a542) was fast-forwarded to main. The Family release branch remains on the original signed 4.6.7 source. See the [previous release](HALO_HANDOVER_4.6.7.md). No APK, permissions, service worker, signing, storage schema or live service changes. The web revision and room and sensor script URLs are bumped together. See [release instructions](../AGENTS.md) and [Family signing](HALO_FAMILY_SIGNING.md) before future promotion.

Reopen Halo and check **Halo v4.6.7 · Web v4.2.9**. The browser alone shows Halo Web v4.2.9. No APK installation or data reset is required. Test a normal wake from sleep and check that room readings return. Physical acceptance is pending.

## Journeys and boundaries

1. Home Assistant authenticates the dashboard WebSocket, sends an initial state snapshot and streams changes. The browser or Android WebView holds the current state map. HA is authoritative. The detailed thermostat and room rows run on the client even when a different panel is visible. The compact heating tile also listens to dashboard updates. Reuse the detailed gauge arc until its fraction changes and the compact SVG until its displayed inputs or host change. Recompute the room light candidates once per refresh. Live markers, availability and command handling remain active. No HA reading is cached across sessions by these changes.
2. Missing climate readings can start an automatic or manual update. The client now waits for state readiness, shares pending registry work per socket, retains only eligible SwitchBot sensor IDs until socket replacement and checks authorization again before dispatch. Restricted or failed registry access permits no action. The existing per-sensor cooldowns in session storage remain. A batch that received all readings via events skips the extra full snapshot. If still needed, accept only requested entries unchanged since the read started, on the same connection. No new retry of device commands. A staged thermostat adjustment now captures the original socket and sequence and checks availability before sending. Disconnect clears staged adjustments and old display values.
3. On TV entry Android opens the native activity using local settings and library data. The WebView stops the photo timer and aborts active photo work when hidden. The return cover waits for a WebView visual callback and the slideshow schedules a later refresh. Keep that handoff unchanged pending physical timings. No private images were used. The static host serves files. HA and external integrations own their databases, quotas and service processing. There is no saturated Halo application server or owner-managed query plan established here.

## Repeat the isolated checks

From the review checkout in a clean shell with Node 24, use a temporary directory to measure the released source with exactly the same synthetic harness. No external API or credentials are required.

```sh
baseline=$(mktemp -d)
for file in index.html sensor-refresh.js room-controls.js
do
  git show "de21c620c6b5884a21f4d03358381aa90d767f32:$file" > "$baseline/$file"
done
testfile="$PWD/tests/halo-workload.test.cjs"
(cd "$baseline" && HALO_BASELINE=1 node --test "$testfile")
node --test tests/halo-workload.test.cjs
node --test tests/ha-connection.test.cjs tests/production-launcher.test.cjs
```

The baseline mode asserts the previous counts and reproduces unsafe ordering. Four candidate-only checks are skipped in baseline mode. Run normal CI without that variable. The two workload cases each have a five-second test timeout and hard iteration limits. The fixtures use one simulated dashboard at a time, no pacing or external traffic, and a manually fired request timeout. Inputs are illustrative, not household measurements. Local Node v24.24.0, single VM per fixture, stub DOM and WebSockets.

| Metric | Baseline | Review |
|---|---:|---:|
| Detailed SVG paths per 52 renders, stable target, five repetitions | 4,680 | 90 |
| Full state scans for seven enabled light rows, 1,000 states, same five repetitions | 364 | 52 |
| Compact heating SVG replacements in a separate 52-render run | 52 | 1 |
| Registry reads and update commands across ten batches of eight simultaneous wake signals | 10 and 10 | 10 and 10 |
| Full fallback reads across those ten batches | 10 | 5 |
| Newer readings overwritten, ten deliberately delayed replies | 10 | 0 |
| Delayed adjustment sent on a replacement socket, one case | 1 | 0 |

Render phases are 1 cold, 10 warm, 40 burst and 1 recovery. The gauge creates 90 paths cold and zero on each unchanged warm phase. A changed target creates 96 paths and a changed room temperature moves the marker. In five refresh trials the event precedes the service response. In five it arrives during the fallback. No claim about field error rates, payload bytes, frame times or production latency follows from these counts.

## Verification

[Candidate 0b0dece](https://github.com/mg10a/home-tv-launcher/commit/0b0deceecb27250f74ec09b1cac322913b50a542) passed [190 dashboard tests including ten new fixtures](https://github.com/mg10a/home-tv-launcher/actions/runs/53044891832), [isolated browser recovery and interaction](https://github.com/mg10a/home-tv-launcher/actions/runs/53044891846), [remote navigation](https://github.com/mg10a/home-tv-launcher/actions/runs/53044891828) and [Android release tests and assembly](https://github.com/mg10a/home-tv-launcher/actions/runs/53044891824). Android ran `gradle -Pandroid.useAndroidX=true :app:testReleaseUnitTest :app:assembleRelease --no-daemon`. Signing was skipped. The unchanged Android package is 4.6.7, code 467. 

[Production verification](https://github.com/mg10a/home-tv-launcher/actions/runs/53045509807) matched the root, the 4.6.7 launch URL and all 39 linked assets byte for byte. Chrome passed all four web tabs and footer visibility before and after reload at 360×800, 744×360, 1280×800 and 1920×1080. The verification workflow stayed on its own branch. These checks cover browser rendering only.

Main passed [190 dashboard tests](https://github.com/mg10a/home-tv-launcher/actions/runs/53045472378), [controls](https://github.com/mg10a/home-tv-launcher/actions/runs/53045472356), [calendar](https://github.com/mg10a/home-tv-launcher/actions/runs/53045472382), [remote navigation](https://github.com/mg10a/home-tv-launcher/actions/runs/53045472392), [recovery](https://github.com/mg10a/home-tv-launcher/actions/runs/53045472470) and [Android release checks](https://github.com/mg10a/home-tv-launcher/actions/runs/53045472303).

## Follow-up and rollback

- Keep the existing S26, Tab A9+, Chromecast with LG TV and NOW Ireland checklist in the [release handover](HALO_HANDOVER_4.6.7.md). No physical or emulator acceptance for this web release. Keep the original installation. No live HA changes or TV actions without explicit approval. Samsung automation remains paused. No Accessibility automation.
- If a controlled 20-resume trace still shows multiple concurrent entity-registry reads on the same socket across panels, measure shared in-flight reads next. Keep command confirmation snapshots independent. If the S26 still pauses on TV return, measure frame timing and the visual callback separately. No horizontal infrastructure or database migration proposed.
- To roll back, restore the previous three runtime files in a reviewed forward commit with a fresh web version and cache revisions, then rerun the browser checks and compare hosted assets. No settings reset, database rollback or APK downgrade.
