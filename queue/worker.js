// Cloudflare Worker "spark-lead-queue": keeps website enquiries while the CRM is down. Client side: frontend/api/_lib/queue.js.
// Bindings: DB = D1 database (EU, schema.sql). Vars: PASS_KEY = JSON from https://sparkboats.vercel.app/api/lead?queue_key (public key),
// SITE = https://sparkboats.vercel.app. Cron: */5 * * * *
const DAY = 864e5, WAIT_DAYS = 30, LINK_DAYS = 90;
const json = (b, status = 200) => new Response(JSON.stringify(b), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

export default {
  async fetch(req, env) {
    if (req.method !== 'POST') return json({ error: 'method' }, 405);
    const text = await req.text(); if (text.length > 60000) return json({ error: 'size' }, 413);
    let m;
    try {
      const key = await crypto.subtle.importKey('jwk', JSON.parse(env.PASS_KEY), { name: 'Ed25519' }, false, ['verify']);
      const sig = Uint8Array.from(atob((req.headers.get('x-sig') || '').replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
      if (!await crypto.subtle.verify({ name: 'Ed25519' }, key, sig, new TextEncoder().encode(text))) throw 0;
      m = JSON.parse(text); if (m.aud !== new URL(req.url).host || !(m.exp > Date.now())) throw 0;
    } catch { return json({ error: 'signature' }, 403); }
    const q = (sql, ...a) => env.DB.prepare(sql).bind(...a);
    if (m.op === 'put') { await q('INSERT OR IGNORE INTO lead (id, data, created) VALUES (?, ?, ?)', m.id, m.data, Date.now()).run(); return json({ ok: true }); }
    if (m.op === 'get') return json({ item: await q('SELECT token FROM lead WHERE id = ?', m.id).first() });
    if (m.op === 'done') { await q('UPDATE lead SET data = NULL, token = ? WHERE id = ?', m.token ?? null, m.id).run(); return json({ ok: true }); }
    if (m.op === 'next') { // least tried first, so one refused enquiry does not hold up the rest
      const { results } = await q('SELECT id, data FROM lead WHERE data IS NOT NULL ORDER BY tries, created LIMIT 5').all();
      for (const r of results) await q('UPDATE lead SET tries = tries + 1 WHERE id = ?', r.id).run();
      return json({ items: results });
    }
    return json({ error: 'op' }, 400);
  },
  async scheduled(_, env) {
    const now = Date.now();
    await env.DB.prepare('DELETE FROM lead WHERE (data IS NOT NULL AND created < ?) OR created < ?').bind(now - WAIT_DAYS * DAY, now - LINK_DAYS * DAY).run();
    if (await env.DB.prepare('SELECT 1 AS n FROM lead WHERE data IS NOT NULL LIMIT 1').first()) await fetch(env.SITE + '/api/lead?flush', { method: 'POST' });
  },
};
