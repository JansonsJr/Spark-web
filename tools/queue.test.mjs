// Tests for the enquiry buffer: api/lead.js + api/_lib/queue.js + queue/worker.js + api/offer.js together.
// Run: node tools/queue.test.mjs   (the CRM is a fake, the Worker's database is node:sqlite)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
Object.assign(process.env, { CRM_URL: 'https://crm.eu/', CRM_KEY: 'k', SESSION_SECRET: 's'.repeat(48), QUEUE_URL: 'https://q.eu/' });
const load = async p => (await import(new URL('../' + p, import.meta.url))).default;
const lead = await load('frontend/api/lead.js'), offer = await load('frontend/api/offer.js'), worker = await load('queue/worker.js');
console.error = console.log = () => {};
const db = new DatabaseSync(':memory:'); db.exec(readFileSync(new URL('../queue/schema.sql', import.meta.url), 'utf8'));
const stmt = (sql, a = []) => ({ bind: (...b) => stmt(sql, b), run: async () => db.prepare(sql).run(...a), first: async () => db.prepare(sql).get(...a) ?? null, all: async () => ({ results: db.prepare(sql).all(...a) }) });
const env = { DB: { prepare: s => stmt(s) }, SITE: 'https://h.eu' };
const T = 'Ab3xY'.repeat(8); let crm = 'down', queue = 'up', sent = [], last;
const fetch = async (url, init) => {
  if (String(url).startsWith('https://q.eu')) { if (queue === 'down') throw new TypeError('x'); last = [url, init]; return worker.fetch(new Request(url, init), env); }
  if (crm === 'down') throw new TypeError('x');
  sent.push([init.headers['idempotency-key'], JSON.parse(init.body)]);
  return new Response(JSON.stringify({ ok: true, offer_token: T }), { status: crm });
};
const res = () => { const r = { h: {}, setHeader(k, v) { r.h[k] = v; }, status(c) { r.code = c; return r; }, json(b) { r.body = b; return r; }, send(b) { r.body = b; return r; }, redirect(c, u) { r.code = c; r.to = u; return r; } }; return r; };
const call = async (h, req) => { const r = res(); await h(req, r, { fetch }); return r; };
const post = (x = {}) => call(lead, { method: 'POST', url: '/api/lead', headers: { host: 'h.eu', origin: 'https://h.eu' }, body: { name: 'Anna', email: 'anna@b.eu', message: 'Labdien', ...x } });
const flush = () => call(lead, { method: 'POST', url: '/api/lead?flush', headers: {} });
const open = id => call(offer, { method: 'GET', url: '/api/offer?id=' + id, headers: { 'accept-language': 'lv' } });
const count = () => db.prepare('SELECT COUNT(*) n FROM lead WHERE data IS NOT NULL').get().n;

env.PASS_KEY = JSON.stringify((await call(lead, { method: 'GET', url: '/api/lead?queue_key', headers: {} })).body);
let tick; const a = await post(); // CRM down: stored, the client gets a link
assert.equal(a.code, 202); assert.match(a.body.link, /^p-[0-9a-f]{40}$/); assert.equal(count(), 1);
const row = JSON.stringify(db.prepare('SELECT * FROM lead').get()); assert.ok(!/anna|Labdien/i.test(row) && !/anna|Labdien/i.test(last[1].body)); // encrypted
assert.equal((await post()).body.link, a.body.link); assert.equal(count(), 1); // pressed twice = one
let p = await open(a.body.link); assert.equal(p.code, 200); assert.ok(p.body.includes('Jūsu pieprasījums ir saņemts.')); assert.equal(p.h.Refresh, '60');
assert.ok((await open(a.body.link + '&lang=en')).body.includes('We have your enquiry.')); // the page the client came from wins over the browser
assert.deepEqual((await flush()).body, { sent: 0 }); assert.equal(count(), 1); // still down: kept
crm = 422; await flush(); assert.equal(count(), 1); // refused: kept, not lost
await (async () => { crm = 'down'; await post({ message: 'Otrs', newsletter: true }); const n = count(); await new Promise(r => setTimeout(r, 1100)); tick = Date.now(); await post({ message: 'Otrs', newsletter: true }); assert.equal(count(), n); crm = 201; sent = []; })();
assert.deepEqual((await flush()).body, { sent: 2 }); assert.equal(count(), 0); // CRM back: both delivered, content gone
assert.deepEqual(sent.map(x => x[1].message).sort(), ['Labdien', 'Otrs']); assert.equal(sent.find(x => x[1].message === 'Otrs')[1].newsletter, true); assert.ok(Date.parse(sent.find(x => x[1].message === 'Otrs')[1].newsletter_at) <= tick - 1000); // the first press, not the delivery assert.notEqual(sent[0][0], sent[1][0]);
const idem = sent.find(x => x[1].message === 'Labdien')[0]; sent = []; await post(); assert.equal(sent[0][0], idem); // same key as a direct send: the CRM keeps one
p = await open(a.body.link); assert.equal(p.code, 302); assert.equal(p.to, '/offers/' + T);
assert.equal((await open(a.body.link + '&lang=en')).to, '/offers/' + T + '?lang=en');
assert.equal((await open('p-' + '0'.repeat(40))).code, 404);
assert.deepEqual((await flush()).body, { sent: 0 });
crm = 422; assert.equal((await post({ message: 'x' })).code, 502); assert.equal(count(), 0); // refused at once: not queued
crm = 'down'; queue = 'down'; assert.equal((await post()).code, 502); assert.equal((await open(a.body.link)).code, 503); queue = 'up'; // both down: ready email
// The Worker takes only fresh requests signed by the website.
const w = (body, sig) => worker.fetch(new Request('https://q.eu/', { method: 'POST', body, headers: { 'x-sig': sig } }), env).then(r => r.status);
assert.equal((await post()).code, 202); assert.equal(count(), 0); // the same enquiry is already in the CRM: same link, not queued again
await post({ message: 'Trešais' }); const [, { body, headers }] = last;
assert.equal(await w(body, headers['x-sig']), 200); assert.equal(await w(body.replace('"put"', '"get"'), headers['x-sig']), 403); assert.equal(await w(body, ''), 403);
assert.equal((await worker.fetch(new Request('https://other.eu/', last[1]), env)).status, 403);
const real = Date.now; Date.now = () => real() + 61000; assert.equal(await w(body, headers['x-sig']), 403); Date.now = real;
// Cron: wakes the site only when something waits; deletes after 30 / 90 days.
const g = globalThis.fetch; let woke = 0; globalThis.fetch = async u => { assert.equal(u, 'https://h.eu/api/lead?flush'); woke++; return new Response(''); };
assert.equal(count(), 1); await worker.scheduled({}, env); assert.equal(woke, 1);
Date.now = () => real() + 31 * 864e5; await worker.scheduled({}, env); assert.equal(count(), 0); assert.equal(woke, 1); assert.equal(db.prepare('SELECT COUNT(*) n FROM lead').get().n, 2);
Date.now = () => real() + 91 * 864e5; await worker.scheduled({}, env); assert.equal(db.prepare('SELECT COUNT(*) n FROM lead').get().n, 0); Date.now = real; globalThis.fetch = g;
delete process.env.QUEUE_URL; assert.equal((await post()).code, 502); // off without QUEUE_URL
console.info('ok');
