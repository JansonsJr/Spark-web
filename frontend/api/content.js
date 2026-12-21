// /api/content: page texts for /admin.
//   GET  ?page=index.html          -> { head, page, items: [{ n, tag, area, en, lv }] }   (without menu/footer)
//   GET  ?page=shared              -> menu, top bar and footer (taken from index.html), edited once for all pages
//   POST { head, page, edits }     -> saves to the draft branch as one commit, with LV pages regenerated -> { head }
import { guard, ghError } from './_lib/guard.js';
import { client } from './_lib/github.js';
import { listTexts, applyTexts, mapShared, SHARED } from './_lib/content.js';
import { build, SOURCES } from './_lib/build-pages.js';

const SKIP = new Set(['title']); // page titles are edited with SEO, not here
const REF = 'index.html';      // shared parts are read from this page

export async function saveSources(gh, head, changed, message, user, extra = {}) {
  const src = {};
  for (const f of SOURCES) src[f] = changed[f] ?? await gh.read(f, head);
  const out = build(n => src[n], new Date().toISOString().slice(0, 10));
  return gh.commit({ ...src, ...out, ...extra }, message, user, head);
}

export default async function handler(req, res, deps = {}) {
  const u = await guard(req, res, { write: req.method === 'POST' });
  if (!u) return;
  try {
    const gh = deps.gh || client();
    if (req.method === 'GET') {
      const page = new URL(req.url, 'https://x').searchParams.get('page');
      const shared = page === 'shared';
      if (!shared && !SOURCES.includes(page)) return res.status(200).json({ pages: SOURCES });
      const head = await gh.head();
      const items = listTexts(await gh.read(shared ? REF : page, head))
        .filter(i => !SKIP.has(i.tag) && SHARED.includes(i.area) === shared);
      return res.status(200).json({ head, page, items });
    }
    if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
    const { head, page, edits } = req.body || {};
    const shared = page === 'shared';
    if (!head || !(shared || SOURCES.includes(page)) || !Array.isArray(edits) || !edits.length || edits.length > 300) return res.status(400).json({ error: 'bad_request' });
    const html = await gh.read(shared ? REF : page, head);
    const tags = new Map(listTexts(html).map(i => [i.n, i]));
    if (edits.some(e => !tags.has(e.n) || SKIP.has(tags.get(e.n).tag) || !e.old || SHARED.includes(tags.get(e.n).area) !== shared)) return res.status(400).json({ error: 'bad_request' });
    const changed = {};
    if (!shared) changed[page] = applyTexts(html, edits);
    else for (const f of SOURCES) {
      const h = f === REF ? html : await gh.read(f, head);
      const mine = f === REF ? edits : mapShared(html, h, edits);
      if (mine.length) changed[f] = applyTexts(h, mine);
    }
    const sha = await saveSources(gh, head, changed, `Admin: ${edits.length} text(s) on ${shared ? 'menu/footer (all pages)' : page}`, u);
    return res.status(200).json({ head: sha });
  } catch (e) { return ghError(res, e); }
}
