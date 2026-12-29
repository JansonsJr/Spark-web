// Client offers that live in the CRM (contract offer.v1: INTEGRATION.md). The website keeps nothing: every opening reads the CRM.
// Env CRM_URL + CRM_KEY (scopes offers:read, offers:event, offers:configure), server only.
import { catalogue, facts, ownDesign } from './offer.js';
import { pickFields } from './fields.js';

export const TOKEN = /^[A-Za-z0-9]{40}$/; // case-sensitive
const CONFIRMED = ['online', 'updated', 'changes_requested', 'accepted', 'rejected']; // only for a CRM that does not send `indicative`
// What the page may tell the CRM. "accepted" = "I want to order", a non-binding wish (Jansons 2026-12-22): only the contract binds.
const EVENTS = ['viewed', 'accepted', 'changes_requested', 'rejected', 'comment'];

// -> Response of the CRM; null = the CRM says there is no such offer. Everything else throws: the page then says "temporarily unavailable".
async function call(path, accept, ms, fetcher, body, method = 'POST', more, pass = [409]) {
  const u = new URL(process.env.CRM_URL), key = process.env.CRM_KEY;
  if (u.protocol !== 'https:' || !key) throw new Error('off');
  const r = await fetcher(new URL('/api/integration/v1/offers/' + path, u).href, { ...(body && { method, body: JSON.stringify(body) }), headers: { accept, authorization: 'Bearer ' + key, ...(body && { 'content-type': 'application/json' }), ...more }, redirect: 'error', signal: AbortSignal.timeout(ms) });
  if (r.status === 404 && /json/.test(r.headers.get('content-type') || '')) return null; // an HTML 404 is not the CRM's answer
  if (!r.ok && !(body && pass.includes(r.status)) && !(more && r.status === 403)) throw new Error('status ' + r.status);
  return r;
}

// file: pdf = the offer, legal-pack, advance-invoice and final-invoice = papers of the order, there once the seller has sent them.
// The papers need the access the CRM gives for a code (crmUnlock); 'locked' = the CRM no longer takes it.
export async function crmPdf(token, file, fetcher = fetch, access) {
  const r = await call(token + '/' + file, 'application/pdf, application/json', 25000, fetcher, null, 'GET', access && { 'x-documents-access': access });
  if (!r) return null;
  if (r.status === 403) { if ((await r.json().catch(() => null))?.error === 'code_required') return 'locked'; throw new Error('status 403'); }
  const b = Buffer.from(await r.arrayBuffer());
  if (b.subarray(0, 5).toString() !== '%PDF-') throw new Error('not a pdf');
  return b;
}

export async function crmOffer(token, fetcher = fetch) {
  const r = await call(token, 'application/json', 8000, fetcher);
  return r && view(await r.json());
}

// The client's answer or "viewed" -> [status, body] for the browser.
export async function crmEvent(token, b, fetcher = fetch) {
  const comment = b?.comment ?? '';
  if (!EVENTS.includes(b?.event) || !Number.isInteger(b.revision) || b.revision < 1 || typeof comment !== 'string' || comment.trim().length > 2000 || ['changes_requested', 'comment'].includes(b.event) && !comment.trim()) return [400, { error: 'bad_request' }];
  const r = await call(token + '/events', 'application/json', 8000, fetcher, { event: b.event, revision: b.revision, ...(comment.trim() && { comment: comment.trim() }) });
  if (!r) return [404, { error: 'not_found' }];
  const j = await r.json();
  if (r.status === 409 && ['stale_revision', 'already_answered', 'not_published'].includes(j.code)) return [409, { error: j.code }];
  if (r.status === 409 || j.ok !== true) throw new Error('event ' + r.status);
  return [200, { ok: true }];
}

// The contract and the invoice open only with a code from the client's e-mail (Jansons 2026-12-28). The CRM knows the address, sends the code,
// checks it and counts the tries; the access it gives back stays in a cookie. -> [status, body, access, seconds]
export const ACCESS = /^[A-Za-z0-9]{40,128}$/;
const json429 = async r => (await r.json().catch(() => null))?.error === 'too_many_attempts' ? 'locked' : 'too_many'; // locked = this code is spent, too_many = the CRM's request limit
export async function crmCode(token, b, fetcher = fetch) {
  const email = typeof b.email === 'string' ? b.email.trim() : '';
  if (email.length > 160 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return [400, { error: 'bad_email' }];
  const r = await call(token + '/documents-code', 'application/json', 15000, fetcher, { email }, 'POST', null, [422, 429]);
  if (!r) return [404, { error: 'not_found' }];
  if (!r.ok) return [409, { error: r.status === 422 ? (await r.json().catch(() => null))?.error === 'wrong_email' ? 'wrong_email' : 'bad_email' : await json429(r) }];
  const j = await r.json(); if (j.sent !== true) throw new Error('code not sent');
  return [200, { ok: true, minutes: Number.isInteger(j.code_minutes) ? j.code_minutes : 10 }]; // a CRM older than the wrong_email answer says this for a strange address too
}
export async function crmUnlock(token, b, fetcher = fetch) {
  const code = typeof b.code === 'string' ? b.code.trim() : '';
  if (!/^\d{6}$/.test(code)) return [400, { error: 'wrong_code' }];
  const r = await call(token + '/documents-access', 'application/json', 8000, fetcher, { code }, 'POST', null, [422, 429]);
  if (!r) return [404, { error: 'not_found' }];
  if (!r.ok) return [409, { error: r.status === 422 ? 'wrong_code' : await json429(r) }];
  const j = await r.json(), left = Math.floor((Date.parse(j.expires_at) - Date.now()) / 1000); if (!ACCESS.test(j.access) || !(left > 0)) throw new Error('access shape');
  return [200, { ok: true }, j.access, left];
}
// The client has read the papers and approves them. Only a device that may open them can do it; not a signature: the contract is signed apart.
export async function crmApprove(token, b, access, fetcher = fetch) {
  if (!Number.isInteger(b.revision) || b.revision < 1) return [400, { error: 'bad_request' }];
  if (!ACCESS.test(access)) return [409, { error: 'code_required' }];
  const r = await call(token + '/documents-approval', 'application/json', 8000, fetcher, { revision: b.revision }, 'POST', { 'x-documents-access': access });
  if (!r) return [404, { error: 'not_found' }];
  const j = await r.json();
  if (r.status === 403 && j.error === 'code_required') return [409, { error: 'code_required' }, '', 0]; // the access has ended: the cookie goes too
  if (r.status === 409 && j.code === 'stale_revision') return [409, { error: 'stale_revision' }];
  if (!r.ok || j.ok !== true) throw new Error('approval ' + r.status);
  return [200, { ok: true }];
}

// A configuration the client changed in the configurator -> the same offer. The CRM decides what it means: "updated" = nobody has checked
// the enquiry yet, so it is replaced (revision + 1); "requested" = the seller's offer stays and gets the client's wish. The comment follows as its own event.
export async function crmConfigure(token, b, host, fetcher = fetch) {
  const comment = b?.comment ?? ''; let fields;
  if (!Number.isInteger(b?.revision) || b.revision < 1 || typeof comment !== 'string' || comment.trim().length > 2000) return [400, { error: 'bad_request' }];
  try { fields = pickFields({ ...b, options: [] }, host, { gelcoat: 50, decking: 50, configuration_url: 500 }); } catch { return [400, { error: 'bad_request' }]; }
  const r = await call(token + '/configuration', 'application/json', 8000, fetcher, { revision: b.revision, ...fields }, 'PUT');
  if (!r) return [404, { error: 'not_found' }];
  const j = await r.json();
  if (r.status === 409 && ['stale_revision', 'already_answered'].includes(j.code)) return [409, { error: j.code }];
  if (r.status === 409 || !['updated', 'requested'].includes(j.result)) throw new Error('configuration ' + r.status);
  const out = { ok: true, result: j.result };
  if (comment.trim()) { // the configuration is already saved, so a lost comment is told apart from "not sent"
    const [code] = await crmEvent(token, { event: 'changes_requested', revision: j.revision, comment }, fetcher).catch(() => [503]);
    if (code !== 200) out.comment = false;
  }
  return [200, out];
}

const HISTORY = ['revised', 'configuration_updated', 'configuration_wish', 'changes_requested', 'comment'];
const minute = s => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Riga', dateStyle: 'short', timeStyle: 'short' }).format(new Date(s));
// What happened to the offer, newest first. Extra information only: anything unknown or broken is left out and never closes the page.
function past(j, d, lang) {
  const out = [];
  for (const h of Array.isArray(j.history) ? j.history : []) {
    if (!HISTORY.includes(h?.kind) || Number.isNaN(Date.parse(h.at))) continue;
    const last = out.at(-1), comment = typeof h.comment === 'string' ? h.comment.trim() : '';
    // The website sends the comment of a changed configuration right after it (crmConfigure above): one thing for the client.
    if (h.kind === 'changes_requested' && last?.kind.startsWith('configuration_') && !last.comment && last.revision === h.revision && Date.parse(h.at) - last.time < 60e3) { last.comment = comment; continue; }
    out.push({ kind: h.kind, time: Date.parse(h.at), at: minute(h.at), revision: h.revision, net: Number.isFinite(h.net) ? h.net : null, comment, wish: h.wish });
  }
  const wait = j.change_pending_at && out.findLast(h => h.kind === 'configuration_wish'); // only the waiting change can be compared with the offer on the page
  if (wait && wait.wish && j.configuration) wait.changed = changed(j.configuration, wait.wish, d, lang);
  return out.reverse();
}
function changed(c, w, d, lang) {
  const list = x => Array.isArray(x) ? x : [], a = list(c.options), b = list(w.option_codes), low = x => String(x || '').toLowerCase();
  const hull = x => d.colours.find(k => k.id === x.gelcoat)?.[lang] || (/^#[0-9a-f]{6}$/.test(low(x.gelcoat_hex)) ? `${lang === 'lv' ? 'Individuāla krāsa' : 'Custom colour'} ${low(x.gelcoat_hex).toUpperCase()}` : null);
  const deck = (x, ids) => (ownDesign(ids) || d.deckColours.find(k => k.id === (x.decking || 'light-grey')))?.[lang];
  const more = (p, q) => q.filter(i => !p.includes(i) && i !== 'hullCustomColour' && !d.deckOptions.includes(i)).map(i => d.options.find(o => o.id === i)?.[lang]).filter(Boolean);
  const h = hull(w), k = deck(w, b);
  return { hull: h !== hull(c) ? h : null, deck: k !== deck(c, a) ? k : null, add: more(a, b), drop: more(b, a) };
}

// The order behind the offer, once the seller has started it. An unknown stage is left out: the page then says what it says without an order.
const STAGES = ['documents_preparing', 'documents_sent', 'advance_paid', 'in_production', 'ready', 'delivered'], MAKING = ['hull_parts', 'assembly', 'handover_prep'];
function ordered(x) {
  if (!STAGES.includes(x?.stage)) return null;
  const sum = v => Number.isFinite(v) && v >= 0 ? v : null;
  return { stage: x.stage, making: MAKING.indexOf(x.production_stage?.code), vat: x.vat_included === true, advance: sum(x.advance), paid: sum(x.paid), remaining: sum(x.remaining),
    // Papers of the order, there once the seller has sent them. The addresses are the CRM's: the page links to our own server, which has the key.
    legal: !!x.legal_pack_url, invoice: !!x.advance_invoice_url, invoiceNo: typeof x.advance_invoice_number === 'string' ? x.advance_invoice_number : '', due: /^\d{4}-\d{2}-\d{2}$/.test(x.advance_due_at) ? x.advance_due_at : null,
    final: !!x.final_invoice_url, finalNo: typeof x.final_invoice_number === 'string' ? x.final_invoice_number : '', finalSum: sum(x.final_invoice_amount), finalDue: /^\d{4}-\d{2}-\d{2}$/.test(x.final_invoice_due_at) ? x.final_invoice_due_at : null,
    approve: !!x.legal_pack_url && x.documents_approved_at === null, approvedAt: Number.isNaN(Date.parse(x.documents_approved_at)) ? null : minute(x.documents_approved_at) }; // the field is missing in an older CRM: no button
}

const day = s => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Riga' }).format(new Date(s));

// The CRM answer as the record offerPage() draws. Prices only from the CRM; pictures, colour names and technical data from the site's catalogue.
function view(j) {
  const num = v => { if (typeof v !== 'number' || !Number.isFinite(v)) throw new Error('shape'); return v; };
  if (!j?.number || !Array.isArray(j.lines)) throw new Error('shape');
  const d = catalogue(), lang = j.locale === 'en' ? 'en' : 'lv', c = j.configuration, code = j.model?.code;
  const model = /^ST(330|270)$/.test(code) ? code : null, codes = c?.options || [];
  const hull = d.colours.find(x => x.id === c?.gelcoat), own = ownDesign(codes);
  const deck = own || d.deckColours.find(x => x.id === (c?.decking || 'light-grey'));
  const hex = hull?.hex || (/^#[0-9a-f]{6}$/i.test(c?.gelcoat_hex) ? c.gelcoat_hex.toLowerCase() : null);
  // A colour without a public code: the CRM's own words, "Korpusa krāsa: RAL 3020" -> "RAL 3020".
  const said = (key, note) => note || j.lines.find(l => l.key === key)?.name.replace(/^[^:]*:\s*/, '');
  const hullName = hull?.[lang] || said('gelcoat', c?.gelcoat_note), deckName = deck?.[lang] || said('decking', c?.decking_note);
  const named = l => {
    if (l.code === 'base' && model) return { base: model };
    if (l.code === 'hull' && hull) return { hull: hull[lang] };
    if (l.code === 'deck' && deck) return { deck: deck[lang] };
    return d.options.find(o => o.id === l.code)?.[lang] || String(l.name ?? '');
  };
  let edit = null;
  if (model && c && (hull || hex)) {
    const ids = codes.filter(i => d.options.some(o => o.id === i)); if (!hull && !ids.includes('hullCustomColour')) ids.push('hullCustomColour');
    const q = new URLSearchParams({ lang, for: j.number, ...(model === 'ST270' && { model: 'st270' }), config: ids.join(','), ...(hull ? { colour: hull.id } : { custom: hex.slice(1) }), ...(ids.includes('softNonskidStandard') && deck && { deck: deck.id }) });
    if (ids.includes('softNonskidCustom')) { const l = c.deck_colors; if (Array.isArray(l) && l.length === 2 && l.every(x => /^#[0-9a-f]{6}$/i.test(x))) { q.set('top', l[0].slice(1)); q.set('bottom', l[1].slice(1)); } if (/^(spark|own)$/.test(c.deck_logo)) q.set('logo', c.deck_logo); }
    edit = (lang === 'lv' ? '/lv' : '') + '/explore#configurator?' + String(q).replace(/%2C/g, ',');
  }
  const order = j.status === 'rejected' ? null : ordered(j.order);
  const s = j.seller, revised = j.revised_at || j.updated_at; // updated_at: CRM versions before revised_at
  return {
    crm: true, no: String(j.number), lang, model, estimate: typeof j.indicative === 'boolean' ? j.indicative : !CONFIRMED.includes(j.status), accepted: j.status === 'accepted' || !!order, order, rejected: j.status === 'rejected', changes: !!j.changes_requested_at || j.status === 'changes_requested', pending: !!j.change_pending_at, revision: num(j.revision), updated: day(revised),
    client: j.customer?.name || '', created: day(j.published_at || revised), validUntil: j.valid_until || null,
    contact: s?.name && s.phone && s.email ? { name: s.name, phone: s.phone, email: s.email } : null,
    hull: c && hullName ? { id: hull?.id, hex, name: hullName } : null, deck: c && deckName ? { id: deck?.id, hex: deck?.hex, name: deckName } : null,
    wheels: codes.includes('railblazaBeachWheel'), bags: codes.includes('meshBagsSet'),
    rows: j.lines.map(l => ({ name: named(l), qty: num(l.qty), total: num(l.total), quoted: d.options.some(o => o.id === l.code && (o.price === null || o.from)) })),
    total: num(j.net), vatRate: num(j.vat_rate), vat: num(j.vat), gross: num(j.gross), note: j.note || '', history: past(j, d, lang),
    ...(model === 'ST330' && facts(d, lang)), edit
  };
}
