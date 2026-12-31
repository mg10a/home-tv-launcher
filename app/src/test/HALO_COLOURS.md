# Halo colour regression checks

Run from the repository root with the Android workflow toolchain.

```sh
gradle -Pandroid.useAndroidX=true :app:testReleaseUnitTest --tests 'uk.homecinema.launcher.TvPageTest' --no-daemon
node --test tests/launcher-version.test.cjs tests/production-launcher.test.cjs
```

The browser checks require Playwright and Chromium. TvPageTest compares saved startup colours with the TV activity for each theme. The browser checks compare the web panel and accent values with the Android constants, exercise the appearance switch and verify old preferences. Run both suites when either palette changes.

Physical acceptance is separate. Start with Original, choose Golden Hour in 60:30:10, save, reopen, visit all four tabs and restore Original. Confirm settings survive and focus is readable against translucent surfaces. No playback or home controls are needed.
