// /api/offers: client offer links for /admin (roles admin and sales, because the list holds client names).
//   GET                    -> { offers: [{ id, no, client, total, created, validUntil, state, by }] }  newest first
//   POST { link, no, … }   -> creates one -> { id }
//   POST { revoke: id }    -> the link stops showing the offer
import { guard } from './_lib/guard.js';
import { blobStore } from './_lib/blob.js';
import { ID, state, makeOffer } from './_lib/offer.js';

const ROLES = ['admin', 'sales'], MAX = 50;

export default async function handler(req, res, deps = {}) {
  const u = await guard(req, res, { write: req.method === 'POST', roles: ROLES });
  if (!u) return;
  try {
    const store = deps.store || blobStore(req);
    if (req.method === 'GET') {
      const files = (await store.list('offers/')).sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt)).slice(0, MAX);
      const all = (await Promise.all(files.map(f => store.read(f.pathname)))).filter(Boolean);
      return res.status(200).json({ offers: all.map(o => ({ id: o.id, no: o.no, client: o.client, total: o.total, created: o.created, validUntil: o.validUntil, state: state(o, deps.now), by: o.by })) });
    }
    if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
    const b = req.body || {};
    if (b.revoke !== undefined) {
      if (!ID.test(b.revoke)) return res.status(400).json({ error: 'bad_request' });
      const path = `offers/${b.revoke}.json`, o = await store.read(path);
      if (!o) return res.status(404).json({ error: 'not_found' });
      if (!o.revoked) await store.write(path, { ...o, revoked: { at: new Date().toISOString(), by: u.email } }, true);
      return res.status(200).json({ id: o.id });
    }
    const o = makeOffer(b, u, deps.now);
    await store.write(`offers/${o.id}.json`, o);
    return res.status(200).json({ id: o.id });
  } catch (e) {
    if (e.code === 'bad_field') return res.status(400).json({ error: 'bad_field', field: e.field });
    if (e.code === 'no_price') return res.status(400).json({ error: 'no_price' });
    if (e.code === 'no_store') return res.status(503).json({ error: 'no_store' });
    return res.status(502).json({ error: 'store' });
  }
}
