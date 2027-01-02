# Web 4.2.18 · Halo Android 4.7.5 (475) · 2 January 2027

Read [Web 4.2.17](HALO_WEB_4.2.17.md), [4.7.5](HALO_HANDOVER_4.7.5.md), [voice continuation](HALO_VOICE_CONTINUATION.md), [release rules](../AGENTS.md) and [signing](HALO_FAMILY_SIGNING.md). This deployment changes only the web dashboard. Keep Family on the last signed version. Verify both numbers after relaunch.

## Changes

- Prefer complete cloud temperature and humidity pairs for the two affected meter tiles, details and history. Use the original mapped pair when available if the preferred pair is incomplete. Do not combine channels across sources. Existing Bluetooth entries and recorder data stay in place. Switching sources does not merge their histories. Check current readings after reconnect.
- A stale thermostat report can block an otherwise valid one-hour start. Offer an explicit refresh-only tap when the gateway and diagnostic control are available. Check the same socket on confirmation, suppress repeated refreshes and never send or replay heat after wake. Recheck status before a new deliberate request. All existing HA safety checks remain in force. No periodic battery wake or cloud polling change.
- The fire panel requests available actions on opening. It requires a configured administrator session and an explicit second tap per command. No automatic retry, no inferred power state and no voice or script exposure through the bridge. Missing mappings are disabled. The bridge uses the existing authenticated cloud client. If its private device-list interface changes, recheck compatibility before upgrading. Revalidate the account, hub and custom remote before dispatch. Keep all labels, account data, HA traces and credentials out of Git.

## Verification

[Dashboard](https://github.com/mg10a/home-tv-launcher/actions/runs/53321239429) passed 212 tests. [Focused browser](https://github.com/mg10a/home-tv-launcher/actions/runs/53321248514) passed 25 overlapping tests. The isolated Python fixture used simulated devices, all five commands, duplicate calls and invalid bindings. These checks cannot verify IR reception. The physical phone, tablet and TV acceptance queue remains open. Never send fire or heating commands during routine checks.

[Production source](https://github.com/mg10a/home-tv-launcher/commit/79dd2ec53e4424700301be75157132fe9f06be66) passed [main build](https://github.com/mg10a/home-tv-launcher/actions/runs/53322306962), dashboard, calendar, recovery and navigation checks. [Hosted verification](https://github.com/mg10a/home-tv-launcher/actions/runs/53322314868) matched HTML and 43 versioned resources on an unchanged retry after a transient HTTP 503. Public footer checked separately.

[Optional HA component and offline test](https://github.com/mg10a/home-tv-launcher/tree/review/halo-ir-adapter/ha) are maintained separately. Presence of the panel does not establish a working server-side mapping. Confirm custom remote discovery, exact button names and the permitted use of each action privately before enabling or testing. No automatic household action is authorised.
