// Post-build: make the web export safe for notched phones and installable-looking.
import { readFileSync, writeFileSync } from 'node:fs';
const f = 'dist/index.html';
let h = readFileSync(f, 'utf8');
h = h.replace(/<meta name="viewport"[^>]*>/, '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />');
if (!h.includes('theme-color')) h = h.replace('</head>', '<meta name="theme-color" content="#FCF7EC" /><meta name="description" content="Gentle speech sound practice for kids. Recordings stay on the device." /></head>');
writeFileSync(f, h);
console.log('patched', f);

