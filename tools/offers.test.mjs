// Tests for client offer links (api/offers.js, api/offer.js, api/_lib/offer.js, api/_lib/blob.js).
// Run: node tools/offers.test.mjs   (the Blob store is replaced by a fake that keeps files in memory)
import assert from 'node:assert/strict';
const F = new URL('../frontend/', import.meta.url), imp = async f => import(new URL(f, F));
const S = await imp('api/_lib/session.js'), O = await imp('api/_lib/offer.js'), { blobStore } = await imp('api/_lib/blob.js');
const admin = (await imp('api/offers.js')).default, page = (await imp('api/offer.js')).default;
const SECRET = 'x'.repeat(48);
Object.assign(process.env, { SESSION_SECRET: SECRET, ADMIN_EMAILS: 'oto@sparkboats.eu,s@sparkboats.eu:sales,e@sparkboats.eu:editor,v@sparkboats.eu:viewer', BLOB_READ_WRITE_TOKEN: 'vercel_blob_rw_STORE1_secret' });
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const files = new Map(), calls = [];
const store = blobStore(null, async (url, init = {}) => {
  const u = new URL(url), h = init.headers; calls.push([init.method || 'GET', url, h]);
  assert.equal(h.authorization, 'Bearer vercel_blob_rw_STORE1_secret');
  const J = (b, s = 200) => new Response(JSON.stringify(b), { status: s });
  if (u.hostname === 'STORE1.private.blob.vercel-storage.com'.toLowerCase()) { const f = files.get(u.pathname.slice(1)); return f ? new Response(f) : J({}, 404); }
  if (init.method === 'PUT') { const p = u.searchParams.get('pathname'); assert.equal(h['x-vercel-blob-access'], 'private'); if (files.has(p) && h['x-allow-overwrite'] !== '1') return J({}, 400); files.set(p, init.body); return J({ pathname: p }); }
  return J({ blobs: [...files.keys()].map((p, i) => ({ pathname: p, uploadedAt: new Date(i * 1000) })), hasMore: false });
});
const mkres = () => { const r = { h: {}, code: 200 }; r.setHeader = (k, v) => r.h[k.toLowerCase()] = v; r.status = c => (r.code = c, r); r.json = r.send = b => (r.body = b, r); return r; };
const now = Date.parse('2026-12-22T10:00:00Z');
const call = async (method, body, email = 'oto@sparkboats.eu', origin = 'https://h.eu') => { const r = mkres(); await admin({ method, url: '/api/offers', body, headers: { host: 'h.eu', origin, 'x-spark-admin': '1', cookie: email ? '__Host-spark_admin=' + encodeURIComponent(await S.sign({ email, exp: Date.now() + 1e6 }, SECRET)) : '' } }, r, { store, now }); return r; };
const open = async (id, at = now) => { const r = mkres(); await page({ method: 'GET', url: '/offers/' + id, headers: {} }, r, { store, now: at }); return r; };
const L = 'https://sparkboats.vercel.app/explore#configurator?lang=en&';
const base = { link: L + 'config=softNonskidStandard,meshBagsSet,railblazaBeachWheel&colour=daugava-blue&deck=dark-grey', no: '12345', client: 'A <b>&"Co"', validUntil: '2027-01-21', lang: 'en', contact: 'Test', phone: '+371 29 990 568', email: 'sales@sparkboats.eu', delivery: '' };

// 1. access
for (const e of [null, 'v@sparkboats.eu', 'e@sparkboats.eu']) for (const m of ['GET', 'POST']) ok((await call(m, base, e)).code === (e ? 403 : 401), `${e} ${m}`);
ok((await call('POST', base, 'oto@sparkboats.eu', 'https://evil.eu')).code === 403, 'cross-site');
ok(files.size === 0, 'nothing written');

// 2. create + open
const made = await call('POST', base, 's@sparkboats.eu'); ok(made.code === 200 && O.ID.test(made.body.id), 'created by sales');
const id = made.body.id, r = await open(id);
ok(r.code === 200 && r.body.includes('€36,290') && r.body.includes('50% five days before shipping'), 'total 33800+1650+550+290, terms');
ok(r.body.includes('A &lt;b&gt;&amp;&quot;Co&quot;') && !r.body.includes('A <b>'), 'client name escaped');
ok(r.body.includes('st330-daugava-blue-dark-grey-cover.webp') && r.body.includes('st330-net-config') && r.body.includes('st330-wheels-config'), 'pictures follow the build');
ok(r.h['x-robots-tag'].includes('noindex') && r.h['cache-control'] === 'no-store' && r.h['referrer-policy'] === 'no-referrer', 'headers');
ok(r.body.includes('config=softNonskidStandard,meshBagsSet,railblazaBeachWheel') && r.body.includes('deck=dark-grey'), 'edit link keeps the build');

// 3. frozen prices, expiry on the Riga date, withdrawal
const cat = O.catalogue(), was = cat.base; cat.base = 1; ok((await open(id)).body.includes('€36,290'), 'price change does not touch a sent offer'); cat.base = was;
ok((await open(id, Date.parse('2027-01-21T21:59:00Z'))).code === 200, 'last day, 23:59 Riga');
const exp = await open(id, Date.parse('2027-01-21T22:01:00Z'));
ok(exp.code === 410 && !/€|Co&quot;|daugava/.test(exp.body), 'expired: no price, client or build in the source');
ok((await call('POST', { revoke: id })).code === 200, 'revoke');
const rev = await open(id); ok(rev.code === 410 && !rev.body.includes('€'), 'withdrawn');
ok((await call('GET')).body.offers[0].state === 'revoked', 'list state');
ok((await call('POST', { revoke: '../x' })).code === 400, 'bad revoke id');

// 4. wrong addresses
for (const x of ['12345', '12345-' + '0'.repeat(32), '..%2fx', id.slice(0, -1)]) ok((await open(x)).code === 404, 'not found ' + x);

// 5. bad input
for (const [k, v] of [['link', 'x'], ['link', L + 'config=nope'], ['link', 'https://h.eu/explore#offer?id=demo-2025'], ['no', 'a/b'], ['client', ''], ['validUntil', '2026-12-21'], ['validUntil', '2027-02-31'], ['email', 'a b'], ['phone', '<1>'], ['contact', 'a\nb']])
  { const x = await call('POST', { ...base, [k]: v }); ok(x.code === 400 && x.body.field === k, `${k}=${v}`); }
ok((await call('POST', { ...base, link: L + 'model=st270&config=' })).body.error === 'no_price', 'ST270 has no price');

// 6. custom hull colour needs pictures from the 3D model; LV texts and price format
const own = { ...base, lang: 'lv', link: L + 'config=hullCustomColour&custom=AA3300' };
ok((await call('POST', own)).body.field === 'pics', 'pictures required');
const px = 'data:image/webp;base64,AAAA'; ok((await call('POST', { ...own, pics: { main: px, side: 'data:text/html;base64,AAAA' } })).code === 400, 'only pictures');
const o2 = await open((await call('POST', { ...own, pics: { main: px, side: px } })).body.id);
ok(o2.body.includes('34\u00a0690\u00a0€') && !o2.body.includes('no 890') && o2.body.includes('Korpuss individuālā RAL krāsā') && o2.body.includes('lang="lv"') && o2.body.includes('/lv/explore#configurator?') && o2.body.includes('custom=aa3300'), 'LV');
ok((await call('GET')).body.offers.length === 2, 'list');

// light grey is included: an old link with it as the paid option loses the option
const { readLink } = await import(new URL('../frontend/api/_lib/offer.js', import.meta.url));
const old = q => { const x = readLink(L + q); return [x.ids.join(), x.deck.id].join('|'); };
ok(old('config=softNonskidStandard&deck=light-grey') === '|light-grey', 'light grey'); ok(old('config=softNonskidStandard&deck=black') === 'softNonskidStandard|black', 'black');
const lay = readLink(L + 'config=softNonskidCustom&top=24465F&bottom=x&logo=own').layers; ok(lay.top === '24465f' && !('bottom' in lay) && lay.logo === 'own', 'deck layers');

// 7. no store connected
delete process.env.BLOB_READ_WRITE_TOKEN; const q = mkres(); await page({ method: 'GET', url: '/offers/' + id, headers: {} }, q, {}); ok(q.code === 503, 'no store');
const ownDeck = await open((await call('POST', { ...base, no: 'OWN1', link: L + 'config=softNonskidCustom,shippingCrate' })).body.id);
ok(ownDeck.body.includes('Individual quote') && ownDeck.body.includes('not included in the total') && ownDeck.body.includes('€34,450'), 'an individually priced deck is named, not "included" and not in the total 33800+650');
console.log(n + ' checks passed');
