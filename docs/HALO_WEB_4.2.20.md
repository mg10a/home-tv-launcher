# Web 4.2.20 production · Android 4.7.5 (475)

Continue from [Web 4.2.19](HALO_WEB_4.2.19.md) and follow [release rules](../AGENTS.md). Dashboard only. Leave the Family package, signing branch, HA configuration and existing automation unchanged.

## Microphone

The approved exception applies only to explicit spoken one-hour starts in Halo. The recognised command goes through the same Salus service request as the dashboard button. The start-only path cannot send cancel. This bypasses the Assist conversation pipeline for this intent. A valid older report is allowed for starting, so temperatures and boost state can be out of date. No refresh, replay, delayed action or automatic retry. Never equate service acceptance with confirmed heat.

Require a connected gateway, valid timestamp, ready state, auto or heat mode, frost and boost off, known room temperature from 5 to below 23 °C, and both targets from 5 to 23 °C. Respect an in-flight button command and the 60-second interval since a local start or the HA automation's last reported trigger. Direct starts do not update the automation's timestamp. The local timer does not coordinate separate clients or survive a page reload. Typed starts and cancellation retain the HA guard. Status still needs a recent report. Do not expose this direct path to shared speakers.

## Room details

Remove the secondary header fill and redundant source caption. Keep Hub 2 as the sole Living Room source, even if the prior meter still reports. The eighth room can use a uniquely named temperature and humidity pair matching its bedroom or room label. A vendor rename may leave HA IDs and friendly names unchanged. Verify the new mapping privately after the move. Do not reuse the guest meter or merge histories.

## Verification

[213 dashboard tests](https://github.com/mg10a/home-tv-launcher/actions/runs/53327549980) and [25 overlapping Chromium tests](https://github.com/mg10a/home-tv-launcher/actions/runs/53327558054) passed. Fixtures cover the spoken one-hour route with an older report, rejected calls, duplicate suppression, unavailable and unsafe states, and the two-light landscape layout. [Recovery](https://github.com/mg10a/home-tv-launcher/actions/runs/53327550022), [TV navigation](https://github.com/mg10a/home-tv-launcher/actions/runs/53327549967) and [Android build](https://github.com/mg10a/home-tv-launcher/actions/runs/53327550007) passed. No physical operation verified. Physical layout and handset voice acceptance remain pending. Keep any live appliance tests separate.

## Production

[Web release](https://github.com/mg10a/home-tv-launcher/commit/e2da4e955b105d683426d1085dcd66153617d93a) passed [213 production dashboard tests](https://github.com/mg10a/home-tv-launcher/actions/runs/53328031940), [build](https://github.com/mg10a/home-tv-launcher/actions/runs/53328031747), calendar, controls, recovery and navigation checks. [Public verification](https://github.com/mg10a/home-tv-launcher/actions/runs/53328040942) matched the footer, HTML and all 43 versioned assets. Android remains 4.7.5 (475).

For a deliberately requested physical test, distinguish a service acknowledgement from the thermostat reporting boost on and a separate demand for heat. Verify one-hour expiry. Do not assume an old report proves disconnection or that a connected gateway confirms a command. Avoid repeated starts, refresh polling or changing any live settings during diagnostics.
