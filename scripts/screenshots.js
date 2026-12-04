// Renders docs/screenshots/popup.png and store-1280x800.png: loads the extension in
// Playwright's Chromium, opens sample tabs from cli/cli and screenshots the popup.
// Needs playwright-core (npm i -D playwright-core && npx playwright install chromium).
// The store image comes out at 2x; scale it to 1280x800 afterwards.
const { chromium } = require('playwright-core');
const path = require('path');
const EXT = path.resolve(__dirname, '..', 'extension');
const OUT = path.resolve(__dirname, '..', 'docs', 'screenshots');
const PROFILE = require('fs').mkdtempSync(path.join(require('os').tmpdir(), 'gts-'));
(async () => {
  const ctx = await chromium.launchPersistentContext(PROFILE, {
    headless: true, channel: 'chromium', colorScheme: 'dark', locale: 'en-US', deviceScaleFactor: 2,
    args: [`--disable-extensions-except=${EXT}`, `--load-extension=${EXT}`],
  });
  // MV3 without background: get id from extensions page
  const p0 = await ctx.newPage();
  await p0.goto('chrome://extensions');
  const id = await p0.evaluate(async () => (await chrome.management.getAll()).find(e => e.name === 'GitHub Tab Sweeper').id);
  const urls = [
    'https://github.com/cli/cli/issues/15174',
    'https://github.com/cli/cli/pull/15175',
    'https://github.com/cli/cli/issues/14843',
    'https://github.com/cli/cli/issues/15231',
    'https://github.com/cli/cli/pull/15238',
    'https://github.com/cli/cli/issues/15121',
    'https://github.com/cli/cli/issues/15027',
    'https://github.com/cli/cli/pull/15111',
    'https://github.com/cli/cli/pull/15100',
    'https://github.com/cli/cli/pull/15180',
    'https://github.com/cli/cli/pull/14927',
    'https://github.com/cli/cli/pulls',
  ];
  for (const u of urls) { const p = await ctx.newPage(); await p.goto(u, { waitUntil: 'load' }); }
  await new Promise(r => setTimeout(r, 4000));
  const pop = await ctx.newPage();
  await pop.setViewportSize({ width: 460, height: 600 });
  await pop.goto(`chrome-extension://${id}/popup.html`);
  await pop.waitForFunction(() => document.getElementById('list').textContent && !document.getElementById('list').textContent.includes('Scanning'));
  await pop.evaluate(() => { const d = document.getElementById('unknownBox'); if (d) d.open = true; });
  const h = await pop.evaluate(() => document.body.scrollHeight);
  await pop.setViewportSize({ width: 460, height: h });
  await pop.screenshot({ path: path.join(OUT, 'popup.png'), deviceScaleFactor: 2 });
  console.log(await pop.evaluate(() => document.body.innerText));
  const promo = await ctx.newPage();
  await promo.setViewportSize({ width: 1280, height: 800 });
  await promo.goto('file://' + path.join(OUT, 'promo.html'));
  await promo.screenshot({ path: path.join(OUT, 'store-1280x800.png') });
  await ctx.close();
})().catch(e => { console.error(e); process.exit(1); });
