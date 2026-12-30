const test = require('node:test');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

test('Kia tab and option selections stay green with an independent focus outline', async () => {
  const browser = await chromium.launch({executablePath: process.env.HALO_CHROMIUM, args: ['--no-sandbox']});
  try {
    const page = await browser.newPage();
    await page.route('**/*', route => route.abort());
    await page.setContent('<dialog class="kia-detail" open><nav class="kia-tabs"><button aria-pressed="true">Tab</button></nav><div class="kia-climate-options"><button aria-pressed="true">Option</button><button aria-pressed="false">Other</button></div></dialog>');
    await page.addStyleTag({path:'home-screens.css'});
    for (const [width,height] of [[360,800],[800,400],[800,1280],[1280,800],[960,540],[1920,1080]]) {
      await page.setViewportSize({width,height});
      for (const view of ['overview','climate','controls','readings']) {
        await page.locator('dialog').evaluate((el,v) => el.dataset.view=v, view);
        const colors = await page.locator('button').evaluateAll(nodes => nodes.map(n => getComputedStyle(n).backgroundColor));
        assert.deepEqual(colors.slice(0,2), ['rgb(40, 93, 81)','rgb(40, 93, 81)'], view);
        assert.notEqual(colors[2],colors[0]);
      }
    }
    await page.keyboard.press('Tab');
    assert.equal(await page.locator('button:focus-visible').evaluate(el => getComputedStyle(el).outlineStyle),'solid');
  } finally { await browser.close(); }
});
