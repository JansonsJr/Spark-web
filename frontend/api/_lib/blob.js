// Private Vercel Blob store over plain fetch, so the site keeps zero dependencies.
// Same requests as @vercel/blob 3.0 (API version 13). Files are private: only a request with the store credential can read them.
// Credential: BLOB_READ_WRITE_TOKEN, or BLOB_STORE_ID + the OIDC token Vercel gives each function call.
const API = 'https://vercel.com/api/blob';

export function auth(req, env = process.env) {
  const token = env.BLOB_READ_WRITE_TOKEN;
  if (token) return { token, store: token.split('_')[3] || '' };
  const oidc = req?.headers?.['x-vercel-oidc-token'] || env.VERCEL_OIDC_TOKEN;
  if (oidc && env.BLOB_STORE_ID) return { token: oidc, store: env.BLOB_STORE_ID.replace(/^store_/, '') };
  throw Object.assign(new Error('no blob store'), { code: 'no_store' });
}

export function blobStore(req, fetcher = fetch) {
  const { token, store } = auth(req);
  const call = async (path, init = {}) => {
    const r = await fetcher(API + path, { ...init, headers: { authorization: 'Bearer ' + token, 'x-api-version': '13', 'x-vercel-blob-store-id': store, ...init.headers } });
    if (!r.ok) throw Object.assign(new Error('blob ' + r.status), { code: 'store' });
    return r.json();
  };
  return {
    async read(path) {
      // cache=0: a withdrawn offer must stop working at once
      const r = await fetcher(`https://${store}.private.blob.vercel-storage.com/${path}?cache=0`, { headers: { authorization: 'Bearer ' + token } });
      if (r.status === 404) return null;
      if (!r.ok) throw Object.assign(new Error('blob ' + r.status), { code: 'store' });
      return r.json();
    },
    write: (path, data, overwrite = false) => call('/?' + new URLSearchParams({ pathname: path }), { method: 'PUT', body: JSON.stringify(data),
      headers: { 'x-vercel-blob-access': 'private', 'x-content-type': 'application/json', 'x-add-random-suffix': '0', 'x-allow-overwrite': overwrite ? '1' : '0' } }),
    async list(prefix) {
      const out = []; let cursor;
      do { const q = new URLSearchParams({ prefix, limit: '1000' }); if (cursor) q.set('cursor', cursor);
        const j = await call('?' + q); out.push(...j.blobs); cursor = j.hasMore ? j.cursor : null; } while (cursor);
      return out;
    }
  };
}
