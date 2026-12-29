// The page a client opens (rewrite in vercel.json). Anyone with the link can open it, the key is random.
//   /offers/<40 letters and digits>      offer in the CRM, read on every opening; + /pdf = the CRM's PDF through our server, ?legal=1, ?invoice=1 and ?final=1 = contract, advance invoice and final invoice, only after a code from the client's e-mail;
//                                        POST { event, revision, comment } = viewed or the client's answer -> CRM
//                                        POST { event: 'configuration', revision, comment, gelcoat, ... } = the client changed the boat in the configurator
//                                        POST { event: 'code' } = send the code, { event: 'unlock', code } = open the papers on this device, { event: 'documents_approved', revision } = the client approves the papers
//   /offers/p-<40 hex>                   enquiry that waited for the CRM (_lib/queue.js): "being prepared", then goes to the CRM offer
//   /offers/<number>-<32 hex>            offer stored by the website (/admin)
import { blobStore } from './_lib/blob.js';
import { ID, today, state, offerPage, gonePage } from './_lib/offer.js';
import { QUEUE_ID, queueGet } from './_lib/queue.js';
import { TOKEN, crmOffer, crmPdf, crmEvent, crmConfigure, crmCode, crmUnlock, crmApprove, ACCESS } from './_lib/crm.js';

export default async function handler(req, res, deps = {}) {
  const u = new URL(req.url, 'https://x');
  const raw = String(req.query?.id ?? u.searchParams.get('id') ?? u.pathname.split('/').pop()), id = raw.toLowerCase(), asks = k => req.query?.[k] ?? u.searchParams.get(k);
  const file = asks('legal') ? 'legal-pack' : asks('invoice') ? 'advance-invoice' : asks('final') ? 'final-invoice' : asks('pdf') ? 'pdf' : '';
  const from = String(req.query?.lang ?? u.searchParams.get('lang') ?? ''), known = /^(lv|en)$/.test(from); // ?lang = the language of the page the client came from
  const visitor = { lang: known ? from : /^lv\b/i.test(req.headers?.['accept-language'] || '') ? 'lv' : 'en' }; // only for pages that do not know the offer's language
  const access = /(?:^|;\s*)doc=([^;]*)/.exec(req.headers?.cookie || '')?.[1] || '', keep = (value, seconds) => res.setHeader('Set-Cookie', `doc=${value}; Path=/offers/${raw}; Max-Age=${seconds}; HttpOnly; Secure; SameSite=Lax`);
  const fail = e => console.error('CRM offer failed:', e.name, e.message, e.cause?.code || e.cause?.message || ''); // no token or client data in logs
  const send = (code, body, type = 'text/html; charset=utf-8') => {
    for (const [k, v] of Object.entries({ 'Content-Type': type, 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow, noarchive', 'Referrer-Policy': 'no-referrer', 'X-Frame-Options': 'DENY', 'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self' data: blob:; worker-src 'self' blob:; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'" })) res.setHeader(k, v);
    return res.status(code).send(body);
  };
  if (req.method === 'POST' && TOKEN.test(raw)) { // no login or cookie: whoever has the link may answer, as with a paper offer
    res.setHeader('Cache-Control', 'no-store');
    const event = req.body?.event;
    let out; try { out = event === 'code' ? await crmCode(raw, req.body, deps.fetch) : event === 'unlock' ? await crmUnlock(raw, req.body, deps.fetch) : event === 'documents_approved' ? await crmApprove(raw, req.body, access, deps.fetch) : event === 'configuration' ? await crmConfigure(raw, req.body, req.headers?.['x-forwarded-host'] || req.headers?.host, deps.fetch) : await crmEvent(raw, req.body, deps.fetch); } catch (e) { fail(e); out = [503, { error: 'unavailable' }]; }
    if (out[0] !== 400) console.log('CRM offer answer:', event, out[0], out[1].error || out[1].result || '', out[1].comment === false ? 'comment lost' : ''); // no token or client data
    if (out.length > 2) keep(out[2], out[3]);
    return res.status(out[0]).json(out[1]);
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') return send(405, gonePage('none', visitor));
  if (TOKEN.test(raw)) try {
    if (file && file !== 'pdf') {
      const b = ACCESS.test(access) ? await crmPdf(raw, file, deps.fetch, access) : 'locked';
      if (b !== 'locked') return b ? send(200, b, 'application/pdf') : send(404, gonePage('none', visitor));
      if (access) keep('', 0);
      res.setHeader('Location', `/offers/${raw}?code=${{ 'legal-pack': 'legal', 'advance-invoice': 'invoice', 'final-invoice': 'final' }[file]}`); return send(302, '');
    }
    if (file) { const b = await crmPdf(raw, file, deps.fetch); return b ? send(200, b, 'application/pdf') : send(404, gonePage('none', visitor)); }
    const o = await crmOffer(raw, deps.fetch);
    if (!o) return send(404, gonePage('none', visitor));
    return o.validUntil && today(deps.now) > o.validUntil && !o.accepted && !o.estimate ? send(410, gonePage('expired', o)) : send(200, offerPage(o, deps.now, ACCESS.test(access)));
  } catch (e) { fail(e); res.setHeader('Retry-After', '60'); return send(503, gonePage('down', visitor)); }
  if (QUEUE_ID.test(id)) try {
    const q = await queueGet(id, deps);
    if (!q) return send(404, gonePage('none', visitor));
    if (q.token) { res.setHeader('Cache-Control', 'no-store'); res.setHeader('Referrer-Policy', 'no-referrer'); return res.redirect(302, '/offers/' + q.token + (known ? '?lang=' + from : '')); }
    res.setHeader('Refresh', '60'); return send(200, gonePage('wait', visitor));
  } catch (e) { fail(e); return send(503, gonePage('down', visitor)); }
  if (!ID.test(id)) return send(404, gonePage('none', visitor));
  try {
    const o = await (deps.store || blobStore(req)).read(`offers/${id}.json`);
    if (!o) return send(404, gonePage('none', visitor));
    const s = state(o, deps.now);
    return s === 'live' ? send(200, offerPage(o)) : send(410, gonePage(s, o));
  } catch { return send(503, gonePage('none', visitor)); }
}
