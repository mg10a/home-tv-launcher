# Halo UI accessibility review — 2 December 2026

## First incremental change

Room lights previously displayed Off while retaining a nonzero slider position. The slider now runs from 0 (Off, left) to 100 (right). Zero commits light.turn_off; positive values commit light.turn_on with brightness_pct. Dragging alone makes no service call. On/off-only lights retain their toggle.

Room dialogs have an accessible name. Brightness controls expose Off to screen readers and retain visible keyboard focus. Touch room controls and shared close buttons have 44px targets. Inactive climate-series buttons remain readable and use a dashed border as an additional state cue. Room sections scroll when larger controls need more space, instead of clipping the controls. Existing scene, climate and device operations are preserved.

## Review findings still requiring subsequent passes

This is not a WCAG conformance claim. The following require page-by-page browser and assistive-technology verification:

- Family organiser overrides shrink several labels to 8–10px and some controls to 28px. Reflow these layouts before increasing all targets globally.
- Custom overlays need consistent focus trapping, focus restoration and Escape behavior; native dialogs already provide part of this behavior.
- Climate charts should provide a textual range summary or data alternative beyond a generic image label.
- Verify 200% zoom, narrow portrait layouts, text contrast and Android TalkBack across Launcher, Home, Family, calendar, shopping, meals, Kia, Eufy and pet panels.
- Shared close styling exists; ordinary actions still have page-specific overrides. Consolidate only after checking each dense layout and TV remote navigation.

## Multiple Samsung tags

The existing family map already enumerates HA device_tracker entities dynamically. Regression coverage now includes four independent tags alongside the Kia and a person, preserving last-seen timestamps and Kia controls. There is no four-tag hard limit.

Proposed next step, requiring approval for a new live integration: trial Samsung location data alongside Kia, validate car-tag timestamps and coordinates, then choose it as the preferred car location source with explicit source/age display and Kia fallback. Other tags remain independent named items. Keep Kia telemetry and commands unchanged. Store account tokens only in HA; never put tokens, tag identifiers, addresses or location history in this public repository.

Research candidate: https://github.com/saarglobin/smarttags_nextgen_ha at 47d9205, version 0.1.9. Its code provides trackers with coordinates, accuracy and last_seen, plus battery sensors. Active location requests are optional and default off. It uses unofficial Samsung authentication; its README explicitly says the author only tested one tag. Treat multi-tag operation as requiring validation, not a guarantee. Source inspection found no seven-day history import implementation. Existing Samsung app history must not be assumed available to HA. Do not disable encrypted location settings or increase polling to force freshness.

No Samsung integration, account login, location-source switch or live device command is performed by this UI change.
