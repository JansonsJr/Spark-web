// /api/preview?page=index.html | lv/index.html | st270.html ...  The saved draft of a page, for the /admin preview.
// Only for signed-in users, never indexed, never cached; can be framed only by /admin (same origin).
// The live site does not change until the draft is published.
import { guard, ghError } from './_lib/guard.js';
import { client } from './_lib/github.js';
import { PAGES } from './_lib/build-pages.js';

// Files saved from /admin (name ends in -r<10 digits>) are not on the live site until they are published, so the preview reads them from the draft.
const SAVED = /\/?(media\/[\w.\/-]*-r\d{10}\.(?:webp|jpe?g|png|mp4))/g;
const MIME = { webp: 'image/webp', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png' };
const ALLOWED = new Set(Object.values(PAGES).flatMap(f => [f, 'lv/' + f]));

export default async function handler(req, res, deps = {}) {
  const u = await guard(req, res);
  if (!u) return;
  const q = new URL(req.url, 'https://x').searchParams, page = q.get('page'), file = q.get('file');
  if (file) {
    if (!/^media\/(bot\/)?[\w.-]+-r\d{10}\.(webp|jpe?g|png|mp4)$/.test(file)) return res.status(400).json({ error: 'bad_request' });
    try {
      const gh = deps.gh || client(), ext = file.split('.').pop();
      if (ext === 'mp4') return res.redirect(302, `https://raw.githubusercontent.com/${gh.cfg.repo}/${gh.cfg.branch}/frontend/${file}`); // too big for a function's answer; the repo is public
      res.setHeader('Content-Type', MIME[ext]);
      return res.status(200).send(await gh.bytes(file));
    } catch (e) { return ghError(res, e); }
  }
  if (!ALLOWED.has(page)) return res.status(400).json({ error: 'bad_request' });
  try {
    const gh = deps.gh || client();
    let html = await gh.read(page, await gh.head());
    html = html.replace(SAVED, (m, f) => '/api/preview?file=' + f);
    // relative links (media/x.webp) must resolve from the site root, not from /api/
    html = html.replace(/<head([^>]*)>/i, (m) => m + '<base href="/">');
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    return res.status(200).send(html);
  } catch (e) { return ghError(res, e); }
}
