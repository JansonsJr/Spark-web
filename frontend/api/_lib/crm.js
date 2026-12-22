// Client offers that live in the CRM (contract offer.v1: INTEGRATION.md). The website keeps nothing: every opening reads the CRM.
// Env CRM_URL + CRM_KEY (scope offers:read), server only.
import { catalogue, facts } from './offer.js';

export const TOKEN = /^[A-Za-z0-9]{40}$/; // case-sensitive
const CONFIRMED = ['online', 'updated', 'accepted', 'rejected']; // anything else, e.g. "requested": the client's own configuration, price is indicative

// -> Response of the CRM; null = the CRM says there is no such offer. Everything else throws: the page then says "temporarily unavailable".
async function get(path, accept, ms, fetcher) {
  const u = new URL(process.env.CRM_URL), key = process.env.CRM_KEY;
  if (u.protocol !== 'https:' || !key) throw new Error('off');
  const r = await fetcher(new URL('/api/integration/v1/offers/' + path, u).href, { headers: { accept, authorization: 'Bearer ' + key }, redirect: 'error', signal: AbortSignal.timeout(ms) });
  if (r.status === 404 && /json/.test(r.headers.get('content-type') || '')) return null; // an HTML 404 is not the CRM's answer
  if (!r.ok) { const { createHash } = await import('node:crypto'), t = key.trim(); console.error('TEMP key check: length', key.length, 'trimmed', t.length, 'spk_', t.startsWith('spk_'), 'whitespace inside', (t.match(/\s/g) || []).length, 'dashes', (t.match(/-/g) || []).length, 'other', (t.match(/[^\w\s-]/g) || []).length, 'fingerprint', createHash('sha256').update(t).digest('hex').slice(0, 8)); }
  if (!r.ok) throw new Error('status ' + r.status);
  return r;
}

export async function crmPdf(token, fetcher = fetch) {
  const r = await get(token + '/pdf', 'application/pdf, application/json', 25000, fetcher);
  if (!r) return null;
  const b = Buffer.from(await r.arrayBuffer());
  if (b.subarray(0, 5).toString() !== '%PDF-') throw new Error('not a pdf');
  return b;
}

export async function crmOffer(token, fetcher = fetch) {
  const r = await get(token, 'application/json', 8000, fetcher);
  return r && view(await r.json());
}

const day = s => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Riga' }).format(new Date(s));

// The CRM answer as the record offerPage() draws. Prices only from the CRM; pictures, colour names and technical data from the site's catalogue.
function view(j) {
  const num = v => { if (typeof v !== 'number' || !Number.isFinite(v)) throw new Error('shape'); return v; };
  if (!j?.number || !Array.isArray(j.lines)) throw new Error('shape');
  const d = catalogue(), lang = j.locale === 'en' ? 'en' : 'lv', c = j.configuration, code = j.model?.code;
  const model = /^ST(330|270)$/.test(code) ? code : null, codes = c?.options || [];
  const hull = d.colours.find(x => x.id === c?.gelcoat), own = codes.includes('softNonskidCustom');
  const deck = own ? { id: 'own', hex: '#b0783f', en: 'Own design', lv: 'Savs dizains' } : d.deckColours.find(x => x.id === (c?.decking || 'light-grey'));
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
    const q = new URLSearchParams({ lang, ...(model === 'ST270' && { model: 'st270' }), config: ids.join(','), ...(hull ? { colour: hull.id } : { custom: hex.slice(1) }), ...(ids.includes('softNonskidStandard') && deck && { deck: deck.id }) });
    edit = (lang === 'lv' ? '/lv' : '') + '/explore#configurator?' + String(q).replace(/%2C/g, ',');
  }
  const s = j.seller, revised = j.revised_at || j.updated_at; // updated_at: CRM versions before revised_at
  return {
    crm: true, no: String(j.number), lang, model, estimate: j.indicative === true || !CONFIRMED.includes(j.status), accepted: j.status === 'accepted', revision: num(j.revision), updated: day(revised),
    client: j.customer?.name || '', created: day(j.published_at || revised), validUntil: j.valid_until || null,
    contact: s?.name && s.phone && s.email ? { name: s.name, phone: s.phone, email: s.email } : null,
    hull: c && hullName ? { id: hull?.id, hex, name: hullName } : null, deck: c && deckName ? { id: deck?.id, hex: deck?.hex, name: deckName } : null,
    wheels: codes.includes('railblazaBeachWheel'), bags: codes.includes('meshBagsSet'),
    rows: j.lines.map(l => ({ name: named(l), qty: num(l.qty), total: num(l.total) })),
    total: num(j.net), vatRate: num(j.vat_rate), vat: num(j.vat), gross: num(j.gross), note: j.note || '',
    ...(model === 'ST330' && facts(d, lang)), edit
  };
}
