> Retired. Do not enable the old services. [4.3.0](HALO_FAMILY_4.3.0.md) removes all profile inspection and automation.

# Samsung profile inspection · 4.2.2

This separate temporary preview uses uk.homecinema.launcher.inspect.family. Keep old installations. Disable Halo profile picker under 4.2.1 before enabling the 4.2.2 service. Use Shows → Manage to export/import your private viewer library or enter exact names locally. Android accessibility permissions do not transfer.

## Device test

1. Choose a viewer. Open Shows → Profile diagnostics. Enable Halo profile picker 4.2.2 for Halo Family 4.2.2 in Android accessibility settings. Check Connected.
2. Leave modes Off. Select Inspect beside Netflix, wait on the chooser for a few seconds and return to Halo. Repeat for BBC iPlayer. Inspect uses the normal app launch, not a title link. If the app bypasses the picker, open it manually.
3. For Prime Video, pause briefly on the existing profile and then manually open the profile chooser during the same 25-second inspection. Stop there. Do not sign in or enter PINs. Disney+ can stay off.
4. Details shows each service report. Review and copy report combines the latest results. Paste that text for troubleshooting. Keep Private labels on the phone. Clear results when done and disable accessibility if no longer needed.

## Interpretation

Inspect is a one-shot read-only path, independent of the existing 12-second automation and its stricter checks. Normal tests can replace inspection results. Android only exposes part of some interfaces. The sample is bounded to 240 nodes, 32 levels and the requested package. The first and five most recent distinct summaries are kept. Counts are per scan, not a total of different profile names. Text and accessibility descriptions may both label a node. An exact match is case-sensitive after trimming. Near matches include differences in case and a name embedded in longer text. Distance 0 is a clickable node and 1 means its parent is clickable. The 4.2.1 rule shows the older eligibility decision for the sample, without sending an action. Input fields or protected labels stop inspection. A match does not verify the active account.

The private view shows selected short labels from the latest relevant sample. It omits email-like strings, long numbers and URLs and may include names. Samples stay in memory for five minutes or until cleared or replaced. A private dialog closes after one minute. Fixed summaries persist in private preferences. No screenshot, remote upload, sign-in automation, or change to HA. Sharing is manual. Keep exported library JSON private.
