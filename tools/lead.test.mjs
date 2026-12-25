// Tests for website enquiries to the CRM (frontend/api/lead.js). Run: node tools/lead.test.mjs   (the CRM is replaced by a fake)
import assert from 'node:assert/strict';
const handler = (await import(new URL('../frontend/api/lead.js', import.meta.url))).default;
let sent, status = 201, reply = '{"ok":true}';
const fetch = async (url, init) => { if (status === 'down') throw new TypeError('x'); sent = { url, auth: init.headers.authorization, idem: init.headers['idempotency-key'], body: JSON.parse(init.body) }; return new Response(reply, { status }); };
const call = async (method, body, origin = 'https://h.eu') => { sent = null; const r = { setHeader() {}, status(c) { r.code = c; return r; }, json(b) { r.body = b; return r; } }; await handler({ method, body, headers: { host: 'h.eu', origin } }, r, { fetch }); return r; };
const base = { name: ' Anna ', email: 'a@b.eu', message: 'Hi', model: 'ST330', gelcoat: 'jurmala-white', decking: 'black', options: ['X (meshBagsSet)'], option_codes: ['meshBagsSet'], gelcoat_hex: '#aabbcc', configuration_url: 'https://h.eu/explore#offer?config=a', locale: 'lv', extra: 'dropped' };
console.error = console.log = () => {};

process.env.CRM_KEY = 'k';
for (const v of [undefined, '', 'nonsense', 'http://crm.eu']) {
  if (v === undefined) delete process.env.CRM_URL; else process.env.CRM_URL = v;
  assert.deepEqual((await call('GET')).body, { on: false });
  assert.equal((await call('POST', base)).code, 503); assert.equal(sent, null);
}
process.env.CRM_URL = 'https://crm.eu/';
delete process.env.CRM_KEY;
assert.deepEqual((await call('GET')).body, { on: false }); assert.equal((await call('POST', base)).code, 503); // no key = off
process.env.CRM_KEY = 'k';
assert.deepEqual((await call('GET')).body, { on: true });
assert.equal((await call('POST', base)).code, 201);
const { idem, ...first } = sent;
assert.match(idem, /^[0-9a-f]{64}$/);
assert.deepEqual(first, { url: 'https://crm.eu/api/public/v1/leads', auth: 'Bearer k', body: { name: 'Anna', email: 'a@b.eu', message: 'Hi', model: 'ST330', gelcoat: 'jurmala-white', decking: 'black', options: ['X (meshBagsSet)'], option_codes: ['meshBagsSet'], gelcoat_hex: '#aabbcc', configuration_url: 'https://h.eu/explore#offer?config=a', locale: 'lv' } });
await call('POST', base); assert.equal(sent.idem, idem); // the same enquiry again
await call('POST', { ...base, message: 'Other' }); assert.notEqual(sent.idem, idem);
const T = 'Ab3xY'.repeat(8);
for (const [r, body] of [[{ ok: true, offer_token: T }, { ok: true, offer_token: T }], [{ ok: true, offer_token: '../x' }, { ok: true }], [{ ok: true, offer_token: 5 }, { ok: true }], [{ ok: true, offer_token: T, emailed: true }, { ok: true, offer_token: T, emailed: true }], [{ ok: true, emailed: 'x' }, { ok: true }], ['<html>', { ok: true }]]) {
  reply = typeof r === 'string' ? r : JSON.stringify(r); const a = await call('POST', base);
  assert.equal(a.code, 201); assert.deepEqual(a.body, body);
}
const deck = { deck_design: 'custom', deck_colors: ['#aabbcc', '#112233'], deck_logo: 'own' };
await call('POST', { ...base, ...deck }); for (const k in deck) assert.deepEqual(sent.body[k], deck[k]);
await call('POST', { ...base, deck_design: 'standard', deck_colors: ['#b8bcbc'], deck_logo: 'own' }); assert.equal(sent.body.deck_logo, undefined);
for (const n of [true, false]) { await call('POST', { ...base, newsletter: n, newsletter_at: '2020-01-01T00:00:00+00:00' }); assert.equal(sent.body.newsletter, n);
  if (n) { assert.match(sent.body.newsletter_at, /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\+00:00$/); assert.ok(Math.abs(Date.now() - Date.parse(sent.body.newsletter_at)) < 5000); } else assert.ok(!('newsletter_at' in sent.body)); } // our clock, not the visitor's
{ await call('POST', { ...base, newsletter: true }); const k = sent.idem, t = sent.body.newsletter_at, now = Date.now; const D = Date; globalThis.Date = class extends D { constructor(...a) { a.length ? super(...a) : super(now() + 60000); } }; await call('POST', { ...base, newsletter: true }); globalThis.Date = D;
  assert.notEqual(sent.body.newsletter_at, t); assert.equal(sent.idem, k); } // sent again a minute later = the same enquiry
assert.equal((await call('POST', { ...base, newsletter: 'on' })).code, 400);
await call('POST', base); assert.ok(!('newsletter' in sent.body) && !('consent' in sent.body));
await call('POST', { ...base, website: 'spam' }); assert.equal(sent.body.website, 'spam'); // the CRM drops it
for (const bad of [{ email: 'x' }, { name: ' ' }, { name: 5 }, { message: 'x'.repeat(5001) }, { phone: '1'.repeat(51) }, { options: 'x' }, { options: Array(31).fill('x') }, { options: [{}] }, { option_codes: 'x' }, { gelcoat_hex: 'red' }, { deck_design: 'x' }, { deck_design: 'custom', deck_colors: ['#aabbcc'], deck_logo: 'own' }, { deck_design: 'custom', deck_colors: ['#aabbcc', 'red'], deck_logo: 'own' }, { deck_design: 'custom', deck_colors: ['#aabbcc', '#112233'] }, { gelcoat_hex: ['#aabbcc', 1] }, { configuration_url: 'https://evil.eu/' }, { configuration_url: 'javascript://h.eu/x' }, { configuration_url: 'x' }]) {
  assert.equal((await call('POST', { ...base, ...bad })).code, 400, JSON.stringify(bad).slice(0, 60)); assert.equal(sent, null);
}
assert.equal((await call('POST', base, 'https://evil.eu')).code, 403);
assert.equal((await call('PUT', base)).code, 405);
for (status of [200, 302, 404, 422, 429, 500, 'down']) assert.equal((await call('POST', base)).code, 502, String(status));
console.info('ok');
