// Brand hub pass (BRAND_PASS_KEY): who gets it, where it goes, that it never gives /admin. Run: node tools/admin-brandpass.test.mjs
import assert from 'node:assert/strict'; import crypto from 'node:crypto';
const F = new URL('../frontend/', import.meta.url).href;
const S = await import(F + 'api/_lib/session.js'), cb = (await import(F + 'api/auth/callback.js')).default, login = (await import(F + 'api/auth/login.js')).default;
const SECRET = 'x'.repeat(48), { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
Object.assign(process.env, { SESSION_SECRET: SECRET, GOOGLE_CLIENT_ID: 'cid.apps', GOOGLE_CLIENT_SECRET: 'sec', ADMIN_EMAILS: 'oto@sparkboats.eu', BRAND_URL: 'https://hub.example.workers.dev/x', BRAND_PASS_KEY: privateKey.export({ type: 'pkcs8', format: 'der' }).toString('base64') });
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const mkres = () => { const r = { h: {} }; r.setHeader = (k, v) => r.h[k.toLowerCase()] = v; r.status = c => (r.code = c, r); r.send = b => r; r.json = b => r; r.redirect = (c, u) => (r.code = c, r.loc = u, r); return r; };
const idt = c => 'h.' + Buffer.from(JSON.stringify(c)).toString('base64url') + '.s';
const run = async (email, to) => {
  const st = await S.sign({ state: 's1', nonce: 'n1', exp: Date.now() + 6e5, to }, SECRET), r = mkres();
  await cb({ url: '/api/auth/callback?code=c&state=s1', headers: { host: 'sparkboats.vercel.app', cookie: '__Host-spark_oauth=' + encodeURIComponent(st) } }, r,
    async () => ({ ok: true, json: async () => ({ id_token: idt({ iss: 'https://accounts.google.com', aud: 'cid.apps', exp: Date.now() / 1000 + 300, nonce: 'n1', email, email_verified: true, hd: email.split('@')[1] }) }) }));
  return r;
};
const check = loc => { const u = new URL(loc), [p, s] = u.searchParams.get('t').split('.'); const b = JSON.parse(Buffer.from(p, 'base64url'));
  return { u, b, sig: crypto.verify(null, Buffer.from(p), publicKey, Buffer.from(s, 'base64url')) }; };
const cookies = r => [].concat(r.h['set-cookie'] || []).join('|');
let r = await run('anna@sparkboats.eu', 'brand');
let c = check(r.loc);
ok(c.u.origin === 'https://hub.example.workers.dev' && c.u.pathname === '/_enter', 'colleague -> hub /_enter only');
ok(c.sig && c.b.email === 'anna@sparkboats.eu' && c.b.aud === 'hub.example.workers.dev' && c.b.exp - Date.now() <= 60000 && c.b.jti, 'pass signed, 1 min, for this hub');
ok(!cookies(r).includes('__Host-spark_admin='), 'colleague gets no /admin session');
ok((await run('anna@sparkboats.eu', 'site')).loc.endsWith('e=denied'), 'colleague: /admin still denied');
r = await run('oto@sparkboats.eu', 'brand'); ok(cookies(r).includes('__Host-spark_admin=') && check(r.loc).sig, 'admin: session + pass');
ok((await run('oto@sparkboats.eu', 'site')).loc === '/admin', 'admin site unchanged');
ok((await run('anna@gmail.com', 'brand')).loc.endsWith('e=domain'), 'other domain refused');
const tamper = await S.sign({ state: 's1', nonce: 'n1', exp: Date.now() + 6e5, to: 'https://evil.example' }, 'y'.repeat(48));
r = mkres(); await cb({ url: '/api/auth/callback?code=c&state=s1', headers: { host: 'x', cookie: '__Host-spark_oauth=' + encodeURIComponent(tamper) } }, r, async () => ({}));
ok(r.loc.endsWith('e=state'), 'forged state with other target refused');
r = mkres(); await login({ url: '/api/auth/login?to=https://evil.example', headers: { host: 'x' } }, r); ok(new URL(r.loc).host === 'accounts.google.com', 'unknown to -> normal Google sign-in');
process.env.BRAND_URL = 'http://plain.example'; ok((await run('oto@sparkboats.eu', 'brand')).loc.startsWith('https://claude.ai/artifact/'), 'non-https BRAND_URL ignored');
delete process.env.BRAND_PASS_KEY; process.env.BRAND_URL = 'https://hub.example.workers.dev';
ok((await run('anna@sparkboats.eu', 'brand')).loc.endsWith('e=denied'), 'without key: colleague denied as before');
ok((await run('oto@sparkboats.eu', 'brand')).loc === 'https://hub.example.workers.dev/', 'without key: plain link as before');
console.log('passed', n);
