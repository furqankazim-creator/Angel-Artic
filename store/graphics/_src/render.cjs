// Renders feature-graphic.html to store/graphics/feature-graphic-1024x500.png (needs Playwright's Chromium).
const path = require('path');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1024, height: 500 }, deviceScaleFactor: 1 });
  await p.goto('file://' + path.join(__dirname, 'feature-graphic.html'));
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(500);
  await p.screenshot({ path: path.join(__dirname, '..', 'feature-graphic-1024x500.png'), omitBackground: false });
  await b.close();
})();
