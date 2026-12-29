// The brand hub's media marked for the website (Mediji > Mājaslapa). Read on the server only, with our own key.
// Env: BRAND_API (default: the live hub). The key comes from SESSION_SECRET (session.js, mediaKey); the hub knows only its SHA-256.
import { mediaKey } from './session.js';
const code = (c, m) => Object.assign(new Error(m || c), { code: c });
export const VIDEO_MAX = 25 * 1024 * 1024, PIC_MAX = 4 * 1024 * 1024; // a video goes into the repo; a picture back through a function's answer
const ID = /^[a-z0-9-]{1,120}$/;

export function brand(env = process.env, fetchImpl = fetch) {
  const base = env.BRAND_API || 'https://spark-hub.sparkboats.workers.dev';
  const get = async path => {
    const key = await mediaKey(env); if (!key) throw code('no_brand');
    const r = await fetchImpl(base + path, { headers: { Authorization: 'Bearer ' + key }, redirect: 'error', signal: AbortSignal.timeout(25000) }).catch(() => null);
    if (!r?.ok) throw code('brand');
    return r;
  };
  return {
    items: async () => (await (await get('/api/web/items')).json()).items.map(({ id, type, bytes, alt }) => ({ id, type, bytes, alt })),
    // { type, buf } of one file; kind 'file' or 'thumb'
    async file(id, kind, max) {
      if (!ID.test(id) || !['file', 'thumb'].includes(kind)) throw code('bad_file');
      const r = await get(`/api/web/${kind}/${id}`);
      if (Number(r.headers.get('content-length')) > max) throw code('too_big');
      const buf = Buffer.from(await r.arrayBuffer());
      if (buf.length > max) throw code('too_big');
      return { type: r.headers.get('content-type') || '', buf };
    },
  };
}
