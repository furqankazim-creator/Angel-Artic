// Builds every logo file from one source image: assets/brand/angel-artic-logo-source.png (1024 x 1024).
// To change the logo, replace that file and run:  node scripts/build-logo.cjs   (needs Playwright's Chromium)
// Writes: app icon, store icons, favicon, splash image, Android adaptive icon layers, in-app header mark,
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

    // The artwork without its square edge: faded out towards the corners, so it sits seamlessly on BG.
    const faded = (cropSide) => {
      const c = canvas(cropSide, cropSide), x = c.getContext('2d');
      const o = (S - cropSide) / 2;
      x.drawImage(img, o, o, cropSide, cropSide, 0, 0, cropSide, cropSide);
      const g = x.createRadialGradient(cropSide / 2, cropSide / 2, cropSide * 0.40, cropSide / 2, cropSide / 2, cropSide * 0.5);
      g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      x.globalCompositeOperation = 'destination-in'; x.fillStyle = g; x.fillRect(0, 0, cropSide, cropSide);
      return c;
    };
    // Square of `size`, filled with BG, with the artwork drawn at `scale` of the square.
    const onBg = (size, scale, cropSide = S) => {
      const c = canvas(size, size), x = c.getContext('2d');
      x.fillStyle = BG; x.fillRect(0, 0, size, size);
      const art = faded(cropSide), d = size * scale;
      x.imageSmoothingQuality = 'high';
      x.drawImage(art, (size - d) / 2, (size - d) / 2, d, d);
      return c;
    };
    // Plain resize of the full source.
    const resized = (size) => { const c = canvas(size, size), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, size, size); return c; };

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
      x.fillStyle = BG; x.fillRect(0, 0, W, H);
      x.drawImage(faded(860), 40, 0, 720, 720);
      x.fillStyle = '#2D2A4A'; x.font = '220px B'; x.textBaseline = 'alphabetic'; x.fillText('Angel Artic', 760, 400);
      x.fillStyle = '#6C5CE7'; x.font = '72px N'; x.fillText('SPEAK  •  PLAY  •  SHINE', 772, 520);
      return c;
    })();

    return {
      'assets/icon.png': png(resized(1024)),
      'assets/app-store-icon-1024.png': png(resized(1024)),
      'assets/google-play-icon-512.png': png(resized(512)),
      'store/brand/logo-mark.png': png(resized(1024)),
      'assets/favicon.png': png(onBg(96, 1.12, 860)),
      'assets/splash-icon.png': png(onBg(1024, 1, 860)),
      'assets/brand/logo-mark-256.png': png(onBg(256, 1.12, 860)),
      'assets/android-icon-foreground.png': png(onBg(1024, 0.66)), // inside Android's safe zone, so no phone mask clips the wings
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
