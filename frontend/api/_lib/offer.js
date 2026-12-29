// Client offers: builds the frozen offer record from a configurator link and renders the client page.
// Prices, names and specs come from window.SPARK in explore.html (the one place the site keeps them) and are copied
// into the record, so a later price change never alters an offer that was already sent.
import fs from 'node:fs';
import vm from 'node:vm';
import { randomBytes } from 'node:crypto';

const bad = field => Object.assign(new Error('bad ' + field), { code: 'bad_field', field });
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const ID = /^[a-z0-9-]{1,24}-[a-f0-9]{32}$/;
export const today = (now = Date.now()) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Riga' }).format(now); // YYYY-MM-DD
export const state = (o, now) => o.revoked ? 'revoked' : today(now) > o.validUntil ? 'expired' : 'live';

let cat;
export function catalogue() {
  if (cat) return cat;
  const html = fs.readFileSync(new URL('../../explore.html', import.meta.url), 'utf8');
  const a = html.indexOf('window.SPARK = {'), b = html.indexOf('window.SPARK.visualisation', a);
  if (a < 0 || b < 0) throw new Error('catalogue not found in explore.html');
  const box = { window: {} };
  vm.runInNewContext(html.slice(a, b), box, { timeout: 1000 });
  return cat = JSON.parse(JSON.stringify(box.window.SPARK));
}

// A two-colour deck is always pictured in SPARK caramel and black (hex), whatever colours are chosen.
export const ownDesign = ids => ids.includes('softNonskidCustom') ? { id: 'own', hex: '#b0783f', en: 'Own design', lv: 'Savs dizains' } : null;

// Accepts any configurator or offer link of the site. Same defaults as readRoute() in explore.html.
export function readLink(link, d = catalogue()) {
  let hash = ''; try { hash = new URL(link).hash; } catch { throw bad('link'); }
  if (!/^#(configurator|offer)\?/.test(hash)) throw bad('link');
  const p = new URLSearchParams(hash.split('?')[1]);
  if (p.get('model') === 'st270') throw Object.assign(new Error('st270'), { code: 'no_price' });
  if (p.has('id') || !p.has('config')) throw bad('link');
  const raw = p.get('config'); let ids;
  try { ids = raw.startsWith('[') ? JSON.parse(raw) : raw.split(',').filter(Boolean); } catch { throw bad('link'); }
  if (!Array.isArray(ids) || ids.some(i => !d.options.some(o => o.id === i))) throw bad('link');
  ids = [...new Set(ids)];
  if (ids.filter(i => d.deckOptions.includes(i)).length > 1) throw bad('link');
  if (!['dark-grey', 'black'].includes(p.get('deck'))) ids = ids.filter(i => i !== 'softNonskidStandard'); // light grey is included, not a paid option
  const customHull = ids.includes('hullCustomColour'), ownDeck = ownDesign(ids);
  const custom = /^[0-9a-f]{6}$/i.test(p.get('custom') || '') ? '#' + p.get('custom').toLowerCase() : null;
  if (customHull && !custom) throw bad('link');
  const hull = d.colours.find(c => c.id === p.get('colour')) || d.colours[0];
  const deck = ids.includes('softNonskidStandard') && d.deckColours.find(c => c.id === p.get('deck')) || d.deckColours[0];
  const layers = ids.includes('softNonskidCustom') ? Object.fromEntries(['top', 'bottom', 'logo'].filter(k => (k === 'logo' ? /^(spark|own)$/ : /^[0-9a-f]{6}$/i).test(p.get(k) || '')).map(k => [k, p.get(k).toLowerCase()])) : {};
  return { ids, layers, customHull, ownDeck, hull: customHull ? { id: null, hex: custom, en: 'Custom colour', lv: 'Individuāla krāsa' } : hull,
    deck: ownDeck || deck };
}

const text = (v, field, max, need = true) => { const s = String(v ?? '').trim(); if ((need && !s) || s.length > max || /[\r\n]/.test(s)) throw bad(field); return s; };
const picture = (v, field) => { if (typeof v !== 'string' || v.length > 1.5e6 || !/^data:image\/(webp|png);base64,[A-Za-z0-9+/=]+$/.test(v)) throw bad(field); return v; };

const LV_VALUE = { 'Carbon fibre / glass fibre': 'Oglekļa šķiedra / stikla šķiedra', 'ZeroJet electric jet': 'ZeroJet elektriskā strūklas piedziņa' }; // same as specVal() in explore.html

// Technical data and standard equipment of the ST330 in one language.
export const facts = (d, lang) => ({
  specs: d.specs.map(([en, lv, rows]) => ({ name: lang === 'lv' ? lv : en, rows: rows.map(r => [lang === 'lv' ? r[1] : r[0], (lang === 'lv' && LV_VALUE[r[2]] || r[2]).replace('≤', lang === 'lv' ? 'līdz' : 'up to')]) })),
  standard: d.standard.map(s => lang === 'lv' ? s[1] : s[0])
});

export function makeOffer(b, user, now = Date.now()) {
  const d = catalogue(), lang = b.lang === 'lv' ? 'lv' : 'en', c = readLink(b.link, d);
  const no = text(b.no, 'no', 24); if (!/^[A-Za-z0-9-]+$/.test(no)) throw bad('no');
  const day = today(now), validUntil = String(b.validUntil || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(validUntil) || new Date(validUntil + 'T00:00:00Z').toJSON()?.slice(0, 10) !== validUntil || validUntil < day) throw bad('validUntil');
  const email = text(b.email, 'email', 120); if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email)) throw bad('email');
  const phone = text(b.phone, 'phone', 30); if (!/^[+\d ()-]+$/.test(phone)) throw bad('phone');
  const chosen = d.options.filter(o => c.ids.includes(o.id));
  const edit = new URLSearchParams({ lang, config: c.ids.join(',') });
  if (c.hull.id) edit.set('colour', c.hull.id); else edit.set('custom', c.hull.hex.slice(1));
  if (c.ids.includes('softNonskidStandard')) edit.set('deck', c.deck.id);
  for (const [k, v] of Object.entries(c.layers)) edit.set(k, v);
  return {
    v: 1, id: `${no.toLowerCase()}-${randomBytes(16).toString('hex')}`, no, lang, model: 'ST330', client: text(b.client, 'client', 80),
    created: day, validUntil, delivery: text(b.delivery, 'delivery', 80, false), contact: { name: text(b.contact, 'contact', 80), phone, email }, by: user.email, revoked: null,
    hull: { name: c.hull[lang], hex: c.hull.hex, id: c.hull.id }, deck: { name: c.deck[lang], hex: c.deck.hex, id: c.deck.id },
    wheels: c.ids.includes('railblazaBeachWheel'), bags: c.ids.includes('meshBagsSet'),
    base: d.base, items: chosen.map(o => ({ name: o[lang], price: o.price, from: !!o.from })), terms: true, total: chosen.reduce((s, o) => s + (o.price || 0), d.base),
    ...facts(d, lang), edit: (lang === 'lv' ? '/lv' : '') + '/explore#configurator?' + String(edit).replace(/%2C/g, ','),
    pics: c.customHull ? { main: picture(b.pics?.main, 'pics'), side: picture(b.pics?.side, 'pics') } : null // no ready render: made from the 3D model in /admin
  };
}

const T = {
  en: { personal: 'Personal offer', offer: 'Offer', no: 'Offer no.', for: 'Prepared for', valid: 'Valid until', your: 'Your', cfg: 'Configuration', hull: 'Hull', deck: 'Deck', from: 'from', incl: 'Included', quoted: 'Individual quote', quotedNote: 'Individually priced items are not included in the total.', terms: 'Freight and insurance are quoted separately. Payment: 50% at order, 50% five days before shipping.',
    delivery: 'Delivery', tba: 'To be agreed', total: 'Total, excl. VAT', item: 'Item', price: 'Price, excl. VAT', reply: 'Reply to this offer', edit: 'Edit configuration', copy: 'Copy link', pdf: 'Save as PDF', v3: 'View in 3D', ar: 'View in AR',
    tech: 'Technical data', std: 'Standard equipment', note: 'Speed, range and time are subject to change. Measured with the boat and one driver on calm water.', approx: 'Colours are approximate.', contact: 'Your contact', page: 'Page', alt: 'side view',
    gone: { expired: ['This offer has expired.', 'Prices and availability may have changed. Your SPARK manager will send you an updated offer.'], revoked: ['This offer is no longer available.', 'Your SPARK manager will send you an updated offer.'], none: ['Offer not found.', 'Check that the link is complete, or contact SPARK.'], wait: ['We have your enquiry.', 'Your offer is being prepared. It will open at this same link, so please save it.'], down: ['The offer is temporarily unavailable.', 'Please try again in a few minutes, or contact SPARK.'] }, ask: 'Contact SPARK',
    rev: n => `Revision ${n}`, upd: 'updated', est: 'Your configuration', estTotal: 'Indicative total, excl. VAT', estNote: 'This is not an offer yet. SPARK will check the configuration and confirm the price.', vat: 'VAT', gross: 'Total, incl. VAT', boat: 'base boat', other: 'The picture shows another colour. Your boat will be in the colour named here.',
    order: 'I want to order', free: 'An order request is not binding. SPARK will contact you and send a contract.', say: 'Add comment', decline: 'No, thank you', hold: 'Press and hold', sure: 'Decline this offer?', final: 'You cannot change this answer here later. If you want something different, change the configuration or add a comment instead.', yes: 'Yes, decline', comment: 'Comment (optional)', what: 'Your question or comment', send: 'Send', cancel: 'Cancel', saidPending: 'We have received your changed configuration. SPARK will confirm the price. Until then the offer here stays as it was.', saidChanges: 'We have received your request for changes. SPARK will contact you.', saidNo: 'You declined this offer. If you change your mind, contact SPARK.',
    binds: 'This is not a binding order yet. Only the contract is binding.', steps: ['Configuration confirmed', 'Documents', 'Advance payment', 'Production', 'Handover'],
    head: ['', 'Thank you! Your configuration is confirmed.', 'The documents have been sent to you.', 'The advance payment has been received. Thank you!', 'Your boat is built.', 'Your boat has been handed over.'], building: 'Your boat is in production.',
    wait: ['', 'SPARK will contact you, prepare the documents and send them to you.', 'The amount will be stated in the documents.', 'We start building your boat after the advance payment.', 'We will contact you to arrange the handover.'], docs: 'SPARK is preparing the documents and will send them to you.', before: 'Please read the documents before you pay. The payment details are in the invoice.', inVat: ' (incl. VAT)',
    soon: 'The next step is building your boat.', making: ['Hull and parts', 'Assembly', 'Preparing for handover'],
    today: 'Today', yday: 'Yesterday', more: 'Do you really want to submit one more change?', last: 'Last change:', yesMore: 'Yes, change',
    legal: 'Contract and terms', invoice: 'Advance invoice', final: 'Final invoice', openPdf: 'Open PDF', openInvoice: 'Open advance invoice', approve: ['I approve the documents', 'Please read the documents before you approve them. This is not a signature: the contract is signed separately.', 'You can approve the documents here after you have opened them.', 'Documents approved'], docs2: ['Open documents', 'Enter the e-mail address where you received the documents. We will send a code to it.', 'Code from the e-mail', 'Send code', 'New code', 'E-mail', 'No code? Check your spam folder. To correct the address or get a new code, press “New code”. If it still does not come,', 'contact SPARK'], advance: 'Advance payment', payBy: 'Pay by', paidSum: 'Paid', left: 'Remaining', gross2: 'Total, incl. VAT', papers: 'Documents', money: 'Payments', then: 'Next', of: (a, b) => `${a} of ${b}`, hist: 'History', older: n => `Older changes (${n})`, net: 'excl. VAT', did: { revised: 'SPARK updated the offer', revisedEst: 'SPARK updated the configuration', configuration_updated: 'You changed the configuration', configuration_wish: 'You asked to change the configuration', changes_requested: 'You asked for changes', comment: 'You added a comment' } },
  lv: { personal: 'Personīgs piedāvājums', offer: 'Piedāvājums', no: 'Piedāvājums nr.', for: 'Sagatavots:', valid: 'Derīgs līdz', your: 'Jūsu', cfg: 'Komplektācija', hull: 'Korpuss', deck: 'Klājs', from: 'no', incl: 'Iekļauts', quoted: 'Individuāls piedāvājums', quotedNote: 'Individuāli izcenojamās pozīcijas kopsummā nav iekļautas.', terms: 'Frahtu un apdrošināšanu aprēķina atsevišķi. Apmaksa: 50 % pasūtot, 50 % piecas dienas pirms nosūtīšanas.',
    delivery: 'Piegāde', tba: 'Pēc vienošanās', total: 'Kopā, bez PVN', item: 'Pozīcija', price: 'Cena, bez PVN', reply: 'Atbildēt uz piedāvājumu', edit: 'Mainīt konfigurāciju', copy: 'Kopēt saiti', pdf: 'Saglabāt PDF', v3: 'Skatīt 3D', ar: 'Skatīt AR',
    tech: 'Tehniskie dati', std: 'Standarta aprīkojums', note: 'Ātrums, distance un laiks var mainīties. Mērīts ar laivu un vienu vadītāju mierīgā ūdenī.', approx: 'Krāsas ir aptuvenas.', contact: 'Jūsu kontakts', page: 'Lapa', alt: 'sānskats',
    gone: { expired: ['Šis piedāvājums vairs nav spēkā.', 'Cenas un pieejamība var būt mainījušās. Jūsu SPARK pārstāvis nosūtīs jaunu piedāvājumu.'], revoked: ['Šis piedāvājums vairs nav pieejams.', 'Jūsu SPARK pārstāvis nosūtīs jaunu piedāvājumu.'], none: ['Piedāvājums nav atrasts.', 'Pārbaudiet, vai saite ir pilna, vai sazinieties ar SPARK.'], wait: ['Jūsu pieprasījums ir saņemts.', 'Piedāvājums tiek gatavots. Tas atvērsies šajā pašā saitē, tāpēc saglabājiet to.'], down: ['Piedāvājums īslaicīgi nav pieejams.', 'Mēģiniet vēlreiz pēc dažām minūtēm vai sazinieties ar SPARK.'] }, ask: 'Sazināties ar SPARK',
    rev: n => `${n}. versija`, upd: 'atjaunota', est: 'Jūsu konfigurācija', estTotal: 'Orientējoši kopā, bez PVN', estNote: 'Tas vēl nav piedāvājums. SPARK pārbaudīs konfigurāciju un apstiprinās cenu.', vat: 'PVN', gross: 'Kopā ar PVN', boat: 'bāzes laiva', other: 'Attēlā ir cita krāsa. Jūsu laiva būs šeit nosauktajā krāsā.',
    order: 'Vēlos pasūtīt', free: 'Pasūtījuma vēlme nav saistoša. SPARK ar jums sazināsies un nosūtīs līgumu.', say: 'Pievienot komentāru', decline: 'Nē, paldies', hold: 'Turiet nospiestu', sure: 'Vai noraidīt piedāvājumu?', final: 'Šo atbildi vēlāk šeit nevarēs mainīt. Ja vēlaties ko citu, labāk mainiet konfigurāciju vai pievienojiet komentāru.', yes: 'Jā, noraidīt', comment: 'Komentārs (nav obligāts)', what: 'Jūsu jautājums vai komentārs', send: 'Nosūtīt', cancel: 'Atcelt', saidPending: 'Jūsu konfigurācijas izmaiņas ir saņemtas. SPARK apstiprinās cenu. Līdz tam piedāvājums šeit paliek nemainīts.', saidChanges: 'Jūsu lūgums par izmaiņām ir saņemts. SPARK ar jums sazināsies.', saidNo: 'Jūs šo piedāvājumu noraidījāt. Ja pārdomājat, sazinieties ar SPARK.',
    binds: 'Tas vēl nav saistošs pasūtījums. Saistošs ir tikai līgums.', steps: ['Konfigurācija apstiprināta', 'Dokumenti', 'Avanss', 'Ražošana', 'Nodošana'],
    head: ['', 'Paldies! Jūsu konfigurācija ir apstiprināta.', 'Dokumenti jums ir nosūtīti.', 'Avanss ir saņemts. Paldies!', 'Jūsu laiva ir uzbūvēta.', 'Jūsu laiva ir nodota.'], building: 'Jūsu laiva ir ražošanā.',
    wait: ['', 'SPARK sazināsies ar jums, sagatavos dokumentus un nosūtīs tos jums.', 'Summa būs norādīta dokumentos.', 'Laivu sākam būvēt pēc avansa samaksas.', 'Sazināsimies, lai vienotos par saņemšanu.'], docs: 'SPARK gatavo dokumentus un nosūtīs tos jums.', before: 'Lūdzam izlasīt dokumentus pirms maksājuma. Maksājuma rekvizīti ir rēķinā.', inVat: ' (ar PVN)',
    soon: 'Nākamais solis ir laivas būve.', making: ['Korpuss un detaļas', 'Montāža', 'Sagatavošana nodošanai'],
    today: 'Šodien', yday: 'Vakar', more: 'Vai tiešām vēlaties iesniegt vēl vienu labojumu?', last: 'Pēdējais labojums:', yesMore: 'Jā, mainīt',
    legal: 'Līgums un noteikumi', invoice: 'Avansa rēķins', final: 'Gala rēķins', openPdf: 'Atvērt PDF', openInvoice: 'Atvērt avansa rēķinu', approve: ['Apstiprinu dokumentus', 'Pirms apstiprināšanas izlasiet dokumentus. Tas nav paraksts: līgumu paraksta atsevišķi.', 'Dokumentus varēsiet apstiprināt šeit, kad būsiet tos atvēruši.', 'Dokumenti apstiprināti'], docs2: ['Atvērt dokumentus', 'Ievadiet e-pasta adresi, uz kuru saņēmāt dokumentus. Nosūtīsim uz to kodu.', 'Kods no e-pasta', 'Nosūtīt kodu', 'Jauns kods', 'E-pasts', 'Kods nav pienācis? Pārbaudiet mēstules. Lai labotu adresi vai saņemtu jaunu kodu, spiediet „Jauns kods”. Ja kods tomēr nepienāk,', 'sazinieties ar SPARK'], advance: 'Avanss', payBy: 'Apmaksāt līdz', paidSum: 'Samaksāts', left: 'Atlikums', gross2: 'Kopā ar PVN', papers: 'Dokumenti', money: 'Maksājumi', then: 'Tālāk', of: (a, b) => `${a}. no ${b}`, hist: 'Vēsture', older: n => `Vecākas izmaiņas (${n})`, net: 'bez PVN', did: { revised: 'SPARK atjaunoja piedāvājumu', revisedEst: 'SPARK atjaunoja konfigurāciju', configuration_updated: 'Jūs mainījāt konfigurāciju', configuration_wish: 'Jūs lūdzāt mainīt konfigurāciju', changes_requested: 'Jūs lūdzāt izmaiņas', comment: 'Jūs pievienojāt komentāru' } }
};
const COMPANY = ['SPARK Technologies LTD', 'Traleru street 30, Rīga, LV-1030, Latvia'];
export function money(n, lang) { // cents only when there are any
  const [int, cents] = (Number.isInteger(n) ? String(n) : n.toFixed(2)).split('.'), group = c => int.replace(/\B(?=(\d{3})+$)/g, c);
  return lang === 'lv' ? group('\u00a0') + (cents ? ',' + cents : '') + '\u00a0€' : '€' + group(',') + (cents ? '.' + cents : '');
}
const dmy = s => s.split('-').reverse().join('.');
const V = '21'; // raise when offer-page.css or offer-page.js changes

const shell = (lang, title, body) => `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex, nofollow, noarchive"><meta name="referrer" content="no-referrer"><title>${esc(title)}</title><link rel="stylesheet" href="/fonts.css"><link rel="stylesheet" href="/offer-page.css?v=${V}"><link rel="icon" href="/favicon.ico" sizes="any"><link rel="icon" href="/icons/favicon-48.png" type="image/png" sizes="48x48"></head><body>${body}</body></html>`;
const home = lang => lang === 'lv' ? '/lv/' : '/';
const top = (tag, lang) => `<div class="top"><a href="${home(lang)}"><img src="/media/spark-logo.png" alt="SPARK" width="444" height="105"></a><span class="eyebrow">${tag}</span></div>`;

const SPARK = { name: 'SPARK', phone: '+371 29 990 568', email: 'sales@sparkboats.eu' };
// Expired, withdrawn, unknown or not reachable: no client name, no configuration and no price in the page source.
export function gonePage(why, o) {
  const lang = o?.lang || 'en', t = T[lang], [h, p] = t.gone[why], c = o?.contact || SPARK;
  return shell(lang, 'SPARK', `<div class="web"><section class="cover gone">${top(t.offer, lang)}<div><h1>${h}</h1><p>${p}</p><div class="act"><a class="btn w" href="mailto:${esc(c.email)}${o?.no ? '?subject=' + encodeURIComponent(t.no + ' ' + o.no) : ''}">${t.ask}</a></div></div><div class="meta"><div><b>${esc(c.name)}</b><p>${esc(c.phone)} · ${esc(c.email)}</p></div></div></section></div>`);
}

// o = a record from makeOffer(), or the CRM answer from crm.js (o.crm: the CRM's own lines and totals, any part of the boat may be missing).
export function offerPage(o, now, unlocked) { // unlocked = this device has given the code for the papers
  const t = T[o.lang], e = esc, m = n => money(n, o.lang), model = o.model, file = String(model).toLowerCase(), vd = o.deck?.id;
  const kind = o.estimate ? t.est : t.offer, your = model ? `${t.your} ${model}` : o.estimate ? t.est : `${t.your} ${t.offer.toLowerCase()}`;
  const known = o.pics || o.hull?.id && vd, show = model && o.hull; // known = there is a picture of exactly this boat
  const shoot = show && !known && o.hull.hex && o.deck?.hex; // offer-page.js replaces these pictures with ones taken from the 3D model
  const pic = v => `/media/boats/${file}-${o.hull.id || 'jurmala-white'}-${vd || 'light-grey'}-${v}.webp?v=9`;
  const main = show && e(o.pics ? o.pics.main : pic('config')), side = show && known && e(o.pics ? o.pics.side : pic('cover'));
  const layers = o.pics ? '' : [['net', o.bags], ['wheels', o.wheels]].filter(x => x[1]).map(([n]) => `<img src="/media/boats/${file}-${n}-config.webp?v=9" alt="">`).join('');
  const boat = show ? `<div class="pic"><img src="${main}"${shoot ? ' data-shot="main"' : ''} alt="SPARK ${model}">${layers}</div>` : '', other = show && !known ? `<p class="note other">${t.other}</p>` : '';
  const cover = alt => side ? `<img class="boat" src="${side}" alt="${alt}">` : shoot ? `<img class="boat" data-shot="side" alt="${alt}" hidden>` : '';
  const base = x => `${x} ${t.boat}`, name = n => typeof n === 'string' ? n : n.base ? base(n.base) : n.hull ? `${t.hull}: ${n.hull}` : `${t.deck}: ${n.deck}`;
  const rows = o.crm ? o.rows.map(l => [name(l.name) + (l.qty === 1 ? '' : ` × ${String(l.qty).replace('.', o.lang === 'lv' ? ',' : '.')}`), l.total ? m(l.total) : l.quoted ? t.quoted : t.incl])
    : [[base(model), m(o.base)], ...o.items.map(i => [i.name, i.price ? (i.from ? t.from + ' ' : '') + m(i.price) : i.price === null ? t.quoted : t.incl]), [t.delivery, o.delivery || t.tba]];
  const total = o.estimate ? t.estTotal : t.total, vat = o.crm && o.vatRate ? [[`${t.vat} ${String(o.vatRate).replace('.', o.lang === 'lv' ? ',' : '.')} %`, m(o.vat)], [t.gross, m(o.gross)]] : [];
  const div = r => `<div class="r"><span>${e(r[0])}</span><span>${e(r[1])}</span></div>`, tr = r => `<tr><td>${e(r[0])}</td><td>${e(r[1])}</td></tr>`;
  const quoted = o.crm ? o.rows.some(l => l.quoted && !l.total) : o.items.some(i => i.price === null), terms = o.terms || o.estimate && model === 'ST330';
  const note = (o.estimate ? `<p class="note">${t.estNote}</p>` : '') + (quoted ? `<p class="note">${t.quotedNote}</p>` : '') + (terms ? `<p class="note">${t.terms}</p>` : '') + (o.note ? `<p class="said">${e(o.note)}</p>` : '');
  const chip = (x, label) => x ? `<div>${x.hex ? `<i style="background:${e(x.hex)}"></i>` : ''}<span><small>${label}</small>${e(x.name)}</span></div>` : '';
  const sw = show ? `<div class="sw">${chip(o.hull, t.hull)}${chip(o.deck, t.deck)}</div>` : '';
  const specs = o.specs && `<div class="specs">${o.specs.map(g => `<div><h3>${e(g.name)}</h3>${g.rows.map(div).join('')}</div>`).join('')}</div><p class="note">${t.note}</p><h3>${t.std}</h3><ul class="std">${o.standard.map(s => `<li>${e(s)}</li>`).join('')}</ul>`;
  const lock = `<h1 class="lock"><img src="/media/spark-wordmark.svg" alt="SPARK">${model ? `<span>${model}</span>` : ''}</h1>`;
  const subj = encodeURIComponent(`${t.no} ${o.no}`), c = o.contact || SPARK, valid = o.validUntil && !o.estimate ? `${t.valid} ${dmy(o.validUntil)}` : '';
  const version = o.crm ? `${t.rev(o.revision)}, ${t.upd} ${dmy(o.updated)}` : '', dates = [o.crm ? version : dmy(o.created), valid].filter(Boolean).join(' · ');
  const who = o.client ? `<b>${t.for} ${e(o.client)}</b>` : '', pages = specs ? 3 : 2;
  const head = s => `<div class="head"><img src="/media/spark-logo-dark-v2.png" alt="SPARK"><span class="eyebrow">${kind} ${e(o.no)} · ${s}</span></div>`;
  const foot = n => `<div class="foot"><div><small>${COMPANY[0]}</small>${COMPANY[1]} · sparkboats.eu</div><div><small>${t.contact}</small>${e(c.name)} · ${e(c.phone)} · ${e(c.email)}</div><div class="pg"><small>${t.page}</small>${n} / ${pages}</div></div>`;
  const mail = `mailto:${e(c.email)}?subject=${subj}`, answered = o.rejected ? t.saidNo : o.accepted ? t.steps[0] : '', open = o.crm && !answered; // an estimate can only be changed: the CRM refuses an order or a no
  const answer = (event, label, main) => `<button class="btn${main ? ' p' : ''}" type="button" data-answer="${event}" aria-expanded="false" aria-controls="ask">${label}</button>`;
  const edit = `<a class="btn${o.estimate ? ' p' : ''}" href="${e(o.edit)}" data-edit data-no="${e(o.no)}" data-est="${o.estimate ? 1 : ''}">${t.edit}</a>`; // same tab: offer-page.js tells the configurator which offer this is
  // A client whose last change still waits for SPARK is asked before making one more: the button opens a window, the link to the configurator is in it.
  const when = h => { const [d, time] = h.at.split(' '), noon = Date.parse(today(now) + 'T12:00:00Z'); return `${d === today(noon) ? t.today : d === today(noon - 864e5) ? t.yday : dmy(d)} ${time}`; };
  const step = open && o.edit && (o.history || []).find(h => h.kind !== 'comment'), waits = step && step.kind !== 'revised' ? step : null;
  const change = waits ? `<button class="btn${o.estimate ? ' p' : ''}" type="button" id="again" aria-haspopup="dialog">${t.edit}</button>` : edit;
  // After the order wish: what is done, what the client waits for now and what comes later. Without the CRM's order stage it waits at the documents.
  const ord = o.order || {}, at = { documents_sent: 2, advance_paid: 3, in_production: 3, ready: 3, delivered: 5 }[ord.stage] || 1, built = ord.stage === 'ready', making = built || ord.stage === 'in_production', title = built ? t.head[4] : making ? t.building : t.head[at];
  const part = built ? 2 : making ? ord.making : -1; // built = in the warehouse: the last production stage
  const reply = open ? (o.estimate ? '' : answer('accepted', t.order, true) + `<button class="btn hold" type="button" id="hold" data-hint="${t.hold}" aria-haspopup="dialog">${t.decline}</button>`) + (o.edit ? change : '') + answer('comment', t.say, o.estimate && !o.edit) : `<a class="btn p" href="${mail}">${answered ? t.ask : t.reply}</a>`;
  const ask = open ? `<form class="ask" id="ask" novalidate data-revision="${o.revision}" data-mail="${mail}" hidden><label for="say" id="askl"></label><textarea id="say" rows="4" maxlength="2000" data-optional="${t.comment}" data-required="${t.what}"></textarea><div class="act"><button class="btn p" type="submit">${t.send}</button><button class="btn" type="button" id="askx">${t.cancel}</button></div></form><p class="said" id="askn" role="status"></p>${o.estimate ? '' : `<dialog class="no" id="no" aria-labelledby="noh"><h2 id="noh">${t.sure}</h2><p>${t.final}</p><div class="ask"><label for="nosay">${t.comment}</label><textarea id="nosay" rows="3" maxlength="2000"></textarea></div><div class="act"><button class="btn" type="button" id="noy">${t.yes}</button><button class="btn p" type="button" id="nox">${t.cancel}</button></div><p class="said" id="non" role="status"></p></dialog>`}` : o.rejected ? `<p class="said">${answered}</p>` : '';
  const event = h => { const x = h.changed, sum = [h.net !== null && Number.isInteger(h.revision) ? t.rev(h.revision) : '', h.net !== null ? `${m(h.net)} ${t.net}` : ''].filter(Boolean).join(' · ');
    const what = x ? [x.hull && `${t.hull}: ${x.hull}`, x.deck && `${t.deck}: ${x.deck}`, ...x.add.map(n => '+ ' + n), ...x.drop.map(n => '− ' + n)].filter(Boolean) : [];
    return `<li><small>${when(h)}</small><b>${t.did[h.kind === 'revised' && o.estimate ? 'revisedEst' : h.kind]}</b>${[sum, ...what, h.comment && `“${h.comment}”`].filter(Boolean).map(s => `<p>${e(s)}</p>`).join('')}</li>`; };
  const past = (o.history || []).map(event), older = past.slice(3);
  const hist = past.length ? `<div class="hist"><h3>${t.hist}</h3><ul>${past.slice(0, 3).join('')}</ul>${older.length ? `<details><summary>${t.older(older.length)}</summary><ul>${older.join('')}</ul></details>` : ''}</div>` : '';
  // Once there is an order: no cover. The stages of the deal stand on top; while the boat is built they become the stages of production.
  const inside = part >= 0, path = inside ? t.making : t.steps, now2 = inside ? part : at, last = now2 >= path.length;
  const bar = `<div class="bar"><ol>${path.map((n, i) => `<li${i < now2 ? ' class="done"' : i === now2 ? ' aria-current="step"' : ''}>${n}</li>`).join('')}</ol><p>${last ? '' : `${inside ? t.steps[3] + ', ' : ''}${t.of(now2 + 1, path.length)}. <b>${path[now2]}</b>`}</p></div>`;
  const lock2 = unlocked ? '' : ' data-doc', [dh, dt, dl, ds, da, dm, dw, dc] = t.docs2;
  const file2 = (p, name) => `<a class="btn s" href="?${p}=1"${lock2} target="_blank" rel="noopener" aria-label="${t.openPdf}: ${name}">${t.openPdf}</a>`, two = (a, b) => `<div class="r"><span>${a}</span><span>${b}</span></div>`;
  // Approving needs the access the code gives, so a device without it is told what comes first.
  const [ab, an, al, ad] = t.approve, approve = ord.approvedAt ? two(ad, when({ at: ord.approvedAt })) : !ord.approve ? '' : unlocked ? `<p class="note">${an}</p><div class="act"><button class="btn p" type="button" id="okdocs" data-revision="${o.revision}">${ab}</button></div><p class="said" id="okn" role="status"></p>` : `<p class="note">${al}</p>`;
  const papers = ord.legal || ord.invoice || ord.final ? `<div><h3>${t.papers}</h3>${ord.legal ? two(t.legal, file2('legal', t.legal)) : ''}${ord.invoice ? two(`${t.invoice} ${e(ord.invoiceNo)}`, file2('invoice', t.invoice)) : ''}${ord.final ? two(`${t.final} ${e(ord.finalNo)}`, file2('final', t.final)) : ''}${approve}</div>` : '';
  const codeBox = papers && !unlocked ? `<dialog class="no" id="docs" aria-labelledby="docsh"><h2 id="docsh">${dh}</h2><p id="docst">${dt}</p><form class="ask" id="docsf" novalidate><div id="docse"><label for="docsm">${dm}</label><input id="docsm" type="email" autocomplete="email" maxlength="160"></div><div id="docsc" hidden><label for="docsi">${dl}</label><input id="docsi" inputmode="numeric" autocomplete="one-time-code" maxlength="12"></div><p class="note" id="docsw" hidden>${dw} <a href="${mail}">${dc}</a>.</p><div class="act"><button class="btn p" type="submit" id="docss">${ds}</button><button class="btn" type="button" id="docsa" hidden>${da}</button><button class="btn" type="button" id="docsx">${t.cancel}</button></div></form><p class="said" id="docsn" role="status"></p></dialog>` : '';
  // After the handover nothing is said to be left: the CRM does not record the final payment.
  const sums = ord.advance ? `<div><h3>${t.money}</h3>${two(t.gross2, m(o.gross))}${two(t.advance, m(ord.advance))}${ord.paid ? '' : ord.due ? two(t.payBy, dmy(ord.due)) : ''}${at === 5 && ord.remaining ? '' : two(t.paidSum, m(ord.paid ?? 0)) + two(t.left, m(ord.remaining ?? 0))}${ord.final && at < 5 ? (ord.finalSum === null ? '' : two(t.final, m(ord.finalSum))) + (ord.finalDue && ord.remaining !== 0 ? two(t.payBy, dmy(ord.finalDue)) : '') : ''}</div>` : '';
  const go = { 1: ord.stage ? t.docs : t.wait[1], 2: t.before, 3: built ? t.wait[4] : making ? '' : t.soon, 5: '' }[at];
  const after = at === 1 ? [t.steps[2], t.wait[2]] : at === 2 ? [t.steps[3], t.wait[3]] : making && !built ? [t.steps[4], t.wait[4]] : null;
  const three = show && o.hull.hex && o.deck?.hex, build = three ? e(JSON.stringify({ model, hull: o.hull.hex, deck: o.deck.hex, own: vd === 'own', wheels: o.wheels, bags: o.bags })) : '';
  const size = rows.length + vat.length > 13 || (o.note || '').length > 200 ? ' full long' : rows.length + vat.length > 10 ? ' full' : '';
  return shell(o.lang, `SPARK ${kind} ${o.no}`, `<div class="web${o.accepted ? ' ord' : ''}"${o.crm ? ` data-seen="${o.revision}"` : ''}>${o.accepted ? `<section class="slim"><div class="top"><a href="${home(o.lang)}"><img src="/media/spark-logo-dark-v2.png" alt="SPARK"></a><span>${t.no} ${e(o.no)}${o.client ? '<br>' + e(o.client) : ''}</span></div>${bar}</section>` : `<section class="cover">${top(o.estimate ? t.est : t.personal, o.lang)}<div><div class="eyebrow">${o.estimate ? t.est + ' ' : t.no + ' '}${e(o.no)}</div>${lock}</div>
${cover(`SPARK ${model}, ${t.alt}`)}<div class="meta"><div>${who}<p>${dates}</p></div></div></section>`}
<section class="two${show ? '' : ' one'}">${show ? `<div><div class="stage" id="stage">${boat}</div>${three ? `<div class="view"><button class="btn" type="button" id="v3" aria-pressed="false">${t.v3}</button><button class="btn" type="button" id="ar">${t.ar}</button></div><p class="note" id="vn" role="status">${t.approx}</p>` : ''}${other}${sw}</div>
` : ''}${o.accepted ? `<div><h2>${title}</h2>${go ? `<p>${go}</p>` : ''}${at < 3 ? `<p>${t.binds}</p>` : ''}${at === 2 && ord.advance ? `<div class="sum"><div><span>${t.advance}${ord.vat ? t.inVat : ''}</span><strong>${m(ord.advance)}</strong></div>${ord.due ? `<div><span>${t.payBy}</span><strong>${dmy(ord.due)}</strong></div>` : ''}</div>` : ''}${after ? `<p class="then"><b>${t.then}: ${after[0]}.</b> ${after[1]}</p>` : ''}<div class="act">${at === 2 && ord.invoice ? `<a class="btn p" href="?invoice=1"${lock2} target="_blank" rel="noopener">${t.openInvoice}</a><a class="btn" href="${mail}">${t.ask}</a>` : `<a class="btn p" href="${mail}">${t.ask}</a>`}<button class="btn" type="button" id="copy">${t.copy}</button><button class="btn" type="button" id="pdf">${t.pdf}</button></div><p class="note" id="pn" role="status"></p></div></section>
${papers || sums ? `<section class="pair">${papers}${sums}</section>` : ''}${codeBox}<section class="pair"><div><h3>${t.cfg} · ${version}</h3>${rows.map(div).join('')}${div([total, m(o.total)])}${vat.map(div).join('')}${note}</div>${hist}</section>` : `<div><div class="eyebrow">${t.cfg}${version ? ' · ' + version : ''}</div><h2>${your}.</h2>${rows.map(div).join('')}<div class="tot"><span>${total}</span><strong>${m(o.total)}</strong></div>${vat.map(div).join('')}${note}${!answered && (o.pending || o.changes) ? `<p class="said">${o.pending ? t.saidPending : t.saidChanges}</p>` : ''}${open && !o.estimate ? `<p class="said">${t.free}</p>` : ''}
<div class="act">${reply}${o.edit && !o.crm ? `<a class="btn" href="${e(o.edit)}" target="_blank" rel="noopener">${t.edit}</a>` : ''}<button class="btn" type="button" id="copy">${t.copy}</button><button class="btn" type="button" id="pdf">${t.pdf}</button></div>${ask}${waits ? `<dialog class="no" id="more" aria-labelledby="moreh"><h2 id="moreh">${t.more}</h2><p>${t.last} ${when(waits)}</p><div class="act">${edit.replace('btn p', 'btn').replace('class="btn"', 'class="btn p"').replace(`>${t.edit}<`, `>${t.yesMore}<`)}<button class="btn" type="button" id="morex">${t.cancel}</button></div></dialog>` : ''}${hist}<p class="note" id="pn" role="status"></p></div></section>`}
${specs ? `<section class="tech"><div class="eyebrow">${model}</div><h2>${t.tech}.</h2>${specs}</section>
` : ''}<section class="end"><div><small>${t.contact}</small>${e(c.name)}<br><a href="tel:${e(c.phone.replace(/[^+\d]/g, ''))}">${e(c.phone)}</a> · <a href="mailto:${e(c.email)}">${e(c.email)}</a></div><div><small>${COMPANY[0]}</small>${COMPANY[1]}</div></section></div>
<div class="doc" aria-hidden="true"><div class="page dark"><img class="ink" src="/media/ink-231f20.png" alt=""><div class="head"><img src="/media/spark-logo.png" alt=""></div><div class="mid"><div class="eyebrow">${kind}</div>${lock}${cover('')}</div><div class="meta">${who}<p>${o.crm ? version : dmy(o.created)} · ${t.no} ${e(o.no)}</p><p>sparkboats.eu</p></div></div>
<div class="page${size}">${head(t.cfg)}<h2>${your}.</h2><p class="lead">${valid}</p>${boat}${other}${sw}<table><tr><th>${t.item}</th><th>${t.price}</th></tr>${rows.map(tr).join('')}<tr class="total"><td>${total}</td><td>${m(o.total)}</td></tr>${vat.map(tr).join('')}</table>${note}${foot(2)}</div>
${specs ? `<div class="page">${head(t.tech)}<h2>${t.tech}.</h2>${specs}${foot(3)}</div>` : ''}</div>
<script src="/offer-page.js?v=${V}" data-build="${build}"></script>`);
}
