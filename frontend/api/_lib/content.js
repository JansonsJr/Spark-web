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

// Modules: the <section>s of a page, switched off with a data-off attribute (site.css hides [data-off]).
// The first section stays (every page needs its first screen), and so do sections other pages rely on.
const LOCKED = { 'section.lp-ask': 'form', 'section#model270': 'st270' };
const OFF = / data-off(?=[\s>])/g;

// [{ k, start, open, end, off, locked }] in document order; start/end cut the whole section out of html
function sections(html) {
  const out = [], stack = [];
  for (const m of html.matchAll(/<section\b[^>]*>|<\/section>/g)) {
    if (m[0][1] === '/') { const s = stack.pop(); if (s) s.end = m.index; continue; }
    const k = areaAt(html, m.index + m[0].length), s = { k, start: m.index, open: m[0], end: html.length, off: / data-off(?=[\s>])/.test(m[0]), locked: LOCKED[k] || null };
    if (!stack.length) out.push(s);
    stack.push(s);
  }
  if (out[0]) out[0].locked = 'first';
  return out;
}
export const listModules = html => sections(html).map(({ k, off, locked }) => ({ k, off, locked }));

// changes: [{ k, off }]
export function applyModules(html, changes) {
  const all = sections(html);
  for (const c of [...changes].sort((a, b) => all.findIndex(s => s.k === b.k) - all.findIndex(s => s.k === a.k))) { // last first, positions stay right
    const s = all.find(x => x.k === c.k);
    if (!s) throw Object.assign(new Error('missing'), { code: 'conflict' });
    if (s.locked && c.off) throw Object.assign(new Error('locked'), { code: 'locked' });
    const open = s.open.replace(OFF, '').replace(/>$/, c.off ? ' data-off>' : '>');
    html = html.slice(0, s.start) + open + html.slice(s.start + s.open.length);
  }
  return html;
}

// Links to a switched-off section are switched off too, on every page. pages: { 'index.html': html, ... } -> same keys
export function syncLinks(pages) {
  const path = f => '/' + f.replace(/\.html$/, '').replace(/^index$/, '');
  const hidden = new Set();
  for (const [f, html] of Object.entries(pages)) for (const s of sections(html)) if (s.off)
    for (const m of html.slice(s.start, s.end).matchAll(/\sid="([^"]+)"/g)) hidden.add(path(f) + '#' + m[1]);
  const out = {};
  for (const [f, html] of Object.entries(pages)) out[f] = html.replace(/<a\b[^>]*>/g, a => {
    const clean = a.replace(OFF, ''), h = /\shref="([^"#?]*)(?:\?[^"#]*)?#([^"?]+)/.exec(clean);
    return h && hidden.has((h[1] || path(f)) + '#' + h[2]) ? clean.replace(/>$/, ' data-off>') : clean;
  });
  return out;
}
