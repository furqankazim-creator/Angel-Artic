// Builds every logo file from one source image: assets/brand/angel-artic-logo-source.png (1024 x 1024).
// To change the logo, replace that file and run:  node scripts/build-logo.cjs   (needs Playwright's Chromium)
// App icons stay square with the cream background (stores require a filled icon). Everything else
// uses the logo with no background. Writes: app icon, store icons, favicon, splash image, Android adaptive icon layers, in-app header mark,
// and the brand files in store/brand.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const SRC = path.join(ROOT, 'assets/brand/angel-artic-logo-source.png');
const BG = '#FCF7EC'; // the logo's own cream background, also used for the splash and Android icon background

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const data = 'data:image/png;base64,' + fs.readFileSync(SRC).toString('base64');
  const fontB = fs.readFileSync(path.join(ROOT, 'node_modules/@expo-google-fonts/baloo-2/800ExtraBold/Baloo2_800ExtraBold.ttf')).toString('base64');
  const fontN = fs.readFileSync(path.join(ROOT, 'node_modules/@expo-google-fonts/nunito/800ExtraBold/Nunito_800ExtraBold.ttf')).toString('base64');

  const out = await page.evaluate(async ({ data, BG, fontB, fontN }) => {
    const img = new Image(); img.src = data; await img.decode();
    const S = img.width; // 1024
    const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
    const png = (c) => c.toDataURL('image/png');

    // Plain resize of the full source.
    const resized = (size) => { const c = canvas(size, size), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, size, size); return c; };

    // The logo with no background: bubble, wings, halo and bars only, cropped to a square around them.
    // White parts are kept by brightness, the coloured bars and halo by colour strength; the cream
    // square and the lavender glow become transparent.
    const CROP = 860; // square around the artwork (it spans about 762 x 574 px of the 1024 source)
    const cut = (() => {
      const c = canvas(CROP, CROP), x = c.getContext('2d'); const o = (S - CROP) / 2;
      x.drawImage(img, o, o, CROP, CROP, 0, 0, CROP, CROP);
      const d = x.getImageData(0, 0, CROP, CROP), p = d.data, src0 = new Uint8ClampedArray(p);
      for (let i = 0; i < p.length; i += 4) {
        const r = p[i], g = p[i + 1], b = p[i + 2];
        const lo = Math.min(r, g, b), sat = Math.max(r, g, b) - lo;
        const whiteA = Math.max(0, Math.min(1, (lo - 246) / 8));
        const colourA = Math.max(0, Math.min(1, (sat - 34) / 40));
        const a = Math.max(whiteA, colourA);
        if (whiteA >= colourA) { p[i] = p[i + 1] = p[i + 2] = 255; } // no cream fringe on white edges
        p[i + 3] = Math.round(a * 255);
      }
      // The bubble's white is not perfectly even, so some inside pixels came out partly see-through.
      // Anything the outside cannot reach (flood fill from the edges through see-through pixels) is
      // inside the shape: make it solid white. The hole in the halo ring is also unreachable, but it is
      // warm cream (red well above blue) rather than neutral white, so it stays see-through.
      const N = CROP, outside = new Uint8Array(N * N), stack = [];
      const open = (k) => p[k * 4 + 3] < 128;
      for (let t = 0; t < N; t++) for (const k of [t, (N - 1) * N + t, t * N, t * N + N - 1]) if (open(k) && !outside[k]) { outside[k] = 1; stack.push(k); }
      while (stack.length) {
        const k = stack.pop(), xx = k % N, yy = (k - xx) / N;
        for (const n of [xx > 0 ? k - 1 : -1, xx < N - 1 ? k + 1 : -1, yy > 0 ? k - N : -1, yy < N - 1 ? k + N : -1]) {
          if (n >= 0 && !outside[n] && open(n)) { outside[n] = 1; stack.push(n); }
        }
      }
      // The halo ring's box (its yellow pixels): its centre is a hole, so it is never filled.
      let hx0 = N, hy0 = N, hx1 = -1, hy1 = -1;
      for (let k = 0; k < N * N; k++) {
        const i = k * 4, r = src0[i], g = src0[i + 1], b = src0[i + 2];
        if (r > 200 && g > 150 && b < 140 && r - b > 90) { const xx = k % N, yy = (k - xx) / N; hx0 = Math.min(hx0, xx); hx1 = Math.max(hx1, xx); hy0 = Math.min(hy0, yy); hy1 = Math.max(hy1, yy); }
      }
      for (let k = 0; k < N * N; k++) {
        const i = k * 4, xx = k % N, yy = (k - xx) / N;
        if (outside[k]) continue;
        const inHalo = xx >= hx0 && xx <= hx1 && yy >= hy0 && yy <= hy1;
        const sat = Math.max(src0[i], src0[i + 1], src0[i + 2]) - Math.min(src0[i], src0[i + 1], src0[i + 2]);
        if (inHalo) { if (sat < 34) p[i + 3] = 0; continue; }
        if (p[i + 3] < 255 && p[i] - p[i + 2] < 8) { p[i] = p[i + 1] = p[i + 2] = 255; p[i + 3] = 255; }
      }
      x.putImageData(d, 0, 0);
      return c;
    })();
    // Transparent square of `size` with the cut-out logo at `scale`, and a soft violet shadow so the
    // white shape stays visible on white or cream pages.
    const logo = (size, scale, shadow = true) => {
      const c = canvas(size, size), x = c.getContext('2d'), d = size * scale;
      if (shadow) { x.shadowColor = 'rgba(108,92,231,0.30)'; x.shadowBlur = size * 0.035; x.shadowOffsetY = size * 0.012; }
      x.imageSmoothingQuality = 'high';
      x.drawImage(cut, (size - d) / 2, (size - d) / 2, d, d);
      return c;
    };

    // Android themed (monochrome) icon: the white bubble, wings and halo as a solid shape; the bars are cut out.
    const mono = (() => {
      const src = canvas(S, S), sx = src.getContext('2d'); sx.drawImage(img, 0, 0);
      const d = sx.getImageData(0, 0, S, S), p = d.data;
      for (let i = 0; i < p.length; i += 4) {
        const r = p[i], g = p[i + 1], b = p[i + 2];
        const white = Math.min(r, g, b);
        const halo = r > 200 && g > 150 && b < 140 && r - b > 90;
        const a = halo ? 255 : Math.max(0, Math.min(255, (white - 244) * 32));
        p[i] = p[i + 1] = p[i + 2] = 255; p[i + 3] = a;
      }
      sx.putImageData(d, 0, 0);
      const c = canvas(S, S), x = c.getContext('2d'); const k = 0.66, dd = S * k;
      x.drawImage(src, (S - dd) / 2, (S - dd) / 2, dd, dd);
      return c;
    })();

    // Horizontal logo for documents and the website: mark plus name.
    const horizontal = await (async () => {
      const W = 2000, H = 720, c = canvas(W, H), x = c.getContext('2d');
      const fb = new FontFace('B', `url(data:font/ttf;base64,${fontB})`); const fn = new FontFace('N', `url(data:font/ttf;base64,${fontN})`);
      document.fonts.add(await fb.load()); document.fonts.add(await fn.load());
      x.drawImage(logo(720, 0.94), 40, 0, 720, 720); // transparent background
      x.fillStyle = '#2D2A4A'; x.font = '220px B'; x.textBaseline = 'alphabetic'; x.fillText('Angel Artic', 760, 400);
      x.fillStyle = '#6C5CE7'; x.font = '72px N'; x.fillText('SPEAK  •  PLAY  •  SHINE', 772, 520);
      return c;
    })();

    return {
      'assets/icon.png': png(resized(1024)),
      'assets/app-store-icon-1024.png': png(resized(1024)),
      'assets/google-play-icon-512.png': png(resized(512)),
      'store/brand/logo-mark.png': png(logo(1024, 0.92)),
      'assets/brand/angel-artic-logo-transparent.png': png(logo(1024, 0.92)),
      'assets/favicon.png': png(logo(96, 1.0)),
      'assets/splash-icon.png': png(logo(1024, 0.9)),
      'assets/brand/logo-mark-256.png': png(logo(256, 1.0)),
      'assets/android-icon-foreground.png': png(logo(1024, 0.56)), // inside Android's safe zone, so no phone mask clips the wings
      'assets/android-icon-background.png': png((() => { const c = canvas(1024, 1024), x = c.getContext('2d'); x.fillStyle = BG; x.fillRect(0, 0, 1024, 1024); return c; })()),
      'assets/android-icon-monochrome.png': png(mono),
      'store/brand/logo-horizontal.png': png(horizontal),
    };
  }, { data, BG, fontB, fontN });

  for (const [file, url] of Object.entries(out)) {
    fs.writeFileSync(path.join(ROOT, file), Buffer.from(url.split(',')[1], 'base64'));
    console.log('wrote', file);
  }
  await browser.close();
})();
