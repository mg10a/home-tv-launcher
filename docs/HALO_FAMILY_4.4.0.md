# Halo Family 4.4.0 · Netflix on the living room TV

This is an update for the stable Family preview only (version code 440). The hosted dashboard, production package, Shows preview and signing workflow stay unchanged. No accessibility, overlay or debugging permissions. The production launcher and Family preview have independent HA sessions.

## Use

Connect Home Assistant in Halo Family and select **Netflix TV** beside Shows, in the viewer menu or in Shows. Choose a viewer, then the assigned programme or **Switch profile only**. The first three positions have programme shortcuts. The fourth is profile only. The local Shows viewer preselects a matching display name when present. Choosing a TV profile does not modify the local viewer or reassign a library item. Normal Netflix, iPlayer and Prime tiles retain their local launch behaviour.

The default assumes Netflix is signed in and in playback or its main browsing UI. For a visible profile chooser, change Starting screen to **Profile picker**. This shorter path requires Netflix in front. Stop and use the physical remote for PINs, sign-in or unexpected screens. Keep Netflix parental controls in place. Home Assistant sees the active app, not the highlighted control or active profile. It cannot certify a child is in the right profile. An incorrect profile order can open a title under another viewer. Check on the TV. Hiding the progress panel does not cancel the remote commands.

## Private configuration and interface

The existing authenticated dashboard WebSocket dispatcher sends a call_service message to script.halo_netflix_tv with return_response enabled. The Family asset loads only on the trusted launcher. No HA URLs, account names or keys are bundled. Do not copy household data into this repo.

The installed HA script owns the ordered four-entry people list. Each entry has name, title and netflix (numeric title ID as a string). Leave both title and netflix empty for profile-only. Change the private list when the on-screen order changes. Back up this script in HA. The existing individual timing tests remain available as rollback references.

- operation menu returns people without sending buttons. This is the default.
- operation preview with slot 1–4 and boolean picker returns keys and title_id without driving the TV. Check all routes here after changes.
- operation switch sends the selected sequence. operation watch also waits two seconds and requests the private title via the Netflix HTTPS title link with ?source=30. Only the slot and picker flag are sent by the client. A successful response contains status sent. Missing responses and errors must never trigger automatic retries.
- Require the remote on. When necessary open netflix:// and wait up to 15 seconds for com.netflix.ninja, then allow three seconds to settle. Cold start is experimental. The TV can present the picker on its own. Check foreground before each command and before requesting a programme. Run in single mode.

## Timing and tests

The normal sequence starts with four Back, six Left and OK. Both paths use four Up, slot minus one Down and OK. Each call finishes before the next delay begins. Wait 10 ms after each Back and Left, 20 ms otherwise, with no delay after the final key. These are extra waits, not delivery intervals. The standalone third-position test took 7.52 seconds from playback and the viewer confirmed the change. Title launch and Netflix loading are additional.

The Chrome selector checks use simulated service responses with the dashboard's TV focus handler. Device checks still needed for the signed APK include Samsung and Chromecast, cold start, opening a title after changing profiles, physical Back and D-pad, and provider PIN screens. Confirm the TV result separately from script traces.
