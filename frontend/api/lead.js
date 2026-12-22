import { createHash } from 'node:crypto';
// /api/lead: website enquiries -> SPARK-CRM `POST /api/public/v1/leads` (contract: INTEGRATION.md).
//   GET  -> { on }   is the CRM connected? When not, the forms open the visitor's email app as before.
//   POST { name, email, phone, interest, message, model, gelcoat, gelcoat_hex, decking, options, option_codes, configuration_url, locale, website } -> 201 { ok, offer_token? }
// Env CRM_URL = the CRM tenant's https address, e.g. https://crm.example.com; CRM_KEY = its API key (scope leads:write). Either one missing = off.
const LIMITS = { name: 255, email: 255, phone: 50, interest: 255, message: 5000, model: 50, gelcoat: 50, decking: 50, configuration_url: 500, locale: 5, website: 255 };

const crmUrl = () => { try { const u = new URL(process.env.CRM_URL); return u.protocol === 'https:' && process.env.CRM_KEY ? new URL('/api/public/v1/leads', u).href : null; } catch { return null; } };

export function makeLead(b, host) {
  const bad = field => Object.assign(new Error('bad_field'), { code: 'bad_field', field });
  const x = {};
  for (const [k, max] of Object.entries(LIMITS)) {
    const v = b[k] ?? '';
    if (typeof v !== 'string' || v.trim().length > max) throw bad(k);
    if (v.trim()) x[k] = v.trim();
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x.email || '')) throw bad('email');
  if (!x.name) throw bad('name');
  for (const k of ['options', 'option_codes']) {
    const o = b[k] ?? [];
    if (!Array.isArray(o) || o.length > 30 || o.some(s => typeof s !== 'string' || s.length > 255)) throw bad(k);
    if (o.length) x[k] = o;
  }
  if (b.gelcoat_hex) {
    if (!/^#[0-9a-f]{6}$/i.test(b.gelcoat_hex)) throw bad('gelcoat_hex');
    x.gelcoat_hex = b.gelcoat_hex;
  }
  if (x.configuration_url) {
    let u; try { u = new URL(x.configuration_url); } catch {}
    if (!u || !/^https?:$/.test(u.protocol) || u.host !== host) throw bad('configuration_url');
  }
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
  const body = JSON.stringify(lead);
  try {
    const r = await (deps.fetch || fetch)(url, { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json', authorization: 'Bearer ' + process.env.CRM_KEY,
      'idempotency-key': createHash('sha256').update(body).digest('hex') }, body, redirect: 'error', signal: AbortSignal.timeout(8000) });
    if (r.status === 201) {
      console.log('CRM lead accepted, limit per minute:', r.headers.get('x-ratelimit-limit')); // 300 = CRM_KEY recognised, 10 = not
      const t = (await r.json().catch(() => null))?.offer_token; // only with a recognised key; the lead is saved either way
      return res.status(201).json(/^[A-Za-z0-9]{40}$/.test(t || '') ? { ok: true, offer_token: t } : { ok: true });
    }
    console.error('CRM lead refused:', r.status); // status only, no personal data in logs
  } catch (e) { console.error('CRM lead failed:', e.name); }
  return res.status(502).json({ error: 'crm' });
}
