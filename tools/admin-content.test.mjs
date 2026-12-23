// Tests for /admin content + media saving (api/content.js, api/media.js, api/_lib/content.js, build-pages.js).
// Run: node tools/admin-content.test.mjs   (GitHub is replaced by a fake that reads the local frontend/ files)
import assert from 'node:assert/strict';
import fs from 'node:fs';
const F = new URL('../frontend/', import.meta.url);
const S = await import(new URL('api/_lib/session.js', F));
const C = await import(new URL('api/_lib/content.js', F));
const content = (await import(new URL('api/content.js', F))).default;
const media = await import(new URL('api/media.js', F));
const B = await import(new URL('api/_lib/build-pages.js', F));
const SECRET = 'x'.repeat(48);
Object.assign(process.env, { SESSION_SECRET: SECRET, ADMIN_EMAILS: 'oto@sparkboats.eu,sales@sparkboats.eu:viewer' });
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const rd = f => fs.readFileSync(new URL(f, F), 'utf8');
const sess = async e => '__Host-spark_admin=' + encodeURIComponent(await S.sign({ email: e, exp: Date.now() + 1e6 }, SECRET));
const mkres = () => { const r = { h: {}, code: 200 }; r.setHeader = (k, v) => r.h[k.toLowerCase()] = v; r.status = c => (r.code = c, r); r.json = b => (r.body = b, r); return r; };
const fakeGh = () => { const g = { commits: [], headSha: 'h1',
  head: async () => g.headSha, read: async f => rd(f), list: async () => fs.readdirSync(new URL('media/', F)).map(p => ({ path: 'media/' + p, size: 1 })),
  commit: async (files, msg, user, parent) => { if (parent !== g.headSha) throw Object.assign(new Error(), { status: 409 }); g.commits.push({ files, msg, user }); return g.headSha = 'h' + (g.commits.length + 1); } }; return g; };
const req = async (method, { url = '/api/content', body, email = 'oto@sparkboats.eu', origin = 'https://sparkboats.vercel.app', hdr = '1' } = {}) =>
  ({ method, url, body, headers: { host: 'sparkboats.vercel.app', origin, 'x-spark-admin': hdr, cookie: email ? await sess(email) : '' } });

// 1. generator gives exactly the committed files (same as the old Python script)
const out = B.build(rd, '2026-01-01');
for (const [f, s] of Object.entries(out)) if (f !== 'sitemap.xml') ok(s === rd(f), 'generated equals repo: ' + f);

// 2. list + apply
const html = rd('index.html'), items = C.listTexts(html);
ok(items.length > 100 && items.every((it, i) => it.n === i), 'listTexts');
const it = items.find(i => i.tag === 'h2');
const edited = C.applyTexts(html, [{ n: it.n, old: { en: it.en, lv: it.lv }, en: 'New "EN" & <heading>', lv: 'Jauns LV' }]);
const back = C.listTexts(edited)[it.n];
ok(back.en === 'New "EN" & <heading>' && back.lv === 'Jauns LV', 'applied + escaped');
ok(edited.includes('&gt;</h2>') || edited.includes('New &quot;EN&quot; &amp; &lt;heading&gt;<'), 'visible text follows data-en');
ok(edited.length - html.length < 200 && C.listTexts(edited).length === items.length, 'nothing else changed');
assert.throws(() => C.applyTexts(html, [{ n: it.n, old: { en: 'stale', lv: it.lv }, en: 'a', lv: 'b' }]), e => e.code === 'conflict'); n++;
assert.throws(() => C.applyTexts(html, [{ n: it.n, old: { en: it.en, lv: it.lv }, en: ' ', lv: 'b' }]), e => e.code === 'bad_text'); n++;
const lv = B.build(f => f === 'index.html' ? edited : rd(f), '2026-01-01')['lv/index.html'];
ok(lv.includes('>Jauns LV</h2>'), 'LV page shows new LV text');

// 3. API: auth and checks
let gh = fakeGh(), r = mkres();
await content(await req('GET', { url: '/api/content?page=index.html', email: null }), r, { gh }); ok(r.code === 401, 'GET needs session');
r = mkres(); await content(await req('GET', { url: '/api/content?page=index.html' }), r, { gh });
ok(r.code === 200 && r.body.head === 'h1' && r.body.items.length && !r.body.items.some(i => i.tag === 'title'), 'GET items');
const body = { head: 'h1', page: 'index.html', edits: [{ n: it.n, old: { en: it.en, lv: it.lv }, en: 'X', lv: 'Y' }] };
r = mkres(); await content(await req('POST', { body, origin: 'https://evil.example' }), r, { gh }); ok(r.code === 403, 'other origin');
r = mkres(); await content(await req('POST', { body, hdr: null }), r, { gh }); ok(r.code === 403, 'no header');
r = mkres(); await content(await req('POST', { body, email: 'sales@sparkboats.eu' }), r, { gh }); ok(r.code === 403 && r.body.error === 'role', 'viewer cannot edit');
r = mkres(); await content(await req('POST', { body: { ...body, page: '../vercel.json' } }), r, { gh }); ok(r.code === 400, 'only source pages');
r = mkres(); await content(await req('POST', { body: { ...body, edits: [{ ...body.edits[0], n: 0 }] } }), r, { gh }); ok(r.code === 400, 'title not editable here');
r = mkres(); await content(await req('POST', { body }), r, { gh });
const cm = gh.commits[0];
ok(r.code === 200 && r.body.head === 'h2' && cm.user.email === 'oto@sparkboats.eu', 'POST saves one commit');
ok(cm.files['lv/index.html'].includes('>Y</h2>') && cm.files['index.html'].includes('data-en="X"') && cm.files['sitemap.xml'], 'commit has source + LV + sitemap');
r = mkres(); await content(await req('POST', { body }), r, { gh }); ok(r.code === 409, 'stale head -> conflict');

// 4. media
ok(media.newName('media/st330-hero-1600.webp', new Date('2026-12-21T13:45:00Z')) === 'media/st330-hero-1600-r2612211345.webp', 'new name');
ok(media.newName('media/a-r2612211345.webp', new Date('2027-01-02T03:04:00Z')) === 'media/a-r2701020304.webp', 'renamed again');
const webp = Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WEBPVP8 ')]).toString('base64');
gh = fakeGh(); r = mkres(); await media.default(await req('GET', { url: '/api/media' }), r, { gh });
ok(r.code === 200 && r.body.files.find(f => f.path === 'media/st330-quay.webp'), 'media list');
const used = r.body.files.find(f => f.used.includes('index.html'));
r = mkres(); await media.default(await req('POST', { url: '/api/media', body: { head: 'h1', replace: [{ old: used.path, base64: Buffer.from('nope').toString('base64') }] } }), r, { gh });
ok(r.code === 400, 'not a real picture');
r = mkres(); await media.default(await req('POST', { url: '/api/media', body: { head: 'h1', replace: [{ old: '../api/x.webp', base64: webp }] } }), r, { gh }); ok(r.code === 400, 'path outside media');
const pic = used.path.endsWith('.webp') ? used.path : r.body;
r = mkres(); await media.default(await req('POST', { url: '/api/media', body: { head: 'h1', replace: [{ old: pic, base64: webp }] } }), r, { gh });
const mc = gh.commits[0], nn = r.body.done[0].new;
ok(r.code === 200 && mc.files[nn] && !mc.files['index.html'].includes(pic) && mc.files['index.html'].includes(nn) && mc.files['lv/index.html'].includes('/' + nn), 'picture replaced in source + LV');
// 5. shared menu/footer: one edit reaches every page
{
  const gh = fakeGh(); let r = mkres();
  await content(await req('GET', { url: '/api/content?page=shared' }), r, { gh });
  const sh = r.body.items; ok(r.code === 200 && sh.length && sh.every(i => C.SHARED.includes(i.area)), 'shared list');
  r = mkres(); await content(await req('GET', { url: '/api/content?page=index.html' }), r, { gh });
  ok(!r.body.items.some(i => C.SHARED.includes(i.area)), 'page list has no menu/footer');
  const f = sh.find(i => i.area === 'footer.sf');
  r = mkres(); await content(await req('POST', { body: { head: 'h1', page: 'shared', edits: [{ n: f.n, old: { en: f.en, lv: f.lv }, en: 'Foot EN', lv: 'Kāja LV' }] } }), r, { gh });
  const fl = gh.commits[0].files;
  ok(r.code === 200 && ['index.html', 'st-series.html', 'explore.html', 'about.html', 'st270.html'].every(p => fl[p].includes('data-en="Foot EN"')) && fl['lv/about.html'].includes('>Kāja LV<'), 'shared edit on all pages');
  r = mkres(); await content(await req('POST', { body: { head: 'h2', page: 'shared', edits: [{ n: it.n, old: { en: it.en, lv: it.lv }, en: 'a', lv: 'b' }] } }), r, { gh });
  ok(r.code === 400, 'page item not accepted as shared');
}
// 6. GitHub client: draft branch life cycle against a fake GitHub API
{
  const G = await import(new URL('api/_lib/github.js', F));
  const refs = { main: 'm1' }; const calls = []; let ahead = 0;
  const fetchImpl = async (url, opt = {}) => {
    const u = new URL(url), p = u.pathname, m = opt.method || 'GET', b = opt.body ? JSON.parse(opt.body) : null; calls.push(m + ' ' + p);
    const J = (s, j) => ({ ok: s < 300, status: s, json: async () => j, text: async () => JSON.stringify(j) });
    let x;
    if ((x = p.match(/git\/ref\/heads\/(.+)$/)) && m === 'GET') return refs[x[1]] ? J(200, { object: { sha: refs[x[1]] } }) : J(404, {});
    if (p.endsWith('/git/refs') && m === 'POST') { refs[b.ref.replace('refs/heads/', '')] = b.sha; return J(201, {}); }
    if ((x = p.match(/git\/refs\/heads\/(.+)$/)) && m === 'PATCH') { if (!b.force && refs[x[1]] !== 'parentOK' && b.sha === 'stale') return J(422, {}); refs[x[1]] = b.sha; return J(200, {}); }
    if (p.includes('/compare/')) return J(200, { ahead_by: ahead, behind_by: refs.main !== refs['cms-draft'] ? 1 : 0, files: ahead ? [{ filename: 'frontend/index.html' }, { filename: 'frontend/lv/index.html' }] : [] });
    if (p.includes('/merges')) { refs.main = 'merged'; ahead = 0; return J(201, { sha: 'merged' }); }
    if (p.includes('/git/commits/')) return J(200, { tree: { sha: 't0' } });
    if (p.endsWith('/git/blobs')) return J(201, { sha: 'b' });
    if (p.endsWith('/git/trees')) return J(201, { sha: 't1' });
    if (p.endsWith('/git/commits')) return J(201, { sha: 'c1' });
    return J(500, {});
  };
  const gh = G.client({ token: 't', repo: 'o/r', branch: 'cms-draft', base: 'main' }, fetchImpl);
  ok(await gh.head() === 'm1' && refs['cms-draft'] === 'm1', 'draft created from main');
  ok(await gh.commit({ 'index.html': 'x' }, 'msg', { email: 'a@b' }, 'm1') === 'c1' && refs['cms-draft'] === 'c1', 'commit moves draft');
  ahead = 1; ok((await gh.pending()).files.length === 2, 'pending lists files');
  ok(await gh.publish('pub') === 'merged', 'publish merges');
  ok(await gh.head() === 'merged' && refs['cms-draft'] === 'merged', 'after publish draft restarts from main');
  const pub = (await import(new URL('api/publish.js', F))).default;
  let r = mkres(); await pub(await req('POST', { url: '/api/publish', email: 'sales@sparkboats.eu' }), r, { gh }); ok(r.code === 403, 'viewer cannot publish');
  // two loads at once after main moved: the slower move is refused by GitHub, but the draft is already right
  refs.main = 'm2'; let refuse = true; const f2 = async (url, opt = {}) => {
    if ((opt.method === 'PATCH' || opt.method === 'POST' && url.endsWith('/git/refs')) && refuse) { refuse = false; const out = await fetchImpl(url, opt); return { ...out, ok: false, status: 422 }; }
    return fetchImpl(url, opt); };
  const gh2 = G.client({ token: 't', repo: 'o/r', branch: 'cms-draft', base: 'main' }, f2);
  ok(await gh2.head() === 'm2', 'refused move is fine when the draft is already moved');
  refs.main = 'm3'; refuse = true; const f3 = async (url, opt = {}) => (opt.method === 'PATCH' && refuse) ? (refuse = false, { ok: false, status: 422, json: async () => ({}) }) : fetchImpl(url, opt);
  let err; try { await G.client({ token: 't', repo: 'o/r', branch: 'cms-draft', base: 'main' }, f3).head(); } catch (e) { err = e; } ok(err && err.status === 422, 'refused move that did not happen still fails');
  delete refs['cms-draft']; refuse = true; ok(await gh2.head() === 'm3', 'refused create is fine when the branch exists');
  // drafts list and discard
  ahead = 1; const fc = async (url, opt = {}) => url.includes('/compare/') ? { ok: true, status: 200, json: async () => ({ ahead_by: 1, behind_by: 0, files: [], commits: [{ sha: 'a', commit: { message: 'Admin: 1 text(s) on index.html', author: { email: 'oto@sparkboats.eu', date: '2026-12-23T09:00:00Z' } } }] }) } : fetchImpl(url, opt);
  const gh3 = G.client({ token: 't', repo: 'o/r', branch: 'cms-draft', base: 'main' }, fc);
  r = mkres(); await pub(await req('GET', { url: '/api/publish' }), r, { gh: gh3 }); ok(r.code === 200 && r.body.commits[0].by === 'oto@sparkboats.eu' && r.body.commits[0].message.includes('index.html'), 'GET lists drafts');
  r = mkres(); await pub(await req('DELETE', { url: '/api/publish', email: 'sales@sparkboats.eu' }), r, { gh: gh3 }); ok(r.code === 403, 'viewer cannot discard');
  r = mkres(); await pub(await req('DELETE', { url: '/api/publish', hdr: null }), r, { gh: gh3 }); ok(r.code === 403, 'discard needs the admin header');
  refs['cms-draft'] = 'c9'; r = mkres(); await pub(await req('DELETE', { url: '/api/publish' }), r, { gh: gh3 }); ok(r.code === 200 && refs['cms-draft'] === refs.main, 'discard moves draft back to live');
}
// 7. draft preview
{
  const pv = (await import(new URL('api/preview.js', F))).default; const gh = fakeGh();
  let r = mkres(); r.send = b => (r.body = b, r);
  await pv(await req('GET', { url: '/api/preview?page=lv/index.html' }), r, { gh });
  ok(r.code === 200 && r.body.includes('<base href="/">') && r.h['x-robots-tag'] === 'noindex, nofollow' && r.h['x-frame-options'] === 'SAMEORIGIN', 'preview: draft page, noindex, frame only by /admin');
  r = mkres(); await pv(await req('GET', { url: '/api/preview?page=../vercel.json' }), r, { gh }); ok(r.code === 400, 'preview: only site pages');
  r = mkres(); await pv(await req('GET', { url: '/api/preview?page=index.html', email: null }), r, { gh }); ok(r.code === 401, 'preview: needs session');
}
// 8. one entrance: where to go after Google sign-in (CRM address only after sign-in)
{
  const login = (await import(new URL('api/auth/login.js', F))).default, go = login;
  Object.assign(process.env, { GOOGLE_CLIENT_ID: 'cid' });
  const lr = mkres(); lr.redirect = (c, u) => (lr.code = c, lr.loc = u, lr);
  await login({ url: '/api/auth/login?to=brand', headers: { host: 'sparkboats.vercel.app' } }, lr);
  const st = await S.verify(decodeURIComponent(lr.h['set-cookie'].split(';')[0].split('=').slice(1).join('=')), SECRET);
  ok(st.to === 'brand', 'login keeps the chosen place');
  const lr2 = mkres(); lr2.redirect = (c, u) => (lr2.code = c, lr2.loc = u, lr2);
  await login({ url: '/api/auth/login?to=https://evil', headers: { host: 'x' } }, lr2);
  ok((await S.verify(decodeURIComponent(lr2.h['set-cookie'].split(';')[0].split('=').slice(1).join('=')), SECRET)).to === 'site', 'unknown place -> site');
  const run = async (to, email) => { const r = mkres(); r.redirect = (c, u) => (r.code = c, r.loc = u, r); await go(await req('GET', { url: '/api/auth/login?to=' + to, email }), r); return r.loc; };
  ok((await run('site', null)).startsWith('https://accounts.google.com/') && await run('crm', null) === '/admin-login?e=nocrm', 'signed out: Google, CRM own login');
  ok(await run('crm') === '/admin-login?e=nocrm', 'CRM not set');
  process.env.CRM_URL = 'https://pool-x.trycloudflare.com';
  ok(await run('crm') === 'https://pool-x.trycloudflare.com/login' && await run('site') === '/admin' && (await run('brand')).startsWith('https://claude.ai/artifact/'), 'signed in: straight to the place');
  ok(await run('crm', null) === 'https://pool-x.trycloudflare.com/login', 'CRM login without Google');
  ok(!fs.readFileSync(new URL('admin-login.html', F), 'utf8').includes('trycloudflare'), 'no CRM address in the public page');
  delete process.env.CRM_URL;
}
console.log('passed', n);
{ // 9. start screen: only after sign-in, gives no addresses
  const home = (await import(new URL('api/auth/me.js', F))).default;
  process.env.CRM_URL = 'https://pool-x.trycloudflare.com';
  const res = () => { const r = { c: 0, b: null, h: {} }; r.status = c => (r.c = c, r); r.json = b => (r.b = b, r); r.setHeader = (k, v) => r.h[k] = v; r.end = () => r; return r; };
  let r = res(); await home({ headers: {}, url: '/api/home' }, r);
  ok(r.c === 401, 'home needs sign-in');
  const s = await (await import(new URL('api/_lib/session.js', F))).sign({ email: 'oto@sparkboats.eu', name: 'Oto', exp: Date.now() + 1e6 }, process.env.SESSION_SECRET);
  r = res(); await home({ headers: { cookie: '__Host-spark_admin=' + encodeURIComponent(s) }, url: '/api/home' }, r);
  ok(r.c === 200 && r.b.status.crm === true && !JSON.stringify(r.b).includes('trycloudflare'), 'home shows status, no address');
  const idx = fs.readFileSync(new URL('admin/index.html', F), 'utf8');
  ok(idx.includes('/api/auth/login?to=brand') && !idx.includes('to=crm') && !idx.includes('trycloudflare'), 'start screen links via login');
  console.log('start screen ok');
}
