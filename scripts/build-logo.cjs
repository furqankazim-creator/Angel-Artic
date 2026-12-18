// Builds every logo file from one source: assets/brand/angel-artic-logo-wide-source.png
// (the wide logo: winged speech bubble with halo and star, plus "Angel Artic").
// To change the logo, replace that file and run:  node scripts/build-logo.cjs   (needs Playwright's Chromium)
//
// 1. Recolours the logo to the app's exact palette (src/theme.ts) and keeps its transparent background.
// 2. Splits it into the full logo (symbol + name) and the symbol alone.
// 3. Writes every size the app, website and stores need:
//    - full logo: store/brand/logo-horizontal.png, assets/brand/angel-artic-logo-wide.png
//    - symbol:    splash (same as the top bar), app icon and store icons (on the app's cream, since stores need a filled square),
//                 Android adaptive and themed icons, favicon, in-app header mark, store/brand/logo-mark.png
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const SRC = path.join(ROOT, 'assets/brand/angel-artic-logo-wide-source.png');
const PALETTE = { violet: [108, 92, 231], teal: [0, 184, 169], coral: [255, 107, 107], sunny: [255, 201, 60] };
const CREAM = [255, 250, 238]; // inside the speech bubble
const BG = '#FFF9F0'; // the app's background colour: app icon, splash and Android icon background

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const data = 'data:image/png;base64,' + fs.readFileSync(SRC).toString('base64');

  const out = await page.evaluate(async ({ data, PALETTE, CREAM, BG }) => {
    const img = new Image(); img.src = data; await img.decode();
    const W = img.width, H = img.height;
    const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
    const png = (c) => c.toDataURL('image/png');

    // 1. Recolour: every coloured pixel snaps to the nearest app colour by hue. Anti-aliased edges
    //    keep their mix with the cream, so edges stay smooth.
    const src = canvas(W, H), sx = src.getContext('2d'); sx.drawImage(img, 0, 0);
    const d = sx.getImageData(0, 0, W, H), p = d.data;
    const hue = ([r, g, b]) => {
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b), dd = mx - mn; if (!dd) return 0;
      let h = mx === r ? ((g - b) / dd) % 6 : mx === g ? (b - r) / dd + 2 : (r - g) / dd + 4;
      h *= 60; return h < 0 ? h + 360 : h;
    };
    const pal = Object.values(PALETTE).map((rgb) => ({ rgb, h: hue(rgb), sat: Math.max(...rgb) - Math.min(...rgb) }));
    const hd = (a, b) => { const v = Math.abs(a - b) % 360; return v > 180 ? 360 - v : v; };
    for (let i = 0; i < p.length; i += 4) {
      if (!p[i + 3]) continue;
      const rgb = [p[i], p[i + 1], p[i + 2]], sat = Math.max(...rgb) - Math.min(...rgb);
      if (sat < 40) continue;
      const h = hue(rgb), near = pal.reduce((a, b) => (hd(h, b.h) < hd(h, a.h) ? b : a));
      const t = Math.min(1, sat / near.sat);
      for (let k = 0; k < 3; k++) p[i + k] = Math.round(near.rgb[k] * t + CREAM[k] * (1 - t));
    }
    sx.putImageData(d, 0, 0);

    // 2. Find the artwork, and the gap between the symbol and the word "Angel".
    const solid = (i, j) => p[(j * W + i) * 4 + 3] > 8;
    let x0 = W, y0 = H, x1 = 0, y1 = 0;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (solid(i, j)) { x0 = Math.min(x0, i); y0 = Math.min(y0, j); x1 = Math.max(x1, i); y1 = Math.max(y1, j); }
    const colEmpty = (i) => { for (let j = y0; j <= y1; j++) if (solid(i, j)) return false; return true; };
    let gap = -1;
    for (let i = x0 + 50; i < x1 && gap < 0; i++) { let run = 0; while (i + run < x1 && colEmpty(i + run)) run++; if (run > 30) gap = i; else i += run; }
    // Symbol box: its own rows only (the name is shorter than the symbol).
    let sy0 = H, sy1 = 0, sx1 = 0;
    for (let j = y0; j <= y1; j++) for (let i = x0; i < gap; i++) if (solid(i, j)) { sy0 = Math.min(sy0, j); sy1 = Math.max(sy1, j); sx1 = Math.max(sx1, i); }
    const box = { wide: [x0, y0, x1 + 1, y1 + 1], mark: [x0, sy0, sx1 + 1, sy1 + 1] };

    // Draw a box of the recoloured logo into a new canvas, fitted inside fitW x fitH at the centre.
    const place = (name, w, h, fitW, fitH, bg) => {
      const c = canvas(w, h), x = c.getContext('2d');
      if (bg) { x.fillStyle = bg; x.fillRect(0, 0, w, h); }
      const [a, b, e, f] = box[name], bw = e - a, bh = f - b, s = Math.min(fitW / bw, fitH / bh);
      x.imageSmoothingQuality = 'high';
      x.drawImage(src, a, b, bw, bh, (w - bw * s) / 2, (h - bh * s) / 2, bw * s, bh * s);
      return c;
    };
    // Trimmed copy with a margin, at full resolution.
    const trimmed = (name, m) => { const [a, b, e, f] = box[name]; return place(name, e - a + 2 * m, f - b + 2 * m, e - a, f - b); };

    // Android themed icon: the symbol in one colour (white; the phone tints it).
    const mono = (() => {
      const c = place('mark', 1024, 1024, 590, 590), x = c.getContext('2d'), q = x.getImageData(0, 0, 1024, 1024);
      for (let i = 0; i < q.data.length; i += 4) {
        // The cream inside of the bubble becomes a hole, so the sound bars still read in one colour.
        const light = Math.min(q.data[i], q.data[i + 1], q.data[i + 2]);
        if (light > 200) q.data[i + 3] = Math.round(q.data[i + 3] * Math.max(0, (235 - light) / 35));
        q.data[i] = q.data[i + 1] = q.data[i + 2] = 255;
      }
      x.putImageData(q, 0, 0); return c;
    })();
    const solidBg = (() => { const c = canvas(1024, 1024), x = c.getContext('2d'); x.fillStyle = BG; x.fillRect(0, 0, 1024, 1024); return c; })();

    return {
      // Full logo with the name
      'assets/brand/angel-artic-logo-wide.png': png(trimmed('wide', 16)),
      'store/brand/logo-horizontal.png': png(trimmed('wide', 16)),
      // Symbol alone (the logo in the top bar)
      // Splash: Android 12+ shows only the middle of this image (a circle 2/3 its width), so the logo
      // sits small in the middle with clear space round it; app.json imageWidth 288 is Android's full icon size.
      'assets/splash-icon.png': png(place('mark', 1200, 1200, 620, 620)),
      'assets/brand/angel-artic-mark.png': png(trimmed('mark', 16)),
      'store/brand/logo-mark.png': png(place('mark', 1024, 1024, 960, 960)),
      'assets/brand/logo-mark-256.png': png(place('mark', 256, 256, 252, 252)),
      'assets/favicon.png': png(place('mark', 96, 96, 94, 94)),
      // Square app and store icons: the symbol on the app's cream (stores need a filled square)
      'assets/icon.png': png(place('mark', 1024, 1024, 900, 900, BG)),
      'assets/app-store-icon-1024.png': png(place('mark', 1024, 1024, 900, 900, BG)),
      'assets/google-play-icon-512.png': png(place('mark', 512, 512, 450, 450, BG)),
      // Android adaptive icon: the symbol inside the safe zone, so no phone's mask clips it
      'assets/android-icon-foreground.png': png(place('mark', 1024, 1024, 590, 590)),
      'assets/android-icon-background.png': png(solidBg),
      'assets/android-icon-monochrome.png': png(mono),
      _info: JSON.stringify({ W, H, box, gap }),
    };
  }, { data, PALETTE, CREAM, BG });

  console.log(out._info); delete out._info;
  for (const [file, url] of Object.entries(out)) {
    fs.writeFileSync(path.join(ROOT, file), Buffer.from(url.split(',')[1], 'base64'));
    console.log('wrote', file);
  }
  await browser.close();
})();
