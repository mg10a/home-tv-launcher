const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require('playwright');

for (const entry of ['index.html', 'dev/index.html', 'dev/']) {
  test(`${entry}: real script loading, JPEG ACK and close cleanup`, {timeout: 60000}, async () => {
    const browser = await chromium.launch({headless: true, args: ['--no-sandbox']});
    try {
      const page = await browser.newPage({viewport: {width: 412, height: 915}, serviceWorkers: 'block'});
      const errors = [], loaded = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.origin !== 'https://halo.test') return route.abort();
        const file = path.resolve(process.cwd(), '.' + url.pathname + (url.pathname.endsWith('/') ? 'index.html' : ''));
        if (!file.startsWith(process.cwd() + path.sep) || !fs.existsSync(file)) return route.abort();
        if (/(eufy-(camera|live)|ha-(auth|connection))\.js$/.test(file)) loaded.push(path.basename(file));
        return route.fulfill({path: file});
      });
      await page.addInitScript(() => { if (location.pathname.includes('/dev/') || location.pathname === '/index.html') localStorage.setItem('halo-test-retained-setting', 'preserved'); });
      await page.goto('https://halo.test/' + entry, {waitUntil: 'load'});
      if (entry.startsWith('dev/')) await page.waitForURL('https://halo.test/');
      await page.waitForFunction(() => typeof eufyStartLive === 'function' && typeof openEufyOverlay === 'function');
      assert.equal(await page.evaluate(() => localStorage.getItem('halo-test-retained-setting')), 'preserved');
      assert.deepEqual(loaded.sort(), ['eufy-camera.js', 'eufy-live.js', 'ha-auth.js', 'ha-connection.js']);
      assert.deepEqual(errors, [], 'Initial page execution must not fail');
      const result = await page.evaluate(() => {
        window.testEufySent = [];
        haStates = {
          'camera.doorbell': {state: 'idle', attributes: {viewer_card: true}},
          'camera.doorbell_dev': {state: 'unavailable', attributes: {viewer_card: true, viewer_dev_bridge: true}},
          'sensor.doorbell_battery': {state: '73', attributes: {}},
          'sensor.doorbell_dev_battery': {state: 'unavailable', attributes: {}}
        };
        haVerified = true;
        if (typeof haStatesReady !== 'undefined') haStatesReady = true;
        haSocket = {readyState: 1, send(raw) {
          const message = JSON.parse(raw);
          window.testEufySent.push(message);
          // Resolve ordinary commands; watch subscriptions remain until close.
          if (message.type === 'eufy_viewer/ack') queueMicrotask(() =>
            eufyWsPending.get(message.id)?.({success: true, result: {accepted: true}}));
        }};
        openEufyOverlay();
        const canvas = document.createElement('canvas'); canvas.width = 2; canvas.height = 2;
        const jpeg = canvas.toDataURL('image/jpeg').split(',')[1];
        eufyLiveEvent({event: {type: 'frame', jpeg, sequence: 1}});
        return {camera: eufyCameraEntity(), battery: eufyBattery()};
      });
      assert.deepEqual(result, {camera: 'camera.doorbell', battery: '73%'});
      await page.waitForFunction(() => window.testEufySent.some(m => m.type === 'eufy_viewer/ack'));
      const finished = await page.evaluate(() => {
        const shown = !document.getElementById('eufyStill').classList.contains('hidden');
        closeEufyOverlay();
        return {shown, messages: window.testEufySent, active: eufyLiveActive,
          subscription: eufyLiveSubscription, timer: eufyLiveGuard, retry: eufyLiveRetryTimer};
      });
      const watches = finished.messages.filter(m => m.type === 'eufy_viewer/watch');
      assert.equal(watches.length, 1);
      assert.equal(watches[0].entity_id, 'camera.doorbell');
      assert.equal(watches[0].transport, 'jpeg');
      assert.ok(finished.messages.some(m => m.type === 'unsubscribe_events' && m.subscription === watches[0].id));
      assert.equal(finished.shown, true);
      assert.equal(finished.active, false);
      assert.equal(finished.subscription, null);
      assert.equal(finished.timer, null);
      assert.equal(finished.retry, null);
      assert.deepEqual(errors, []);
    } finally { await browser.close(); }
  });
}
