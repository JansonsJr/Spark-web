// /api/media: pictures for /admin.
//   GET                               -> { head, files: [{ path, size, used: ['index.html', ...] }] }
//   POST { head, replace: [{ old, base64 }] }
//        Each new picture is saved under a new name (media/<old name>-r<time>.<ext>), and the English
//        source pages that used the old name now use the new one (LV pages regenerated). The old file stays,
//        so cached pages keep working. A new name also gets past the 7-day media cache.
//   GET ?brand=1                      -> { items } from the brand hub; ?brand=<id>&kind=thumb|file -> the picture itself
//   POST { head, video, brand | base64, poster }
//        A new mp4 for the <video> that uses the file `video`: by brand hub id (up to 25 MB, fetched here) or sent
//        directly (small ones). It takes the place of every size and format of that video, on every page.
import { brand, VIDEO_MAX, PIC_MAX } from './_lib/brand.js';
import { guard, ghError } from './_lib/guard.js';
import { client } from './_lib/github.js';
import { SOURCES } from './_lib/build-pages.js';
import { saveSources } from './content.js';

export const PICTURE = /\.(webp|jpe?g|png)$/i;
export const MAX_BYTES = 3.2 * 1024 * 1024; // all pictures of one save; Vercel accepts 4.5 MB per request
const SIG = { webp: b => b.slice(0, 4).toString() === 'RIFF' && b.slice(8, 12).toString() === 'WEBP',
  jpg: b => b[0] === 0xff && b[1] === 0xd8, png: b => b.slice(1, 4).toString() === 'PNG' };

const isMp4 = b => b.slice(4, 8).toString() === 'ftyp';
const bad = c => Object.assign(new Error(c), { code: c });

// Puts one new mp4 (and its first picture) in place of all versions of a video. src: { page: html } -> changed pages.
export function swapVideo(src, old, now = new Date()) {
  const TAG = /<video\b[^>]*>[\s\S]*?<\/video>/g, files = t => t.match(/media\/[\w.-]+\.mp4/g) || [];
  const set = new Set(Object.values(src).flatMap(h => [...h.matchAll(TAG)].map(m => files(m[0]))).filter(f => f.includes(old)).flat());
  if (!set.size) throw bad('not_used');
  const stem = old.replace(/^media\//, '').replace(/\.mp4$/, '').replace(/(-(tall|wide|av1|uhd|v\d+|r\d{10}|\d{3,4}))+$/, '');
  const mp4 = newName(`media/${stem}.mp4`, now), jpg = newName(`media/${stem}.jpg`, now);
  const POSTER = new RegExp(`media/${stem}(-(tall|wide|v\\d+|r\\d{10}|\\d{3,4}))*\\.jpg`, 'g'), pages = {};
  for (const [p, html] of Object.entries(src)) {
    const tags = [...html.matchAll(TAG)].filter(m => files(m[0]).some(f => set.has(f)));
    if (!tags.length) continue;
    pages[p] = html.replace(TAG, t => files(t).some(f => set.has(f)) ? t.replace(/media\/[\w.-]+\.mp4/g, mp4).replace(/type='video\/mp4; codecs="av01[^']*'/g, 'type="video/mp4"') : t).replace(POSTER, jpg);
  }
  return { pages, mp4, jpg };
}

export function newName(old, now = new Date()) {
  const t = now.toISOString().replace(/\D/g, '').slice(2, 12);
  return old.replace(/(-r\d{10})?(\.[a-z0-9]+)$/i, `-r${t}$2`);
}

export default async function handler(req, res, deps = {}) {
  const u = await guard(req, res, { write: req.method === 'POST' });
  if (!u) return;
  try {
    const q = new URL(req.url, 'https://x').searchParams, b = q.get('brand');
    if (req.method === 'GET' && b) {
      const hub = deps.brand || brand();
      if (b === '1') return res.status(200).json({ items: await hub.items() });
      const f = await hub.file(b, q.get('kind'), PIC_MAX);
      if (!f.type.startsWith('image/')) throw bad('bad_file');
      res.setHeader('Content-Type', f.type);
      return res.status(200).send(f.buf);
    }
    const gh = deps.gh || client();
    if (req.method === 'GET') {
      const head = await gh.head();
      const pages = {}; for (const f of SOURCES) pages[f] = await gh.read(f, head);
      const files = [...await gh.list('media', head), ...await gh.list('media/bot', head)].filter(f => PICTURE.test(f.path))
        .map(f => ({ ...f, used: SOURCES.filter(p => pages[p].includes(f.path)) }));
      return res.status(200).json({ head, files });
    }
    if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
    const { head, replace, video } = req.body || {};
    if (video) {
      if (!head || !/^media\/[\w.-]+\.mp4$/.test(video)) return res.status(400).json({ error: 'bad_request' });
      const src = {}; for (const f of SOURCES) src[f] = await gh.read(f, head);
      const { pages, mp4, jpg } = swapVideo(src, video), id = req.body.brand;
      const buf = id ? (await (deps.brand || brand()).file(String(id), 'file', VIDEO_MAX)).buf : Buffer.from(String(req.body.base64 || ''), 'base64');
      const poster = Buffer.from(String(req.body.poster || ''), 'base64');
      if (!isMp4(buf) || !SIG.jpg(poster)) throw bad('bad_file');
      if ((id ? 0 : buf.length) + poster.length > MAX_BYTES) throw bad('too_big');
      const sha = await saveSources(gh, head, { ...src, ...pages }, `Admin: new video ${mp4}`, u, { [mp4]: { base64: buf.toString('base64') }, [jpg]: { base64: poster.toString('base64') } });
      return res.status(200).json({ head: sha, done: [{ old: video, new: mp4 }] });
    }
    if (!head || !Array.isArray(replace) || !replace.length || replace.length > 8) return res.status(400).json({ error: 'bad_request' });
    const src = {}; for (const f of SOURCES) src[f] = await gh.read(f, head);
    const extra = {}; let total = 0; const done = [];
    for (const r of replace) {
      const old = String(r.old || '');
      if (!/^media\/(bot\/)?[\w.-]+$/.test(old) || /spark-(logo|wordmark)/.test(old) || !PICTURE.test(old) || typeof r.base64 !== 'string') return res.status(400).json({ error: 'bad_file', old });
      const buf = Buffer.from(r.base64, 'base64'); total += buf.length;
      const ext = old.split('.').pop().toLowerCase().replace('jpeg', 'jpg');
      if (!SIG[ext](buf)) return res.status(400).json({ error: 'bad_file', old });
      if (!SOURCES.some(p => src[p].includes(old))) return res.status(400).json({ error: 'not_used', old });
      const nn = newName(old);
      extra[nn] = { base64: r.base64 };
      for (const p of SOURCES) src[p] = src[p].split(old).join(nn);
      done.push({ old, new: nn });
    }
    if (total > MAX_BYTES) return res.status(413).json({ error: 'too_big' });
    const sha = await saveSources(gh, head, src, `Admin: new picture ${done.map(d => d.old).join(', ')}`, u, extra);
    return res.status(200).json({ head: sha, done });
  } catch (e) { return ghError(res, e); }
}
