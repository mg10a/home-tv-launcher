# Halo Family 4.4.1 · Living room power

Family version code 441. The [4.4.0 selector guide](HALO_FAMILY_4.4.0.md) applies with the following power changes.

## TV controls

With Home Assistant connected, choose Netflix TV → Turn on TV. This calls the existing private script with operation power and no viewer, title or remote keys. It expects status on after Home Assistant confirms both the LG and the Chromecast. It leaves Netflix navigation alone. The button then offers a return to the profile list.

The private script now also checks power for switch and watch, including requests from 4.4.0. Menu and preview return before any power action. On standby the script requests remote.turn_on without an activity. When only the TV is off, a second LG control reporting off can be asked to turn it on. No toggle. Wait up to 25 seconds for both the Chromecast and primary LG player to be on. On timeout stop before Netflix. A TV powered off at the wall cannot be woken this way. The status check cannot guarantee a particular HDMI input or Netflix profile. Existing PIN and parental control guidance still applies.

The new app waits up to 75 seconds for power and playback requests and 12 seconds for the menu. A timed-out UI does not cancel the script. Check the TV before trying again.

## Verification

A standalone Chromecast wake from standby brought the primary LG entity online on the Google input about five seconds after the Chromecast. The second LG status source lagged. The updated script returned on for a power-only request when both devices were already awake. Menu and profile preview checks left playback alone. Test a complete cold-start request from the signed app separately. The independent LG-only fallback remains unverified.

## Samsung local playback

Routines+ lists Touch Macro in the [Galaxy Store](https://galaxystore.samsung.com/detail/com.samsung.android.app.routineplus). Availability depends on device and software. A user-recorded tap sequence depends on the initial screen, orientation, current profile and loading times. It cannot confirm which profile Netflix selected. No local macros, notification interception, accessibility services, overlay or debugging permissions are enabled by this release.
