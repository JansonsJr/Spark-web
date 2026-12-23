// /api/preview?page=index.html | lv/index.html | st270.html ...  The saved draft of a page, for the /admin preview.
// Only for signed-in users, never indexed, never cached; can be framed only by /admin (same origin).
// The live site does not change until the draft is published.
import { guard, ghError } from './_lib/guard.js';
import { client } from './_lib/github.js';
import { PAGES } from './_lib/build-pages.js';

const ALLOWED = new Set(Object.values(PAGES).flatMap(f => [f, 'lv/' + f]));

export default async function handler(req, res, deps = {}) {
  const u = await guard(req, res);
  if (!u) return;
  const page = new URL(req.url, 'https://x').searchParams.get('page');
  if (!ALLOWED.has(page)) return res.status(400).json({ error: 'bad_request' });
  try {
    const gh = deps.gh || client();
    let html = await gh.read(page, await gh.head());
    // relative links (media/x.webp) must resolve from the site root, not from /api/
    html = html.replace(/<head([^>]*)>/i, (m) => m + '<base href="/">');
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    return res.status(200).send(html);
  } catch (e) { return ghError(res, e); }
}
