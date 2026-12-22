// /offers/<number>-<key>  The page a client opens (rewrite in vercel.json). Anyone with the link can open it; the key is 128 random bits.
import { blobStore } from './_lib/blob.js';
import { ID, state, offerPage, gonePage } from './_lib/offer.js';

export default async function handler(req, res, deps = {}) {
  const u = new URL(req.url, 'https://x');
  const id = String(req.query?.id ?? u.searchParams.get('id') ?? u.pathname.split('/').pop()).toLowerCase();
  const send = (code, html) => {
    for (const [k, v] of Object.entries({ 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow, noarchive', 'Referrer-Policy': 'no-referrer', 'X-Frame-Options': 'DENY', 'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self' data: blob:; worker-src 'self' blob:; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'" })) res.setHeader(k, v);
    return res.status(code).send(html);
  };
  if (req.method !== 'GET' && req.method !== 'HEAD') return send(405, gonePage('none'));
  if (!ID.test(id)) return send(404, gonePage('none'));
  try {
    const o = await (deps.store || blobStore(req)).read(`offers/${id}.json`);
    if (!o) return send(404, gonePage('none'));
    const s = state(o, deps.now);
    return s === 'live' ? send(200, offerPage(o)) : send(410, gonePage(s, o));
  } catch { return send(503, gonePage('none')); }
}
