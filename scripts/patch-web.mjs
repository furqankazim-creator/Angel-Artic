// Post-build: make the web export safe for notched phones and installable-looking.
import { readFileSync, writeFileSync } from 'node:fs';
const f = 'dist/index.html';
let h = readFileSync(f, 'utf8');
h = h.replace(/<meta name="viewport"[^>]*>/, '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />');
if (!h.includes('theme-color')) h = h.replace('</head>', '<meta name="theme-color" content="#B655D0" /><meta name="description" content="Gentle speech sound practice for kids. Recordings stay on the device." /></head>');
writeFileSync(f, h);
console.log('patched', f);

// Publish the app's legal pages with the web app (served at /privacy and /terms, see vercel.json).
// A page that still has a [PLACEHOLDER] for a lawyer is left out. A missing postal address is
// dropped from the contact line, with a warning, so the page never shows a placeholder.
for (const [src, out] of [['store/privacy-policy.html', 'dist/privacy.html'], ['store/terms.html', 'dist/terms.html']]) {
  let page = readFileSync(src, 'utf8');
  if (page.includes('[POSTAL ADDRESS]')) {
    page = page.replace(', [POSTAL ADDRESS]', '');
    console.warn(`WARNING: ${src} has no postal address yet. Add it before the store listing goes live.`);
  }
  const left = page.match(/\[[A-Z][A-Z ,'-]{3,}[^\]]*\]/);
  if (left) { console.warn(`skipped ${out}: still has the placeholder ${left[0]}`); continue; }
  writeFileSync(out, page);
  console.log('published', out);
}
