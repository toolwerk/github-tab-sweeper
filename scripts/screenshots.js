// Renders the README screenshots (docs/screenshots/) and the Chrome Web Store images (store/).
// Loads the extension in Playwright's Chromium, opens sample issues and PRs from cli/cli,
// screenshots the popup in dark and light, then composes the store slides from store/slides.html.
// Needs: npm install && npx playwright install chromium
const { chromium } = require('playwright-core');
const path = require('path'), fs = require('fs'), os = require('os');

const ROOT = path.resolve(__dirname, '..');
const EXT = path.join(ROOT, 'extension');
const SHOTS = path.join(ROOT, 'docs', 'screenshots');
const STORE = path.join(ROOT, 'store');
const SCALE = 3;

// Mix of states, two issue/PR pairs and one open issue with a closed PR.
const URLS = [
  'https://github.com/cli/cli/issues/15231', 'https://github.com/cli/cli/pull/15238',
  'https://github.com/cli/cli/issues/15174', 'https://github.com/cli/cli/pull/15175',
  'https://github.com/cli/cli/issues/15186', 'https://github.com/cli/cli/pull/15221',
  'https://github.com/cli/cli/pull/15100', 'https://github.com/cli/cli/issues/15027',
  'https://github.com/cli/cli/issues/14843', 'https://github.com/cli/cli/issues/15121',
  'https://github.com/cli/cli/pull/15111', 'https://github.com/cli/cli/pull/14927',
  'https://github.com/cli/cli/pulls',
];

async function popupShot(ctx, id, scheme) {
  const pop = await ctx.newPage();
  await pop.emulateMedia({ colorScheme: scheme });
  await pop.setViewportSize({ width: 460, height: 600 });
  await pop.goto(`chrome-extension://${id}/popup.html`);
  await pop.waitForFunction(() => {
    const t = document.getElementById('list').textContent;
    return t && !t.includes('Scanning');
  });
  await pop.evaluate(() => { document.querySelector('main').style.maxHeight = 'none'; });
  const h = await pop.evaluate(() => document.body.scrollHeight);
  await pop.setViewportSize({ width: 460, height: h });
  const file = path.join(SHOTS, `popup-${scheme}.png`);
  await pop.screenshot({ path: file });
  const meta = await pop.evaluate(() => {
    const box = el => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; };
    const head = box(document.querySelector('header')), sum = box(document.getElementById('summary'));
    return {
      w: document.body.clientWidth, h: document.body.scrollHeight,
      header: { x: 0, y: 0, w: head.w, h: sum.y + sum.h },
      groups: [...document.querySelectorAll('.group')].map(g => ({ text: g.innerText, box: box(g) })),
      badge: document.querySelectorAll('#list input[data-key]:checked').length,
    };
  });
  await pop.close();
  return { src: 'file://' + file, scale: SCALE, ...meta };
}

async function slide(ctx, name, size, data) {
  const p = await ctx.newPage();
  await p.setViewportSize(size);
  await p.goto('file://' + path.join(STORE, 'slides.html'));
  await p.evaluate(([n, d]) => render(n, d), [name, data]);
  await p.screenshot({ path: path.join(STORE, `${name}.png`) });
  await p.close();
}

(async () => {
  const ctx = await chromium.launchPersistentContext(fs.mkdtempSync(path.join(os.tmpdir(), 'gts-')), {
    headless: true, channel: 'chromium', locale: 'en-US', deviceScaleFactor: SCALE,
    args: [`--disable-extensions-except=${EXT}`, `--load-extension=${EXT}`],
  });
  const sw = ctx.serviceWorkers()[0] || await ctx.waitForEvent('serviceworker');
  const id = sw.url().split('/')[2];
  for (const u of URLS) { const p = await ctx.newPage(); await p.goto(u, { waitUntil: 'load' }); }
  await new Promise(r => setTimeout(r, 4000));

  const dark = await popupShot(ctx, id, 'dark');
  const light = await popupShot(ctx, id, 'light');
  console.log(dark.groups.map(g => g.text.split('\n')[0]).join('\n'));

  // README image: toolbar with badge above the popup.
  const ov = await ctx.newPage();
  await ov.setViewportSize({ width: 760, height: 1200 });
  await ov.goto('file://' + path.join(SHOTS, 'overview.html'));
  await ov.evaluate(n => { document.getElementById('n').textContent = n; }, String(dark.badge));
  await ov.waitForFunction(() => document.getElementById('p').complete);
  const oh = await ov.evaluate(() => Math.ceil(document.body.getBoundingClientRect().height));
  await ov.setViewportSize({ width: 760, height: oh });
  await ov.screenshot({ path: path.join(SHOTS, 'overview.png') });
  await ov.close();

  // Store images are rendered at 1x so they come out at the exact sizes the store asks for.
  const ctx1 = await chromium.launch({ channel: 'chromium' }).then(b => b.newContext({ deviceScaleFactor: 1 }));
  const data = {
    dark, light, icon: 'file://' + path.join(EXT, 'icons', 'icon-128.png'),
    // Real Brave window with tabs from cli/cli, before and after closing.
    before: 'file://' + path.join(STORE, 'source', 'brave-before.png'),
    after: 'file://' + path.join(STORE, 'source', 'brave-after.png'),
  };
  const shot = { width: 1280, height: 800 };
  for (const [i, n] of ['before', 'after', 'groups', 'open', 'themes'].entries()) {
    await slide(ctx1, n, shot, data);
    fs.renameSync(path.join(STORE, `${n}.png`), path.join(STORE, `screenshot-${i + 1}-${n}.png`));
  }
  await slide(ctx1, 'tile', { width: 440, height: 280 }, data);
  fs.renameSync(path.join(STORE, 'tile.png'), path.join(STORE, 'promo-small-440x280.png'));
  await slide(ctx1, 'marquee', { width: 1400, height: 560 }, data);
  fs.renameSync(path.join(STORE, 'marquee.png'), path.join(STORE, 'promo-marquee-1400x560.png'));

  await ctx1.browser().close();
  await ctx.close();
})().catch(e => { console.error(e); process.exit(1); });
