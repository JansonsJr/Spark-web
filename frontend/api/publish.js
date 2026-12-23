// /api/publish: unpublished changes and the Publish button of /admin.
//   GET  -> { ahead, files, preview }   what the draft branch has that the live branch (main) does not
//                                     (preview: optional CMS_PREVIEW_URL; /admin falls back to /api/preview)
//   POST -> merges the draft into the live branch. Vercel deploys that branch to production (Git integration).
//   DELETE -> discards every unpublished change (the draft starts again from the live branch).
// Only administrators may publish.
import { guard, ghError } from './_lib/guard.js';
import { client } from './_lib/github.js';

export default async function handler(req, res, deps = {}) {
  const u = await guard(req, res, { write: req.method !== 'GET' });
  if (!u) return;
  try {
    const gh = deps.gh || client();
    if (req.method === 'GET') {
      const p = await gh.pending();
      return res.status(200).json({ ...p, files: p.files.filter(f => !f.startsWith('lv/') && f !== 'st270.html' && f !== 'sitemap.xml'), preview: process.env.CMS_PREVIEW_URL || null, canPublish: u.role === 'admin' });
    }
    if (req.method === 'DELETE') {
      if (u.role !== 'admin') return res.status(403).json({ error: 'role' });
      return res.status(200).json({ head: await gh.discard() });
    }
    if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
    if (u.role !== 'admin') return res.status(403).json({ error: 'role' });
    const p = await gh.pending();
    if (!p.ahead) return res.status(200).json({ published: false });
    const sha = await gh.publish(`Admin: publish ${p.ahead} change(s) by ${u.email}`);
    return res.status(200).json({ published: !!sha, sha });
  } catch (e) { return ghError(res, e); }
}
