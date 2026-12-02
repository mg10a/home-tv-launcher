// Run from the repository root. Browser checks additionally require Playwright/Chromium.
import {spawnSync} from 'node:child_process';
const files = [
  'tests/eufy-camera-selection.test.cjs', 'tests/eufy-battery.test.cjs',
  'tests/eufy-night.test.cjs', 'tests/eufy-recording-preview.test.cjs',
  'tests/production-launcher.test.cjs', 'tests/eufy-dashboard-dev.test.mjs',
  'dev/tests/eufy-dashboard.test.cjs'
];
if (process.argv.includes('--browser')) files.push('tests/eufy-modules-browser.test.cjs', 'tests/tv-remote-browser.test.cjs');
const result = spawnSync(process.execPath, ['--test', ...files], {stdio: 'inherit'});
if (result.error) console.error(result.error.message);
process.exit(result.status ?? 1);
