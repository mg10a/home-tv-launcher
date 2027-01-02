# Halo Voice · continuation from 4.7.5

**Start with physical acceptance.** [Signed 4.7.5 (475) and Web 4.2.16](HALO_HANDOVER_4.7.5.md) were promoted together. The release handover contains the source, digests and deployment evidence. The preview documents describe earlier review states. No later release is authorised. This is a public engineering record. Keep live configuration, transcripts, household inventory, account details and private results out of Git.

## What changed

| Stage | Outcome | Limit to preserve |
| --- | --- | --- |
| 1 · Assist readiness | Established a working HA Assist baseline, reviewed speech services and addressed the language warning. Use British English through the speech chain. | Test typed intent, recognition and spoken output independently. A missed utterance alone does not establish a backend failure. |
| 2 · Conversation | Added a separate Halo pipeline using HA OpenAI Conversation. Retain the original Assist path for comparison and fallback. | Provider credentials belong in HA. The launcher uses the authenticated HA connection. No direct OpenAI client or key in the APK, browser, speaker or repository. |
| 3 · Permissions | Restricted shared Assist exposure to lights, selected temperature and humidity readings and shared shopping and family tasks. Shared list reading and editing were intentional. | Re-audit actual exposure before adding speakers. Other assistants using Assist can be affected. Dashboard visibility does not grant voice access. Keep climate, cameras, media and calendars out of general AI tools. |
| 4 · First app integration | [4.7.3 design](HALO_HANDOVER_4.7.3_PREVIEW.md) and [release](HALO_HANDOVER_4.7.3.md) added foreground recognition, transcript review, typing, Assist speech and private calendar views. Guarded HA sentences handle a one-hour heating boost, cancellation and status. | Earlier physical feedback confirmed lights. Natural boost wording missed the exact trigger. The agent could not query heating history. Recognition had captured both questions. |
| 5 · Initial release | [4.7.4 review and test evidence](HALO_HANDOVER_4.7.4_PREVIEW.md) covers automatic submission, speech, heating aliases and history, TV and doorbell routes. No Phase 5 HA exposure expansion. | The extra routing lives in the app. A satellite connected straight to HA bypasses that code. No Echo has been validated as a Halo endpoint. |

## How to trace a request

1. Inspect [MainActivity](../app/src/main/java/uk/homecinema/launcher/MainActivity.java) and [HaloSpeech](../app/src/main/java/uk/homecinema/launcher/HaloSpeech.java). The trusted top document receives a capability. On supported Android devices grant permission, then tap again. One foreground en-GB utterance uses the on-device recognizer. No background service, network recognizer fallback or wake word. The OS keyboard is a separate privacy boundary.
2. [Voice routing](../halo-voice.js) and [styles](../halo-voice.css) reserve the mic in common navigation. One tap lights a clockwise ring. Processing and speaking are distinct. A final result goes automatically, without the old Send dialog. Tap again to stop listening or speech. Dismissal after submission cannot undo a command. Hold to type or use the fallback when recognition fails. Keep reduced-motion behaviour.
3. [HA connection](../ha-connection.js) shares the existing verified socket. Check request ID, socket identity, a unique Halo pipeline and its expected conversation engine. Pipeline discovery and context have short lifetimes. No automatic replay after a timeout, network loss or resume. Confirm outcome before retrying. Keep the 14-second native timeout, 16-second UI watchdog and 30-second request timeout in mind when diagnosing delays.
4. General requests may send text and relevant exposed context to OpenAI. HA may retain traces and use a separate speech provider. Restrict playback to the validated HA speech proxy. Short local replies and supported fallbacks use an installed offline English voice. Keep captions if unavailable. Never promise that all voice traffic stays local. Keyword routing cannot protect arbitrary dictated text.

## Capability checks

| Request | Expected result and failure cases |
| --- | --- |
| “Which lights are on?” | Start with a harmless query. Check recognition, one intent and one audible answer. Exercise list reads and edits with fixtures. Verify the intended list and no duplicate item after reconnect. |
| “Put the heating on to boost” or “Turn on boost” | Normalize to “Boost the heating for one hour”. “Cancel boost” maps to “Cancel the heating boost”. “Check heating boost status” is the read path. Retain fixed duration, gateway, recent report, valid mode and temperature, frost and boost guards. Never substitute a raw thermostat service or toggle. |
| “When was the heating last on?” | One seven-day HA history read of the demand sensor without attributes. Current-on requires a fresh report and online gateway. Otherwise report the last recorded on → off transition or uncertainty. Do not bridge unknown states or claim burner operation. |
| Private Today / Tomorrow | [Calendar code](../family-calendar.js) reads fresh visible organiser events on screen only. A stale or disconnected snapshot must fail closed. Keep event details out of spoken output, AI tools and shared speakers. |
| “Open TV” / “Pause the TV” / “Resume the TV” | Open the local TV tab or require a named confirmation tap for one compatible Chromecast remote. Recheck connection, target, feature and state at the tap. Refuse ambiguity or state changes. Acknowledgement confirms submission only. No generic player selection, power, volume, profile or shortcut automation. |
| “When did the doorbell ring?” | Check only the latest available event for a recent ring. Subsequent motion can displace it. Do not claim nobody rang or infer identity. No viewer or media fetch for this question. |
| “Show the doorbell” / “Show doorbell recordings” | Require a separate tap and recheck the doorbell before delegating to the existing viewer. Never send frames, thumbnails, recordings, access URLs or credentials to a model or speaker. No automatic casting. |

**4.7.5 update.** The app now reads boost status from fresh telemetry without calling Assist. See [release evidence and timing definitions](HALO_HANDOVER_4.7.5.md). Earlier evidence below applies to 4.7.4.

**Heating caveat for other callers.** The shared automation uses a greater-than-60-second cooldown. A status check can postpone a start. Diagnose wording, local sentence match and guard refusal separately. Consider separating read-only status from start throttling after review and explicit HA approval. Never weaken the safety checks to make a demonstration work.

## Acceptance queue

- **Automated evidence** — 210 dashboard tests and 25 focused browser tests passed with overlap. Android tests, assembly, Family signing, recovery, navigation, calendar and public HTML plus 43 assets passed. The main Android job needed an unchanged retry after dependency retrieval failed. See the release and preview links for runs. [Voice tests](../tests/halo-voice.test.cjs) include synthetic sockets and audio. Keep assertions on all commands.
- **Emulator evidence** — Two isolated Android 15 journeys passed. Simulated recognition covered unavailable speech, listening cancellation and disconnected TV routing. Rotation, TV management return, shared navigation and restart were exercised. No actual room audio, speaker quality, live playback or physical smoothness measured.
- **Physical work outstanding** — Confirm the installed label after update, rotation, reload and relaunch. Check the phone first, then tablet and Chromecast with LG. Test all four screens in both applicable orientations, six themes, Original and 60:30:10, stationary banner, keyboard, Back, remote focus and no tab-selection bounce. Verify permission denial, missing model, interruption, backgrounding, stopped audio, reduced motion and no duplicate submission. Check an existing conversation after reconnect.
- **Measure before changing** — Separate tap to listening, speech end to final text, intent latency, speech generation and first audible output. Compare typed versus spoken and cold versus warm using synthetic inputs. Record aggregate timing and failure stage only. Repeat normal startup, retry, HA freshness, reconnect and resume checks under comparable network conditions. VPN correlation is a hypothesis. No load tests on household services.
- **Restricted physical tests** — Obtain explicit approval before any live HA change, heating action, TV command or camera access. With fixtures first, test invalid durations, negation, stale gateway, cooldown, ambiguous players, changed state, dismissed confirmation, motion after ring and a disconnected viewer. Once separately approved, check actual first frame and received frames, recording retrieval, thumbnails and playback. Preserve recordings and both integrations. A connected socket alone does not prove video delivery.

## Echo feasibility and next phase

Consult the [upstream README at review time](https://github.com/Gamer92000/echo-dot-assist/blob/8d865d47437200808b7a138d60b5e6d3e92c40d5/README.md) and [model matrix](https://github.com/Gamer92000/echo-dot-assist/blob/8d865d47437200808b7a138d60b5e6d3e92c40d5/devices/MODELS.md). Recheck current support before deciding. The following are upstream claims, not device acceptance. Purchase year alone cannot identify hardware.

| Candidate | Decision |
| --- | --- |
| Echo Dot 2 | RS03QR is listed. First candidate for a feasibility review if confirmed. |
| Echo Dot 3 | D9N29T is listed with firmware restrictions and invasive hardware work. C78MP8 refresh and 36EBT3 clock variant are excluded in the reviewed README. Defer. |
| Echo Show 8 | First-generation C7H6N3 and second-generation A8H3N2 are listed. Screen features are experimental. A satellite display does not automatically run Halo or provide a private viewer. Start with generic feedback only. |
| Original Echo | Verify the label. The listed second-generation XC56PY does not establish first-generation support. Leave unidentified hardware untouched. |

The upstream project replaces the Alexa client and describes ESPHome by default or Wyoming with fewer features. Claude is mentioned in the development history. The conversation provider is chosen in HA. A local satellite can still invoke cloud processing. Wake detection involves listening and a custom “Halo” model has not been validated. Keep it deferred.

The documented initial host is a physical Linux PC with direct USB. A phone, HA OS appliance or cloud runner is not a verified substitute. Treat hardware conversion as a separate decision with possible data loss, loss of Alexa, network exposure and permanent device damage. No modifications or third-party installation on the HA host. If a suitable host and acceptable recovery path are unavailable, continue with tap-to-talk or assess a supported HA satellite.

1. Collect only model codes and software versions privately. Recheck compatibility, rollback, mute, physical indicators, local network isolation, speech dependencies and whether the owner accepts replacing Alexa.
2. Prototype a synthetic room in HA design first. Use a minimal local intent set and a separate assistant where practical. Recheck global exposures and enforce restrictions independently of model instructions. Anyone nearby can speak. Start with read-only, non-sensitive answers. Reassess list access, edits and heating before shared use.
3. Keep screen-confirmed TV and viewer routes app-only. Consider generic doorbell chimes and explicitly room-bound playback later. No private calendar readout, visitor information, automatic camera display or bypass of confirmation. Evaluate Music Assistant and Bluetooth separately.
4. Measure latency, offline behaviour, accidental activations, mute, interruption, recovery and duplicate commands before discussing expansion. No device conversion, speaker rollout or new release is authorised by this handover.

Follow [release instructions](../AGENTS.md), [Family signing](HALO_FAMILY_SIGNING.md) and [device checklist](HALO_HANDOVER_4.5.5.md). Carry forward the [shared TV release](HALO_HANDOVER_4.7.2.md), [startup and recovery work](HALO_HANDOVER_4.7.0.md), Netflix TV and all streaming shortcuts, NOW Ireland Sky Sports Main Event and TNT Sports 1 research. Samsung profile automation remains paused. No Accessibility automation.
