// Renders assets/icon.svg to extension/icons/icon-{16,32,48,128}.png with Chromium.
// Needs playwright-core (npm install && npx playwright install chromium).
const { chromium } = require('playwright-core');
const path = require('path');
const fs = require('fs');
const ROOT = path.resolve(__dirname, '..');
(async () => {
  const browser = await chromium.launch({ channel: 'chromium' });
  const page = await browser.newPage({ deviceScaleFactor: 1 });
  for (const s of [16, 32, 48, 128]) {
    await page.setViewportSize({ width: s, height: s });
    const svg = fs.readFileSync(path.join(ROOT, 'assets', 'icon.svg'), 'utf8')
      .replace('<svg ', `<svg width="${s}" height="${s}" style="display:block" `);
    await page.setContent(`<html><body style="margin:0;background:transparent">${svg}</body></html>`);
    await page.screenshot({ path: path.join(ROOT, 'extension', 'icons', `icon-${s}.png`), omitBackground: true });
  }
  await browser.close();
})();
