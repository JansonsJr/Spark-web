// /api/media: pictures for /admin.
//   GET                               -> { head, files: [{ path, size, used: ['index.html', ...] }] }
//   POST { head, replace: [{ old, base64 }] }
//        Each new picture is saved under a new name (media/<old name>-r<time>.<ext>), and the English
//        source pages that used the old name now use the new one (LV pages regenerated). The old file stays,
//        so cached pages keep working. A new name also gets past the 7-day media cache.
import { guard, ghError } from './_lib/guard.js';
import { client } from './_lib/github.js';
import { SOURCES } from './_lib/build-pages.js';
import { saveSources } from './content.js';

export const PICTURE = /\.(webp|jpe?g|png)$/i;
export const MAX_BYTES = 3.2 * 1024 * 1024; // all pictures of one save; Vercel accepts 4.5 MB per request
const SIG = { webp: b => b.slice(0, 4).toString() === 'RIFF' && b.slice(8, 12).toString() === 'WEBP',
  jpg: b => b[0] === 0xff && b[1] === 0xd8, png: b => b.slice(1, 4).toString() === 'PNG' };

export function newName(old, now = new Date()) {
  const t = now.toISOString().replace(/\D/g, '').slice(2, 12);
  return old.replace(/(-r\d{10})?(\.[a-z]+)$/i, `-r${t}$2`);
}

export default async function handler(req, res, deps = {}) {
  const u = await guard(req, res, { write: req.method === 'POST' });
  if (!u) return;
  try {
    const gh = deps.gh || client();
    if (req.method === 'GET') {
      const head = await gh.head();
      const pages = {}; for (const f of SOURCES) pages[f] = await gh.read(f, head);
      const files = (await gh.list('media', head)).filter(f => PICTURE.test(f.path))
        .map(f => ({ ...f, used: SOURCES.filter(p => pages[p].includes(f.path)) }));
      return res.status(200).json({ head, files });
    }
    if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
    const { head, replace } = req.body || {};
    if (!head || !Array.isArray(replace) || !replace.length || replace.length > 8) return res.status(400).json({ error: 'bad_request' });
    const src = {}; for (const f of SOURCES) src[f] = await gh.read(f, head);
    const extra = {}; let total = 0; const done = [];
    for (const r of replace) {
      const old = String(r.old || '');
      if (!/^media\/[\w.-]+$/.test(old) || !PICTURE.test(old) || typeof r.base64 !== 'string') return res.status(400).json({ error: 'bad_file', old });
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
