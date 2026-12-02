const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const html = fs.readFileSync('dev/index.html', 'utf8');
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];

test('legacy DEV entry is a small forwarder, not a second dashboard', () => {
  assert.equal(scripts.length, 1);
  assert.ok(html.length < 2000);
  assert.ok(!html.includes('eufyStartLive') && !html.includes('haAccessToken'));
  assert.match(html, /<a href="\.\.\/">/);
});
for (const path of ['/home-tv-launcher/dev/', '/home-tv-launcher/dev/index.html']) {
  test(path + ' preserves query/hash on the same origin without touching saved settings', () => {
    const input = new URL('https://halo.test' + path + '?code=fixture&state=fixture-state&v=3.89#family');
    let output;
    const context = vm.createContext({URL, location: {
      href: input.href, search: input.search, hash: input.hash,
      replace(value) { output = new URL(value); }
    }});
    // No storage object is supplied: any access would fail this test.
    vm.runInContext(scripts[0][1], context);
    assert.equal(output.origin, input.origin);
    assert.equal(output.pathname, '/home-tv-launcher/');
    assert.equal(output.search, input.search);
    assert.equal(output.hash, input.hash);
  });
}
