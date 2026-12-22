// /api/lead: website enquiries -> SPARK-CRM `POST /api/public/v1/leads` (contract: INTEGRATION.md).
//   GET  -> { on }   is the CRM connected? When not, the forms open the visitor's email app as before.
//   POST { name, email, phone, interest, message, model, options, link, lang, website } -> 201 { ok }
// Env CRM_URL = the CRM tenant's https address, e.g. https://crm.example.com. Not set = off.
const LIMITS = { name: 255, email: 255, phone: 50, interest: 255, message: 4000, model: 50, website: 255 }; // CRM limits; message leaves room for the link

const crmUrl = () => { try { const u = new URL(process.env.CRM_URL); return u.protocol === 'https:' ? new URL('/api/public/v1/leads', u).href : null; } catch { return null; } };

export function makeLead(b, host) {
  const bad = field => Object.assign(new Error('bad_field'), { code: 'bad_field', field });
  const x = {};
  for (const [k, max] of Object.entries(LIMITS)) {
    const v = b[k] ?? '';
    if (typeof v !== 'string' || v.trim().length > max) throw bad(k);
    if (v.trim()) x[k] = v.trim();
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x.email || '')) throw bad('email');
  x.name ||= x.email; // the configurator form asks only for an email, the CRM needs a name
  const o = b.options ?? [];
  if (!Array.isArray(o) || o.length > 30 || o.some(s => typeof s !== 'string' || s.length > 255)) throw bad('options');
  if (o.length) x.options = o;
  // v1 has no fields for the configuration link and language, so they go under the message.
  const extra = [];
  if (b.link) {
    let u; try { u = new URL(b.link); } catch {}
    if (!u || u.host !== host || u.href.length > 900) throw bad('link');
    extra.push('Konfigurācija: ' + u.href);
  }
  if (['en', 'lv'].includes(b.lang)) extra.push('Valoda: ' + b.lang);
  if (extra.length) x.message = [x.message, extra.join('\n')].filter(Boolean).join('\n\n');
  return x;
}

export default async function handler(req, res, deps = {}) {
  const url = crmUrl();
  if (req.method === 'GET') {
    res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=3600'); // a new deployment clears it, and a changed CRM_URL needs one anyway
    return res.status(200).json({ on: !!url });
  }
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  if (!url) return res.status(503).json({ error: 'off' });
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  let origin = null; try { origin = new URL(req.headers.origin).host; } catch {}
  if (origin !== host) return res.status(403).json({ error: 'bad_origin' });
  let lead;
  try { lead = makeLead(req.body || {}, host); } catch (e) { return res.status(400).json({ error: 'bad_field', field: e.field }); }
  try {
    const r = await (deps.fetch || fetch)(url, { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify(lead), redirect: 'error', signal: AbortSignal.timeout(8000) });
    if (r.status === 201) return res.status(201).json({ ok: true });
    console.error('CRM lead refused:', r.status); // status only, no personal data in logs
  } catch (e) { console.error('CRM lead failed:', e.name); }
  return res.status(502).json({ error: 'crm' });
}
