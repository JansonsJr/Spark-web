// Texts that /admin can edit: every element with data-en + data-lv in the English source pages.
// The site shows data-en / data-lv as plain text (site.js label()), so values are plain text, never markup.
import { unescapeHtml } from './build-pages.js';

const OPEN = /<(\w+)\b([^>]*?)\sdata-en="([^"]*)"([^>]*?)\sdata-lv="([^"]*)"([^>]*)>/g;
export const MAX_LEN = 2000;

export const escapeAttr = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Where an element sits: id of the closest section/header/footer before it, for grouping in /admin.
function areaAt(html, i) {
  const before = html.slice(0, i);
  const m = [...before.matchAll(/<(section|header|footer|nav|dialog|aside)\b([^>]*)>/g)].pop();
  if (!m) return 'head';
  const id = /\sid="([^"]+)"/.exec(m[2]); const cls = /\sclass="([^"\s]+)/.exec(m[2]);
  return m[1] + (id ? '#' + id[1] : cls ? '.' + cls[1] : '');
}

// [{ n, tag, area, en, lv }] in document order; n is the item's number on that page.
export function listTexts(html) {
  const out = []; let m, n = 0;
  OPEN.lastIndex = 0;
  while ((m = OPEN.exec(html))) out.push({ n: n++, tag: m[1].toLowerCase(), area: areaAt(html, m.index), en: unescapeHtml(m[3]), lv: unescapeHtml(m[5]) });
  return out;
}

// edits: [{ n, old: {en, lv}, en, lv }]. Throws { code: 'conflict' } if an item changed since it was read.
export function applyTexts(html, edits) {
  const byN = new Map(edits.map(e => [e.n, e]));
  let n = 0, hit = 0;
  const res = html.replace(OPEN, (all, tag, a, en, b, lv, c, offset) => {
    const e = byN.get(n++);
    if (!e) return all;
    hit++;
    if (unescapeHtml(en) !== e.old.en || unescapeHtml(lv) !== e.old.lv) throw Object.assign(new Error('changed'), { code: 'conflict', n: e.n });
    for (const v of [e.en, e.lv]) if (typeof v !== 'string' || !v.trim() || v.length > MAX_LEN || /[\r\n]/.test(v)) throw Object.assign(new Error('bad text'), { code: 'bad_text', n: e.n });
    return `<${tag}${a} data-en="${escapeAttr(e.en)}"${b} data-lv="${escapeAttr(e.lv)}"${c}>`;
  });
  if (hit !== byN.size) throw Object.assign(new Error('missing'), { code: 'conflict' });
  // The visible English text equals data-en (the LV pages rely on that); update it where it did.
  return syncText(res, edits);
}

function syncText(after, edits) {
  const changed = new Map(edits.map(e => [e.n, e]));
  let n = 0;
  return after.replace(new RegExp(OPEN.source + '([^<]*)', 'g'), (all, tag, a, en, b, lv, c, text) => {
    const e = changed.get(n++);
    if (!e) return all;
    const open = all.slice(0, all.length - text.length);
    return open + (unescapeHtml(text) === e.old.en || text === escapeAttr(e.old.en) ? escapeAttr(e.en) : text);
  });
}

// Menu, top bar and footer are copied into every page. /admin edits them once ("Kopīgās daļas")
// and the change goes to each page where the same item (same area, same place, same old text) is found.
export const SHARED = ['nav.sh-nav', 'nav.tb', 'nav.lp-bar', 'footer.sf'];

// Turns shared edits made on `refHtml` (item numbers of that page) into edits for `html`.
export function mapShared(refHtml, html, edits) {
  const place = items => { const k = {}; return items.map(i => ({ ...i, k: (k[i.area] = (k[i.area] ?? -1) + 1) })); };
  const ref = place(listTexts(refHtml)), here = place(listTexts(html));
  const out = [];
  for (const e of edits) {
    const r = ref[e.n]; if (!r || !SHARED.includes(r.area)) throw Object.assign(new Error('not shared'), { code: 'bad_text', n: e.n });
    const h = here.find(i => i.area === r.area && i.k === r.k && i.en === e.old.en && i.lv === e.old.lv);
    if (h) out.push({ ...e, n: h.n });
  }
  return out;
}
