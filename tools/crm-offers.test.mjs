// Tests for client offers that live in the CRM (/offers/<40 letters and digits>, api/offer.js + api/_lib/crm.js).
// Run: node tools/crm-offers.test.mjs   (the CRM is replaced by a fake fetch; the answer has the shape of OfferApiController::payload in SPARK-CRM-)
import test from 'node:test';
import assert from 'node:assert/strict';
const page = (await import(new URL('../frontend/api/offer.js', import.meta.url))).default;
const TOKEN = 'aB3dE5fG7hJ9kL1mN3pQ5rS7tU9vW1xY3zA5bC7d', KEY = 'spk_test', now = Date.parse('2026-12-22T10:00:00Z');
const line = (key, name, price, qty = 1, code) => ({ key, name, qty, unit_price: price, total: qty * price, ...(code && { code }) });
const offer = (x = {}) => ({ number: 'P-2026-001', revision: 2, status: 'updated', brand: 'spark', currency: 'EUR', valid_until: '2027-01-21', published_at: '2026-12-20T09:00:00+00:00', updated_at: '2026-12-22T08:30:00+00:00',
  customer: { name: 'Anna <b>' }, model: { code: 'ST330', name: 'SPARK ST330' },
  configuration: { gelcoat: 'daugava-blue', gelcoat_note: null, decking: 'dark-grey', decking_note: null, options: ['softNonskidStandard', 'railblazaBeachWheel'] },
  lines: [line('model', 'SPARK ST330', 31111), line('gelcoat', 'Korpusa krāsa: Daugavas zilā', 0), line('offer:1', 'Riteņu komplekts CRM', 222.5, 2)],
  net: 31556, vat_rate: 21, vat: 6626.76, gross: 38182.76, note: 'Pirmā rinda\n<i>otrā</i>', pdf_url: 'https://evil.example/x', ...x });
const json = (b, status = 200) => () => new Response(JSON.stringify(b), { status, headers: { 'content-type': 'application/json' } });
const env = (url = 'https://crm.example', key = KEY) => { for (const [k, v] of [['CRM_URL', url], ['CRM_KEY', key]]) v ? process.env[k] = v : delete process.env[k]; };
async function open(answer, { id = TOKEN, pdf, paper, method = 'GET', headers = {}, body } = {}) {
  const calls = [], r = { h: {}, code: 0, setHeader(k, v) { this.h[k.toLowerCase()] = v; }, status(c) { this.code = c; return this; }, send(b) { this.body = b; return this; }, json(b) { this.body = b; return this; } };
  const log = console.error; console.error = () => {};
  try { await page({ method, body, url: `/api/offer?id=${id}${pdf ? '&pdf=1' : ''}${paper ? `&${paper}=1` : ''}`, headers }, r, { now, fetch: async (u, i) => { calls.push([String(u), i]); return answer(); } }); } finally { console.error = log; }
  return { ...r, calls };
}
env();

test('asks the CRM with the exact token and the server key, and never shows the key', async () => {
  const r = await open(json(offer()));
  assert.equal(r.code, 200);
  assert.equal(r.calls[0][0], `https://crm.example/api/integration/v1/offers/${TOKEN}`);
  assert.equal(r.calls[0][1].headers.authorization, 'Bearer ' + KEY);
  assert.equal(r.calls[0][1].redirect, 'error');
  assert.ok(!r.body.includes(KEY) && !r.body.includes('crm.example') && !r.body.includes('evil.example'));
  assert.equal(r.h['cache-control'], 'no-store');
});
test('prices, totals and quantities are the CRM\'s, not the site\'s', async () => {
  const { body } = await open(json(offer()));
  for (const s of ['31\u00a0111\u00a0€', '445\u00a0€', '31\u00a0556\u00a0€', '6\u00a0626,76\u00a0€', '38\u00a0182,76\u00a0€', '× 2']) assert.ok(body.includes(s), s);
  assert.ok(!body.includes('33\u00a0800') && !body.includes('790\u00a0€'));
});
test('CRM text is escaped', async () => {
  const { body } = await open(json(offer()));
  assert.ok(body.includes('Anna &lt;b&gt;') && body.includes('&lt;i&gt;otrā') && !body.includes('<i>otrā'));
});
test('shows revision and update date in Riga time', async () => {
  const { body } = await open(json(offer({ updated_at: '2026-12-22T22:30:00+00:00' })));
  assert.ok(body.includes('2. versija') && body.includes('23.12.2026'));
});
test('pictures follow the build', async () => {
  const { body } = await open(json(offer()));
  assert.ok(body.includes('st330-daugava-blue-dark-grey-cover.webp') && body.includes('st330-wheels-config') && !body.includes('st330-net-config'));
});
test('the logo leads to the home page in the page language, in every state', async () => {
  const lv = '<a href="/lv/"><img src="/media/spark-logo', en = '<a href="/"><img src="/media/spark-logo';
  for (const x of [{}, { status: 'accepted' }, { status: 'rejected' }, { status: 'requested' }]) { assert.ok((await open(json(offer(x)))).body.includes(lv)); assert.ok((await open(json(offer({ ...x, locale: 'en' })))).body.includes(en)); }
  for (const status of [404, 500]) { assert.ok((await open(json({}, status))).body.includes(en)); assert.ok((await open(json({}, status), { headers: { 'accept-language': 'lv' } })).body.includes(lv)); }
});
test('language follows the CRM; without it the page is Latvian like the CRM line texts', async () => {
  assert.ok((await open(json(offer()))).body.includes('<html lang="lv">'));
  const en = (await open(json(offer({ locale: 'en' })))).body;
  assert.ok(en.includes('<html lang="en">') && en.includes('€31,556') && en.includes('€6,626.76') && en.includes('Revision 2'));
});
test('a line with a site code is named by the site, any other keeps the CRM text', async () => {
  const lines = [line('model', 'Mans teksts', 1, 1, 'base'), line('gelcoat', 'Krāsa: x', 0, 1, 'hull'), line('decking', 'Klājs: x', 0, 1, 'deck'), line('offer:1', 'Riteņi', 2, 1, 'railblazaBeachWheel'), line('offer:2', 'Pašu rakstīts', 3)];
  const { body } = await open(json(offer({ locale: 'en', lines })));
  for (const s of ['ST330 base boat', 'Hull: Daugava Blue', 'Deck: Dark grey', 'Railblaza beach wheel set', 'Pašu rakstīts']) assert.ok(body.includes(s), s);
  assert.ok(!body.includes('Riteņi<'));
});
test('a configuration that nobody confirmed is "Your configuration" with an indicative price', async () => {
  const { body } = await open(json(offer({ status: 'requested', locale: 'en' })));
  assert.ok(body.includes('Your configuration') && body.includes('Indicative total, excl. VAT') && !body.includes('Personal offer'));
  const sure = (await open(json(offer({ locale: 'en' })))).body;
  assert.ok(!sure.includes('Indicative') && sure.includes('Personal offer'));
});
test('opening writes nothing to the CRM, and the page never says accept: ordering is a non-binding wish', async () => {
  const r = await open(json(offer({ locale: 'en' })));
  const seen = b => b.replace(/<[^>]*>/g, ' ');
  for (const status of ['online', 'accepted']) for (const locale of ['en', 'lv']) assert.ok(!/accept|pieņem|pieņēm/i.test(seen((await open(json(offer({ status, locale })))).body)), status + locale);
  assert.ok(seen(r.body).includes('I want to order') && seen(r.body).includes('not binding')); assert.equal(r.calls.length, 1); assert.equal(r.calls[0][1].method ?? 'GET', 'GET');
});
test('a colour without a ready picture says so instead of showing a wrong boat silently', async () => {
  const c = { ...offer().configuration, gelcoat: null };
  const { body } = await open(json(offer({ configuration: c, lines: [line('gelcoat', 'Korpusa krāsa: RAL 3020', 890)] })));
  assert.ok(body.includes('RAL 3020') && body.includes('Attēlā ir cita krāsa') && !body.includes('-cover.webp'));
});
test('ST270 has its own pictures and no ST330 data', async () => {
  const { body } = await open(json(offer({ model: { code: 'ST270', name: 'SPARK ST270' } })));
  assert.ok(body.includes('st270-daugava-blue-dark-grey-cover.webp') && !body.includes('ST330 bāzes') && !body.includes('3350 mm') && !body.includes('st330-wheels'));
});
test('an older quote with only lines, no date, model or client still opens', async () => {
  const { code, body } = await open(json(offer({ configuration: null, model: null, valid_until: null, customer: { name: null }, note: null })));
  assert.equal(code, 200); assert.ok(body.includes('31\u00a0556') && !/null|undefined|NaN/.test(body) && !body.includes('/media/boats/'));
});
test('after the last day (Riga) there is no price or client, unless it was accepted', async () => {
  const x = { valid_until: '2026-12-21' }, r = await open(json(offer(x)));
  assert.equal(r.code, 410); assert.ok(!/€|Anna|daugava/.test(r.body) && r.body.includes('lang="lv"'));
  assert.equal((await open(json(offer({ ...x, status: 'accepted' })))).code, 200);
  assert.equal((await open(json(offer({ valid_until: '2026-12-22' })))).code, 200);
});
test('an individually priced option without a price in the CRM is not shown as included', async () => {
  const lines = [line('model', 'SPARK ST330', 33800), line('offer:4', 'Klājs', 0, 1, 'softNonskidCustom'), line('offer:5', 'Kaste', 650, 1, 'shippingCrate')];
  const { body } = await open(json(offer({ lines })));
  assert.ok(body.includes('Individuāls piedāvājums') && body.includes('kopsummā nav iekļautas') && body.includes('Transporta kaste vienai laivai'));
});
test('404 from the CRM is "not found"', async () => {
  const r = await open(json({ message: '' }, 404)); assert.equal(r.code, 404); assert.ok(r.body.includes('Offer not found'));
  assert.ok((await open(json({}, 404), { headers: { 'accept-language': 'lv,en;q=0.8' } })).body.includes('Piedāvājums nav atrasts'));
  assert.ok((await open(json({}, 404), { id: TOKEN + '&lang=en', headers: { 'accept-language': 'lv' } })).body.includes('Offer not found')); // the page the client came from wins over the browser
});
test('everything else that goes wrong is "temporarily unavailable", never "not found"', async () => {
  const bad = { down: () => { throw new TypeError('x'); }, 401: json({}, 401), 403: json({}, 403), 429: json({}, 429), 500: json({}, 500), 'html 404 of a dead tunnel': () => new Response('<html>', { status: 404, headers: { 'content-type': 'text/html' } }),
    'not json': () => new Response('hi'), 'wrong shape': json({ ok: true }), 'no total': json(offer({ net: null })) };
  for (const [k, f] of Object.entries(bad)) { const r = await open(f); assert.equal(r.code, 503, k); assert.ok(r.body.includes('temporarily unavailable'), k); }
});
test('without CRM_URL or CRM_KEY, or without https, nothing is asked', async () => {
  for (const [u, k] of [[null, KEY], ['https://crm.example', null], ['http://crm.example', KEY]]) { env(u, k); const r = await open(json(offer())); assert.equal(r.code, 503); assert.equal(r.calls.length, 0); }
  env();
});
test('a custom hull with a colour code gets 3D and pictures made from the 3D model in that colour', async () => {
  const c = { ...offer().configuration, gelcoat: null, gelcoat_hex: '#AA3300' }, { body } = await open(json(offer({ configuration: c, lines: [line('gelcoat', 'Korpusa krāsa: RAL 3020', 890, 1, 'hull')] })));
  assert.ok(body.includes('data-shot="main"') && body.includes('data-shot="side"') && body.includes('&quot;hull&quot;:&quot;#aa3300&quot;') && body.includes('id="v3"') && body.includes('custom=aa3300') && body.includes('Korpusa krāsa: RAL 3020'));
  assert.ok(!(await open(json(offer()))).body.includes('data-shot'));
});
test('revised_at is the date shown, updated_at only when the CRM is older', async () => {
  const x = { revised_at: '2026-12-21T10:00:00+02:00' };
  assert.ok((await open(json(offer(x)))).body.includes('atjaunota 21.12.2026'));
  const r = await open(json(offer({ ...x, updated_at: undefined, published_at: null, status: 'requested' })));
  assert.equal(r.code, 200); assert.ok(r.body.includes('atjaunota 21.12.2026'));
});
test('indicative: true is an estimate whatever the status says', async () => {
  assert.ok((await open(json(offer({ indicative: true })))).body.includes('Orientējoši kopā'));
});
test('fixed test tokens reach the CRM; the old <number>-<32 hex> form does not', async () => {
  for (const id of ['sparktestofferpublished00000000000000001', 'sparktestofferrequested00000000000000002']) { const r = await open(json(offer()), { id }); assert.equal(r.code, 200, id); assert.ok(r.calls[0][0].endsWith('/' + id)); }
  const old = '1234567-' + 'ab12'.repeat(8); assert.equal(old.length, 40);
  for (const id of [old, old.toUpperCase()]) assert.equal((await open(json(offer()), { id })).calls.length, 0);
});
test('only a 40-character token reaches the CRM', async () => {
  for (const id of [TOKEN + 'x', TOKEN.slice(1), '..%2F' + TOKEN.slice(5), TOKEN.slice(1) + '.']) { const r = await open(json(offer()), { id }); assert.equal(r.code, 404, id); assert.equal(r.calls.length, 0); }
});
const say = (body, answer = json({ ok: true, status: 'rejected' })) => open(answer, { method: 'POST', body });
test('the client\'s answer goes to the CRM with revision and comment, the key stays on the server', async () => {
  const r = await say({ event: 'rejected', revision: 2, comment: '  Par dārgu  ', name: 'x', extra: 1 }), [url, init] = r.calls[0];
  assert.equal(r.code, 200); assert.deepEqual(r.body, { ok: true });
  assert.equal(url, `https://crm.example/api/integration/v1/offers/${TOKEN}/events`); assert.equal(init.method, 'POST'); assert.equal(init.headers.authorization, 'Bearer ' + KEY);
  assert.deepEqual(JSON.parse(init.body), { event: 'rejected', revision: 2, comment: 'Par dārgu' });
  assert.deepEqual(JSON.parse((await say({ event: 'accepted', revision: 2 })).calls[0][1].body), { event: 'accepted', revision: 2 });
  assert.deepEqual(JSON.parse((await say({ event: 'viewed', revision: 2 })).calls[0][1].body), { event: 'viewed', revision: 2 });
});
test('a comment is its own event: it decides nothing in the CRM', async () => {
  assert.deepEqual(JSON.parse((await say({ event: 'comment', revision: 2, comment: ' Kad? ' }, json({ ok: true }))).calls[0][1].body), { event: 'comment', revision: 2, comment: 'Kad?' });
});
test('bad input never reaches the CRM', async () => {
  for (const b of [{ event: 'comment', revision: 2 }, { event: 'comment', revision: 2, comment: ' ' }, { event: 'accepted' }, { event: 'toString', revision: 2 }, { event: 'rejected' }, { event: 'changes_requested', revision: 2 }, { event: 'changes_requested', revision: 2, comment: ' ' }, { event: 'rejected', revision: '2' }, { event: 'rejected', revision: 0 }, { event: 'rejected', revision: 2, comment: 'x'.repeat(2001) }, { event: 'rejected', revision: 2, comment: {} }, null, 'x'])
    { const r = await say(b); assert.equal(r.code, 400, JSON.stringify(b)); assert.equal(r.calls.length, 0); }
  assert.equal((await open(json({}), { method: 'POST', id: 'x', body: { event: 'viewed', revision: 1 } })).calls.length, 0);
});
test('an answer the CRM refuses is never reported as sent', async () => {
  for (const code of ['stale_revision', 'already_answered', 'not_published']) { const r = await say({ event: 'rejected', revision: 1 }, json({ code, error: 'secret detail' }, 409)); assert.equal(r.code, 409); assert.deepEqual(r.body, { error: code }); }
  assert.equal((await say({ event: 'rejected', revision: 1 }, json({}, 404))).code, 404);
  for (const f of [json({}, 422), json({}, 500), json({ code: 'x' }, 409), json({ hi: 1 }), () => { throw new TypeError('x'); }]) { const r = await say({ event: 'changes_requested', revision: 1, comment: 'x' }, f); assert.equal(r.code, 503); assert.deepEqual(r.body, { error: 'unavailable' }); }
});
test('answer buttons are there only while the offer can be answered', async () => {
  const has = b => ['data-answer="accepted"', 'data-answer="comment"', 'id="hold"'].map(x => b.includes(x)), page = async x => (await open(json(offer(x)))).body;
  assert.deepEqual(has(await page({})), [true, true, true]); assert.deepEqual(has(await page({ status: 'changes_requested', indicative: false })), [true, true, true]);
  assert.deepEqual(has(await page({ status: 'requested', indicative: true })), [false, true, false]); // an unchecked offer cannot be ordered or declined, but the client can comment
  const no = await page({ status: 'rejected' }); assert.deepEqual(has(no), [false, false, false]); assert.ok(no.includes('Jūs šo piedāvājumu noraidījāt'));
  assert.deepEqual(has(await page({ status: 'accepted' })), [false, false, false]);
  assert.ok((await page({})).includes('data-revision="2"'));
});
test('buttons stand in pairs: order | no, change | comment, copy | PDF', async () => {
  const order = b => [...b.slice(b.indexOf('<div class="act">')).split('</div>')[0].matchAll(/>([^<>]+)<\/(?:button|a)>/g)].map(m => m[1]), page = async x => order((await open(json(offer(x)))).body);
  assert.deepEqual(await page({}), ['Vēlos pasūtīt', 'Nē, paldies', 'Mainīt konfigurāciju', 'Pievienot komentāru', 'Kopēt saiti', 'Saglabāt PDF']);
  assert.deepEqual(await page({ locale: 'en' }), ['I want to order', 'No, thank you', 'Edit configuration', 'Add comment', 'Copy link', 'Save as PDF']);
  assert.deepEqual(await page({ status: 'requested', indicative: true }), ['Mainīt konfigurāciju', 'Pievienot komentāru', 'Kopēt saiti', 'Saglabāt PDF']);
});
test('a change request already sent is mentioned after a reload, the buttons stay', async () => {
  const sent = 'Jūsu lūgums par izmaiņām ir saņemts', page = async status => (await open(json(offer({ status, indicative: false })))).body;
  assert.ok((await page('changes_requested')).includes(sent) && !(await page('updated')).includes(sent));
  const at = async x => (await open(json(offer({ changes_requested_at: '2026-12-22T20:30:00+02:00', ...x })))).body;
  const est = await at({ status: 'requested', indicative: true }); assert.ok(est.includes(sent) && est.includes('data-answer="comment"')); // an unchecked request keeps its status
  assert.ok(!(await at({ status: 'accepted' })).includes(sent)); // the later answer is the one that counts
});
test('the CRM decides what is indicative, also for a status the site does not know', async () => {
  assert.ok(!(await open(json(offer({ status: 'something_new', indicative: false })))).body.includes('Orientējoši kopā'));
});
const build = { gelcoat: 'jurmala-white', decking: '', deck_design: 'custom', deck_colors: ['#aabbcc', '#112233'], deck_logo: 'own', option_codes: ['softNonskidCustom', 'usbCharger'], configuration_url: 'https://h.eu/explore#offer?config=a' };
const change = (body, ...answers) => open(() => answers.shift()(), { method: 'POST', headers: { host: 'h.eu' }, body: { event: 'configuration', revision: 2, ...build, ...body } });
const done = (result, revision) => json({ result, revision });
test('a changed configuration goes to the same offer with PUT, only the fields the CRM takes', async () => {
  const r = await change({ name: 'x', email: 'a@b.eu', options: ['Krāsa'], price: 1 }, done('requested', 2)), [url, init] = r.calls[0];
  assert.equal(r.code, 200); assert.deepEqual(r.body, { ok: true, result: 'requested' }); assert.equal(r.calls.length, 1);
  assert.equal(url, `https://crm.example/api/integration/v1/offers/${TOKEN}/configuration`); assert.equal(init.method, 'PUT'); assert.equal(init.headers.authorization, 'Bearer ' + KEY);
  const { decking, ...want } = build; assert.deepEqual(JSON.parse(init.body), { revision: 2, ...want });
});
test('the comment follows the configuration, with the revision the CRM answered', async () => {
  for (const [result, revision] of [['requested', 2], ['updated', 3]]) {
    const r = await change({ comment: ' Zilu ' }, done(result, revision), json({ ok: true })); assert.deepEqual(r.body, { ok: true, result });
    assert.ok(r.calls[1][0].endsWith('/events')); assert.deepEqual(JSON.parse(r.calls[1][1].body), { event: 'changes_requested', revision, comment: 'Zilu' });
  }
});
test('a configuration that arrived without its comment is said so', async () => {
  for (const f of [json({}, 500), json({ code: 'stale_revision' }, 409), () => { throw new TypeError('x'); }]) { const r = await change({ comment: 'Zilu' }, done('requested', 2), f); assert.equal(r.code, 200); assert.deepEqual(r.body, { ok: true, result: 'requested', comment: false }); }
});
test('a configuration the CRM refuses is never reported as sent, and the comment is not sent either', async () => {
  for (const code of ['stale_revision', 'already_answered']) { const r = await change({ comment: 'x' }, json({ code }, 409)); assert.equal(r.code, 409); assert.deepEqual(r.body, { error: code }); assert.equal(r.calls.length, 1); }
  assert.equal((await change({}, json({}, 404))).code, 404);
  for (const f of [json({}, 403), json({}, 422), json({ code: 'too_many' }, 429), json({}, 500), json({ hi: 1 }), json({ code: 'x' }, 409), () => { throw new TypeError('x'); }]) { const r = await change({}, f); assert.equal(r.code, 503); assert.deepEqual(r.body, { error: 'unavailable' }); }
});
test('a bad configuration never reaches the CRM', async () => {
  for (const b of [{ revision: 0 }, { revision: '2' }, { option_codes: 'x' }, { gelcoat_hex: 'red' }, { deck_colors: ['red'] }, { configuration_url: 'https://evil.eu/' }, { comment: 'x'.repeat(2001) }, { comment: {} }]) { const r = await change(b); assert.equal(r.code, 400, JSON.stringify(b)); assert.equal(r.calls.length, 0); }
});
test('"Edit configuration" keeps the offer: the link names it, and an answered offer has no such link', async () => {
  const page = async x => (await open(json(offer(x)))).body;
  const b = await page({}); assert.ok(b.includes('for=P-2026-001') && b.includes('data-edit') && !/data-edit[^>]*_blank/.test(b));
  assert.ok((await page({ status: 'requested', indicative: true })).includes('for=P-2026-001'));
  for (const status of ['accepted', 'rejected']) assert.ok(!(await page({ status })).includes('/explore#configurator'));
});
test('a changed configuration that waits for the seller is mentioned on the page', async () => {
  const at = async x => (await open(json(offer({ change_pending_at: '2026-12-23T10:00:00+02:00', ...x })))).body, said = 'Jūsu konfigurācijas izmaiņas ir saņemtas';
  assert.ok((await at({})).includes(said) && !(await at({ change_pending_at: null })).includes(said) && !(await at({ status: 'rejected' })).includes(said));
});
const pdf = (b = '%PDF-1.7 x', type = 'application/pdf') => () => new Response(b, { headers: { 'content-type': type } });
test('PDF comes through our server', async () => {
  const r = await open(pdf(), { pdf: true });
  assert.equal(r.calls[0][0], `https://crm.example/api/integration/v1/offers/${TOKEN}/pdf`);
  assert.equal(r.code, 200); assert.equal(r.h['content-type'], 'application/pdf'); assert.equal(r.h['cache-control'], 'no-store'); assert.match(String(r.h['x-robots-tag']), /noindex/);
  assert.equal(Buffer.from(r.body).toString(), '%PDF-1.7 x');
});
test('PDF errors are pages, not broken files', async () => {
  assert.equal((await open(json({}, 404), { pdf: true })).code, 404);
  for (const f of [json({}, 500), pdf('<html>'), pdf('<html>', 'text/html')]) { const r = await open(f, { pdf: true }); assert.equal(r.code, 503); assert.match(r.h['content-type'], /text\/html/); }
});
const hist = b => { const a = b.indexOf('<div class="hist">'); return a < 0 ? null : b.slice(a, b.indexOf('<p class="note" id="pn"')).replace(/<[^>]+>/g, '|').replace(/\|+/g, '|').replace(/\u00a0/g, ' '); };
const WISH = { kind: 'configuration_wish', revision: 2, at: '2026-12-28T09:03:00+00:00', comment: null, net: null };
test('no history, an empty or a broken one: the page is as before', async () => {
  for (const history of [undefined, null, [], 'x', {}, [null], [{ kind: 'viewed', at: WISH.at }], [{ ...WISH, at: 'x' }]]) {
    const r = await open(json(offer({ history }))); assert.equal(r.code, 200); assert.equal(hist(r.body), null, JSON.stringify(history));
  }
});
test('history: newest first, Riga time, price and version of each new version', async () => {
  const history = [{ kind: 'configuration_updated', revision: 2, at: '2026-12-27T22:30:00+00:00', net: 34475 }, { kind: 'revised', revision: 3, at: '2026-12-28T10:15:00+00:00', net: 34100.5, comment: null }];
  assert.equal(hist((await open(json(offer({ history })))).body), '|Vēsture|28.12.2026 12:15|SPARK atjaunoja piedāvājumu|3. versija · 34 100,50 € bez PVN|28.12.2026 00:30|Jūs mainījāt konfigurāciju|2. versija · 34 475 € bez PVN|');
  const en = hist((await open(json(offer({ history, locale: 'en' })))).body); assert.ok(en.includes('You changed the configuration') && en.includes('Revision 2 · €34,475 excl. VAT'), en);
  assert.ok(hist((await open(json(offer({ history, indicative: true })))).body).includes('SPARK atjaunoja konfigurāciju'));
});
test('history: the comment sent with a change belongs to that change, and is escaped', async () => {
  const c = { kind: 'changes_requested', revision: 2, at: '2026-12-28T09:03:01+00:00', comment: 'Zilu <b>', net: null };
  const one = (await open(json(offer({ history: [WISH, c] })))).body;
  assert.equal(hist(one), '|Vēsture|28.12.2026 11:03|Jūs lūdzāt mainīt konfigurāciju|“Zilu &lt;b&gt;”|'); assert.ok(!one.includes('Zilu <b>'));
  assert.ok(hist((await open(json(offer({ history: [WISH, { ...c, at: '2026-12-28T10:00:00+00:00' }] })))).body).includes('Jūs lūdzāt izmaiņas'));
  assert.ok(hist((await open(json(offer({ history: [{ ...c, kind: 'comment' }] })))).body).includes('Jūs pievienojāt komentāru'));
});
test('history: a waiting change says what the client changed, when the CRM sends it', async () => {
  const wish = { gelcoat: 'jurmala-white', gelcoat_hex: null, decking: 'dark-grey', option_codes: ['softNonskidStandard', 'telescopicLadder'] }, page = async x => hist((await open(json(offer(x)))).body);
  const now = await page({ change_pending_at: WISH.at, history: [{ ...WISH, wish }] });
  assert.ok(now.includes('Korpuss: Sniega baltā') && /\+ [^,|]*kāpnes/i.test(now) && /− [^,|]*rite/i.test(now) && !now.includes('Klājs'), now);
  assert.ok(!(await page({ history: [{ ...WISH, wish }] })).includes('Korpuss')); // applied or replaced: the offer it was compared with is gone
  for (const w of [{ gelcoat: null, gelcoat_hex: '#aa0000', option_codes: 'x' }, 'x', []]) assert.ok((await page({ change_pending_at: WISH.at, history: [{ ...WISH, wish: w }] })).includes('Jūs lūdzāt'));
});
test('history: three newest are open, older ones behind a button', async () => {
  const history = [1, 2, 3, 4, 5].map(n => ({ kind: 'revised', revision: n, at: `2026-12-2${n}T09:00:00+00:00`, net: 100 }));
  const { body } = await open(json(offer({ history }))), [a, b] = body.slice(body.indexOf('<div class="hist">'), body.indexOf('id="pn"')).split('<details>');
  assert.deepEqual([a.match(/<li>/g).length, b.match(/<li>/g).length, b.includes('Vecākas izmaiņas (2)')], [3, 2, true]);
});
test('today and yesterday (Riga) are said in words, older days as a date', async () => {
  // now = 22.12.2026 12:00 in Riga
  const at = async (t, locale = 'lv') => hist((await open(json(offer({ locale, history: [{ kind: 'revised', revision: 2, at: t, net: 1 }] })))).body).split('|')[2];
  assert.deepEqual([await at('2026-12-22T09:19:00Z'), await at('2026-12-21T22:05:00Z'), await at('2026-12-21T14:02:00Z'), await at('2026-12-20T14:02:00Z'), await at('2026-12-22T09:19:00Z', 'en'), await at('2026-12-21T14:02:00Z', 'en')],
    ['Šodien 11:19', 'Šodien 00:05', 'Vakar 16:02', '20.12.2026 16:02', 'Today 11:19', 'Yesterday 16:02']);
});
test('one more change: the client is asked first, with the time of the last one', async () => {
  const w = { ...WISH, at: '2026-12-22T09:19:00Z' }, get = async x => { const { body } = await open(json(offer(x))), i = body.indexOf('id="more"'); return { button: body.includes('id="again"'), edits: body.match(/data-edit /g)?.length || 0, box: i < 0 ? null : body.slice(i, body.indexOf('</dialog>', i)) }; };
  const a = await get({ history: [w, { kind: 'comment', revision: 2, at: '2026-12-22T09:50:00Z', comment: 'x' }] });
  assert.ok(a.button && a.edits === 1 && a.box.includes('Vai tiešām vēlaties iesniegt vēl vienu labojumu?') && a.box.includes('Pēdējais labojums: Šodien 11:19') && a.box.includes('data-edit '));
  assert.ok((await get({ history: [w], indicative: true })).box && (await get({ history: [w], locale: 'en' })).box.includes('Last change: Today 11:19'));
  for (const history of [undefined, [w, { kind: 'revised', revision: 3, at: '2026-12-22T09:55:00Z', net: 1 }], [{ ...w, kind: 'comment', comment: 'x' }]]) assert.deepEqual(await get({ history }), { button: false, edits: 1, box: null }); // never changed, or SPARK has already answered
  assert.equal((await get({ history: [w], status: 'accepted' })).box, null);
});
// The order view: the bar on top (finished stages, the current one, the phone line) and the text beside the boat.
const text = b => b.replace(/<[^>]+>/g, '|').replace(/\|+/g, '|').replace(/\u00a0/g, ' ');
const ordered = async (order, x) => { const b = (await open(json(offer({ status: 'accepted', order, ...x })))).body, web = b.slice(0, b.indexOf('<div class="doc"')), bar = web.slice(web.indexOf('<div class="bar">'), web.indexOf('</section>', web.indexOf('<div class="bar">')));
  return { web, all: text(web), done: [...bar.matchAll(/<li class="done">([^<]+)/g)].map(m => m[1]), now: bar.match(/<li aria-current="step">([^<]+)/)?.[1], phone: text(bar.slice(bar.indexOf('<p>'))).replace(/\|/g, '') }; };
const SUMS = { vat_included: true, total: 41248.9, advance: 20624.45, paid: 0, remaining: 41248.9 }, PAID = { ...SUMS, paid: 20624.45, remaining: 20624.45 };
const PAPERS = { legal_pack_url: '/api/integration/v1/offers/x/legal-pack', advance_invoice_url: '/api/integration/v1/offers/x/advance-invoice', advance_invoice_number: 'AV-<1>', advance_due_at: '2027-01-11' };
test('after "I want to order": no cover, the stages on top, configuration confirmed and what comes next', async () => {
  for (const order of [undefined, null, 'x', {}, { stage: 'something_new' }]) { const r = await ordered(order);
    assert.ok(!r.web.includes('class="cover"') && r.all.includes('Paldies! Jūsu konfigurācija ir apstiprināta.') && r.all.includes('Saistošs ir tikai līgums') && r.all.includes('SPARK sazināsies ar jums'));
    assert.deepEqual([r.done, r.now, r.phone], [['Konfigurācija apstiprināta'], 'Dokumenti', '2. no 5. Dokumenti']); assert.ok(!r.web.includes('?legal=1') && !r.web.includes('?invoice=1') && !r.all.includes('Maksājumi')); }
  assert.ok((await ordered(null, { locale: 'en' })).all.includes('Thank you! Your configuration is confirmed.'));
  const b = (await open(json(offer({ status: 'accepted' })))).body; assert.ok(b.includes('class="page dark"')); // the PDF keeps its cover
  for (const status of ['online', 'updated', 'rejected', 'requested']) { const b = (await open(json(offer({ status })))).body; assert.ok(b.includes('class="cover"') && !b.includes('class="bar"'), status); }
  for (const w of [/\baccept/i, /pieņem/i]) assert.ok(!w.test((await ordered(null)).web.replace(/data-[^>]*/g, '')));
});
test('the order stages of the CRM move the bar', async () => {
  const doc = await ordered({ stage: 'documents_preparing', ...SUMS, advance: null }); assert.equal(doc.now, 'Dokumenti'); assert.ok(doc.all.includes('SPARK gatavo dokumentus'));
  const sent = await ordered({ stage: 'documents_sent', ...SUMS, ...PAPERS }); assert.deepEqual([sent.done.length, sent.now], [2, 'Avanss']);
  assert.ok(sent.all.includes('Avanss (ar PVN)|20 624,45 €|') && sent.all.includes('Apmaksāt līdz|11.01.2027') && sent.all.includes('Saistošs ir tikai līgums'));
  const paid = await ordered({ stage: 'advance_paid', ...PAID, ...PAPERS }); assert.deepEqual([paid.done.length, paid.now], [3, 'Ražošana']);
  assert.ok(paid.all.includes('Samaksāts|20 624,45 €') && paid.all.includes('Atlikums|20 624,45 €') && !paid.all.includes('Apmaksāt līdz') && !paid.all.includes('Tas vēl nav saistošs'));
  const given = await ordered({ stage: 'delivered', ...PAID }); assert.deepEqual([given.done.length, given.now, given.phone], [5, undefined, '']);
  assert.ok(given.all.includes('Jūsu laiva ir nodota') && !given.all.includes('Atlikums')); // the CRM does not record the final payment
  assert.ok((await ordered({ stage: 'delivered', ...PAID, paid: 41248.9, remaining: 0 })).all.includes('Atlikums|0 €'));
});
test('production: its three stages take the bar, the last one only once the boat is in the warehouse', async () => {
  const get = (code, stage = 'in_production', x) => ordered({ stage, production_stage: code && { code, at: '2026-12-28T10:00:00Z' }, ...PAID }, x);
  const a = await get('assembly'); assert.deepEqual([a.done, a.now, a.phone], [['Korpuss un detaļas'], 'Montāža', 'Ražošana, 2. no 3. Montāža']); assert.ok(a.all.includes('Jūsu laiva ir ražošanā'));
  const r = await get('handover_prep', 'ready', { locale: 'en' }); assert.deepEqual([r.done, r.now], [['Hull and parts', 'Assembly'], 'Preparing for handover']); assert.ok(r.all.includes('Your boat is built'));
  for (const c of [null, 'other']) { const x = await get(c); assert.deepEqual([x.done.length, x.now, x.phone], [3, 'Ražošana', '4. no 5. Ražošana']); } // not told which: the stages of the deal stay
  const early = await ordered({ stage: 'in_production', production_stage: { code: 'hull_parts' }, ...SUMS, ...PAPERS }); assert.ok(early.all.includes('Samaksāts|0 €') && early.all.includes('Apmaksāt līdz')); // started without the advance
});
test('contract, advance and final invoice: opened through our server, only when the CRM has them', async () => {
  const { web } = await ordered({ stage: 'documents_sent', ...SUMS, ...PAPERS }); assert.ok(web.includes('href="?legal=1"') && web.includes('href="?invoice=1"') && web.includes('AV-&lt;1&gt;') && !web.includes('/api/integration') && !web.includes('?final=1') && !web.includes('Gala rēķins'));
  const last = await ordered({ stage: 'in_production', ...PAID, ...PAPERS, final_invoice_url: '/api/integration/v1/offers/x/final-invoice', final_invoice_number: 'AR-<2>', final_invoice_amount: 20624.45, final_invoice_due_at: '2027-02-20' });
  assert.ok(last.web.includes('href="?final=1"') && last.web.includes('AR-&lt;2&gt;') && last.all.includes('Gala rēķins|20 624,45 €') && last.all.includes('Apmaksāt līdz|20.02.2027') && !last.web.includes('/api/integration'));
  const settled = await ordered({ stage: 'ready', ...PAID, paid: 41248.9, remaining: 0, final_invoice_url: '/x', final_invoice_number: 'AR-2', final_invoice_amount: 20624.45, final_invoice_due_at: '2027-02-20' }); assert.ok(settled.all.includes('Gala rēķins') && !settled.all.includes('20.02.2027')); // paid: no date to pay by
  const headers = { cookie: `x=1; doc=${ACCESS}` };
  for (const [paper, path] of [['legal', 'legal-pack'], ['invoice', 'advance-invoice'], ['final', 'final-invoice']]) {
    const r = await open(pdf(), { paper, headers }); assert.equal(r.calls[0][0], `https://crm.example/api/integration/v1/offers/${TOKEN}/${path}`); assert.equal(r.calls[0][1].headers['x-documents-access'], ACCESS);
    assert.deepEqual([r.code, r.h['content-type'], r.h['cache-control']], [200, 'application/pdf', 'no-store']); assert.match(r.h['x-robots-tag'], /noindex/);
    assert.equal((await open(json({}, 404), { paper, headers })).code, 404); assert.equal((await open(json({}, 500), { paper, headers })).code, 503);
    for (const cookie of [undefined, 'doc=', 'doc=short', `doc=${ACCESS}%0d%0ax`]) { const n = await open(pdf(), { paper, headers: { cookie } }); assert.deepEqual([n.code, n.h.location, n.calls.length], [302, `/offers/${TOKEN}?code=${paper}`, 0]); } // no code yet: the CRM is not even asked
    const old = await open(json({ error: 'code_required' }, 403), { paper, headers }); assert.deepEqual([old.code, old.h.location], [302, `/offers/${TOKEN}?code=${paper}`]); assert.match(old.h['set-cookie'], /^doc=; .*Max-Age=0/);
    assert.equal((await open(json({ error: 'This key may not do that.', code: 'forbidden' }, 403), { paper, headers })).code, 503); // our key is refused: not the client's fault
  }
});
const ACCESS = 'Zz9'.repeat(16);
test('the code for the papers: sent by the CRM, checked by the CRM, kept in a cookie scripts cannot read', async () => {
  const post = (body, answer) => open(answer, { method: 'POST', body });
  const sent = await post({ event: 'code', email: ' anna@example.com ', x: 1 }, json({ sent: true, code_minutes: 10, code: '123456' }));
  assert.equal(sent.calls[0][0], `https://crm.example/api/integration/v1/offers/${TOKEN}/documents-code`); assert.deepEqual(JSON.parse(sent.calls[0][1].body), { email: 'anna@example.com' }); assert.deepEqual([sent.code, sent.body], [200, { ok: true, minutes: 10 }]);
  const until = s => new Date(Date.now() + s * 1000).toISOString();
  const ok = await post({ event: 'unlock', code: ' 123456 ' }, json({ access: ACCESS, expires_at: until(86400) }));
  assert.equal(ok.calls[0][0], `https://crm.example/api/integration/v1/offers/${TOKEN}/documents-access`); assert.deepEqual([ok.code, ok.body], [200, { ok: true }]);
  const [, age] = /^doc=[A-Za-z0-9]{48}; Path=\/offers\/[A-Za-z0-9]{40}; Max-Age=(\d+); HttpOnly; Secure; SameSite=Lax$/.exec(ok.h['set-cookie']); assert.ok(age > 86300 && age <= 86400);
  for (const [status, body, code, error] of [[422, { error: 'invalid_code' }, 409, 'wrong_code'], [429, { error: 'too_many_attempts' }, 409, 'locked'], [429, { message: 'Too Many Attempts.' }, 409, 'too_many']]) { const r = await post({ event: 'unlock', code: '000000' }, json(body, status)); assert.deepEqual([r.code, r.body.error, r.h['set-cookie']], [code, error, undefined]); }
  assert.deepEqual((await post({ event: 'code', email: 'a@example.com' }, json({ message: 'Too Many Attempts.' }, 429))).body, { error: 'too_many' }); assert.deepEqual((await post({ event: 'code', email: 'a@example.com' }, json({ message: 'x', errors: {} }, 422))).body, { error: 'bad_email' });
  assert.deepEqual((await post({ event: 'code', email: 'a@example.com' }, json({ error: 'wrong_email', email: 'anna@example.com' }, 422))).body, { error: 'wrong_email' }); // said openly (Jansons 2026-12-29), never with the right address
  for (const code of ['12345', 'abcdef', '', 123456, null]) { const r = await post({ event: 'unlock', code }, json({})); assert.deepEqual([r.code, r.calls.length], [400, 0]); }
  for (const email of ['', 'anna', 'a b@example.com', 5, null, 'a'.repeat(160) + '@example.com']) { const r = await post({ event: 'code', email }, json({ sent: true })); assert.deepEqual([r.code, r.body.error, r.calls.length], [400, 'bad_email', 0]); }
  for (const [b, x] of [[{ event: 'unlock', code: '123456' }, { access: 'a; Domain=evil', expires_at: until(99) }], [{ event: 'unlock', code: '123456' }, { access: ACCESS, expires_at: 'x' }], [{ event: 'unlock', code: '123456' }, { access: ACCESS, expires_at: until(-5) }], [{ event: 'code', email: 'a@example.com' }, {}]]) assert.equal((await post(b, json(x))).code, 503);
  assert.equal((await post({ event: 'code', email: 'a@example.com' }, () => new Response('<html>', { status: 404, headers: { 'content-type': 'text/html' } }))).code, 503); // a CRM that has no codes yet
  assert.equal((await post({ event: 'comment', comment: 'x', revision: 1 }, json({}, 422))).code, 503); // other answers: as before
  const page = async headers => (await open(json(offer({ status: 'accepted', order: { stage: 'documents_sent', ...SUMS, ...PAPERS } })), { headers })).body;
  assert.ok((await page({})).includes('id="docs"') && (await page({})).includes('data-doc') && !(await page({ cookie: `doc=${ACCESS}` })).includes(ACCESS));
  assert.match(await page({}), /<p class="note" id="docsw" hidden>Kods nav pienācis\?.*„Jauns kods”.*<a href="mailto:/); // what to do when no letter comes: the page never says whether the address was right
  assert.ok(!(await open(json(offer({ status: 'accepted' })))).body.includes('id="docs"')); // no papers, no window
});
test('the client approves the papers: only with the access of the code, and the page then shows when', async () => {
  const cookie = `doc=${ACCESS}`, post = (body, answer, headers = { cookie }) => open(answer, { method: 'POST', body, headers }), yes = { event: 'documents_approved', revision: 2 };
  const ok = await post(yes, json({ ok: true, approved_at: '2026-12-29T10:00:00Z' }));
  assert.equal(ok.calls[0][0], `https://crm.example/api/integration/v1/offers/${TOKEN}/documents-approval`); assert.deepEqual(JSON.parse(ok.calls[0][1].body), { revision: 2 }); assert.equal(ok.calls[0][1].headers['x-documents-access'], ACCESS);
  assert.deepEqual([ok.code, ok.body, ok.h['set-cookie']], [200, { ok: true }, undefined]);
  for (const headers of [{}, { cookie: 'doc=short' }]) { const r = await post(yes, json({ ok: true }), headers); assert.deepEqual([r.code, r.body.error, r.calls.length], [409, 'code_required', 0]); }
  for (const revision of [0, '2', null]) { const r = await post({ ...yes, revision }, json({ ok: true })); assert.deepEqual([r.code, r.calls.length], [400, 0]); }
  const old = await post(yes, json({ error: 'code_required' }, 403)); assert.deepEqual([old.code, old.body.error], [409, 'code_required']); assert.match(old.h['set-cookie'], /^doc=; .*Max-Age=0/);
  assert.deepEqual((await post(yes, json({ code: 'stale_revision' }, 409))).body, { error: 'stale_revision' }); assert.equal((await post(yes, json({}, 404))).code, 404);
  for (const [x, status] of [[{}, 200], [{ code: 'forbidden' }, 403], [{}, 500]]) assert.equal((await post(yes, json(x, status))).code, 503);
  const page = async (order, headers = { cookie }) => (await open(json(offer({ status: 'accepted', order: { stage: 'documents_sent', ...SUMS, ...PAPERS, ...order } })), { headers })).body;
  assert.match(await page({ documents_approved_at: null }), /id="okdocs" data-revision="\d+">Apstiprinu dokumentus/);
  const locked = await page({ documents_approved_at: null }, {}); assert.ok(!locked.includes('id="okdocs"') && locked.includes('kad būsiet tos atvēruši'));
  const done = await page({ documents_approved_at: '2026-12-28T10:00:00Z' }); assert.ok(!done.includes('id="okdocs"') && /Dokumenti apstiprināti<\/span><span>[^<]*12:00/.test(done));
  for (const x of [{}, { documents_approved_at: null, legal_pack_url: null }, { documents_approved_at: 'x' }]) assert.ok(!(await page(x)).includes('id="okdocs"')); // an older CRM, or no contract: no button
});
test('an order started by the seller: no "I want to order" on the page, but a refused offer stays refused', async () => {
  const b = (await open(json(offer({ status: 'updated', order: { stage: 'in_production' } })))).body; assert.ok(b.includes('class="bar"') && !b.includes('data-answer=') && !b.includes('id="hold"'));
  assert.ok(!(await open(json(offer({ status: 'rejected', order: { stage: 'documents_preparing' } })))).body.includes('class="bar"'));
});
