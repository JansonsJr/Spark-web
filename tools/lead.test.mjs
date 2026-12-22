// Tests for website enquiries to the CRM (frontend/api/lead.js). Run: node tools/lead.test.mjs   (the CRM is replaced by a fake)
import assert from 'node:assert/strict';
const handler = (await import(new URL('../frontend/api/lead.js', import.meta.url))).default;
let sent, status = 201;
const fetch = async (url, init) => { if (status === 'down') throw new TypeError('x'); sent = { url, body: JSON.parse(init.body) }; return new Response('{}', { status }); };
const call = async (method, body, origin = 'https://h.eu') => { sent = null; const r = { setHeader() {}, status(c) { r.code = c; return r; }, json(b) { r.body = b; return r; } }; await handler({ method, body, headers: { host: 'h.eu', origin } }, r, { fetch }); return r; };
const base = { name: ' Anna ', email: 'a@b.eu', message: 'Hi', model: 'ST330', options: ['Krāsa: X (jurmala-white)'], link: 'https://h.eu/explore#offer?config=a', lang: 'lv', extra: 'dropped' };
console.error = () => {};

for (const v of [undefined, '', 'nonsense', 'http://crm.eu']) {
  if (v === undefined) delete process.env.CRM_URL; else process.env.CRM_URL = v;
  assert.deepEqual((await call('GET')).body, { on: false });
  assert.equal((await call('POST', base)).code, 503); assert.equal(sent, null);
}
process.env.CRM_URL = 'https://crm.eu/';
assert.deepEqual((await call('GET')).body, { on: true });
assert.equal((await call('POST', base)).code, 201);
assert.deepEqual(sent, { url: 'https://crm.eu/api/public/v1/leads', body: { name: 'Anna', email: 'a@b.eu', message: 'Hi\n\nKonfigurācija: https://h.eu/explore#offer?config=a\nValoda: lv', model: 'ST330', options: ['Krāsa: X (jurmala-white)'] } });
await call('POST', { email: 'a@b.eu' }); assert.equal(sent.body.name, 'a@b.eu');
await call('POST', { ...base, website: 'spam' }); assert.equal(sent.body.website, 'spam'); // the CRM drops it
for (const bad of [{ email: 'x' }, { name: 5 }, { message: 'x'.repeat(4001) }, { phone: '1'.repeat(51) }, { options: 'x' }, { options: Array(31).fill('x') }, { options: [{}] }, { link: 'https://evil.eu/' }, { link: 'x' }]) {
  assert.equal((await call('POST', { ...base, ...bad })).code, 400, JSON.stringify(bad).slice(0, 60)); assert.equal(sent, null);
}
assert.equal((await call('POST', base, 'https://evil.eu')).code, 403);
assert.equal((await call('PUT', base)).code, 405);
for (status of [200, 302, 404, 422, 429, 500, 'down']) assert.equal((await call('POST', base)).code, 502, String(status));
console.log('ok');
