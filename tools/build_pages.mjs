// Generate derived pages from the English sources in frontend/. Run after editing index, st-series, explore or about:
//   node tools/build_pages.mjs        (python3 tools/build_pages.py does the same)
// Writes frontend/st270.html, frontend/lv/*.html and frontend/sitemap.xml, and keeps FAQ structured data and
// hreflang links in the English pages up to date. Do not edit generated files by hand.
// The generator itself is frontend/api/_lib/build-pages.js, shared with /admin saving.
import fs from 'node:fs';
import path from 'node:path';
import { build } from '../frontend/api/_lib/build-pages.js';

const ROOT = new URL('../frontend/', import.meta.url).pathname;
const d = new Date(), day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const out = build(n => fs.readFileSync(path.join(ROOT, n), 'utf8'), day);
for (const [n, s] of Object.entries(out)) { fs.mkdirSync(path.dirname(path.join(ROOT, n)), { recursive: true }); fs.writeFileSync(path.join(ROOT, n), s); }
console.log('ok:', Object.keys(out).filter(n => !n.startsWith('lv/') && n !== 'sitemap.xml').join(', '), '+ lv/ + sitemap.xml');
