// Tests for /admin sign-in (api/_lib/session.js, api/auth/*, middleware.js). Run: node tools/admin-auth.test.mjs
import assert from 'node:assert/strict';
const F=new URL('../frontend/', import.meta.url).href;
const S=await import(F+'api/_lib/session.js');
const login=(await import(F+'api/auth/login.js')).default;
const cb=await import(F+'api/auth/callback.js');
const me=(await import(F+'api/auth/me.js')).default;
const mw=(await import(F+'middleware.js')).default;
const SECRET='x'.repeat(48);
Object.assign(process.env,{SESSION_SECRET:SECRET,GOOGLE_CLIENT_ID:'cid.apps',GOOGLE_CLIENT_SECRET:'sec',ADMIN_EMAILS:'sales@sparkboats.eu, Oto@sparkboats.eu,vadims@sparkboats.eu:editor'});
const mkres=()=>{const r={h:{},code:200};r.setHeader=(k,v)=>r.h[k.toLowerCase()]=v;r.status=c=>(r.code=c,r);r.send=b=>(r.body=b,r);r.json=b=>(r.body=b,r);r.redirect=(c,u)=>(r.code=c,r.loc=u,r);return r};
let n=0;const ok=(c,m)=>{assert.ok(c,m);n++};
// sign/verify
const t=await S.sign({email:'a',exp:Date.now()+1e5},SECRET);
ok(await S.verify(t,SECRET),'roundtrip');
{const i=t.lastIndexOf('.')+1;ok(!(await S.verify(t.slice(0,i)+(t[i]==='A'?'B':'A')+t.slice(i+1),SECRET)),'tampered mac')}
ok(!(await S.verify(t,'y'.repeat(48))),'wrong secret');
ok(!(await S.verify(await S.sign({exp:Date.now()-1},SECRET),SECRET)),'expired');
ok(!(await S.verify('garbage',SECRET))&&!(await S.verify(null,SECRET)),'garbage');
const al=S.allowList(process.env.ADMIN_EMAILS);
ok(al.get('oto@sparkboats.eu')==='admin'&&al.get('vadims@sparkboats.eu')==='editor'&&al.size===3,'allowlist');
// login
const lr=mkres();await login({headers:{host:'sparkboats.vercel.app'}},lr);
const u=new URL(lr.loc);ok(lr.code===302&&u.host==='accounts.google.com','login redirect');
ok(u.searchParams.get('redirect_uri')==='https://sparkboats.vercel.app/api/auth/callback'&&u.searchParams.get('hd')==='sparkboats.eu','redirect_uri');
const stCookie=lr.h['set-cookie'];ok(stCookie.startsWith('__Host-spark_oauth=')&&/HttpOnly; Secure; SameSite=Lax/.test(stCookie),'state cookie flags');
const stVal=decodeURIComponent(stCookie.split(';')[0].split('=').slice(1).join('='));
const st=await S.verify(stVal,SECRET);
// callback helper
const idt=claims=>'h.'+Buffer.from(JSON.stringify(claims)).toString('base64url')+'.s';
const good={iss:'https://accounts.google.com',aud:'cid.apps',exp:Date.now()/1000+300,nonce:st.nonce,email:'Oto@sparkboats.eu',email_verified:true,hd:'sparkboats.eu',name:'Oto'};
const run=async(claims,{state=st.state,cookie=stVal,ok:okResp=true}={})=>{const r=mkres();await cb.default({url:`/api/auth/callback?code=c1&state=${state}`,headers:{host:'sparkboats.vercel.app',cookie:'__Host-spark_oauth='+encodeURIComponent(cookie)}},r,async(url,opt)=>{assert.equal(url,'https://oauth2.googleapis.com/token');assert.match(String(opt.body),/client_secret=sec/);return{ok:okResp,json:async()=>({id_token:idt(claims)})}});return r};
let r=await run(good);ok(r.loc==='/admin'&&Array.isArray(r.h['set-cookie'])&&r.h['set-cookie'][1].startsWith('__Host-spark_admin='),'callback success');
const sess=decodeURIComponent(r.h['set-cookie'][1].split(';')[0].split('=').slice(1).join('='));
ok((await run(good,{state:'bad'})).loc.endsWith('e=state'),'bad state');
ok((await run(good,{cookie:''})).loc.endsWith('e=state'),'no state cookie');
ok((await run({...good,email:'x@sparkboats.eu'})).loc.endsWith('e=denied'),'not on list');
ok((await run({...good,hd:undefined,email:'oto@gmail.com'})).loc.endsWith('e=domain'),'gmail');
ok((await run({...good,nonce:'zz'})).loc.endsWith('e=token'),'nonce');
ok((await run({...good,aud:'other'})).loc.endsWith('e=token'),'aud');
ok((await run({...good,exp:1})).loc.endsWith('e=token'),'exp');
ok((await run({...good,email_verified:false})).loc.endsWith('e=email'),'unverified');
ok((await run(good,{ok:false})).loc.endsWith('e=google'),'google error');
// me
const mr=mkres();await me({headers:{cookie:'__Host-spark_admin='+encodeURIComponent(sess)}},mr);ok(mr.code===200&&mr.body.email==='oto@sparkboats.eu'&&mr.body.role==='admin','me');
const mr2=mkres();await me({headers:{}},mr2);ok(mr2.code===401,'me 401');
// middleware
const req=c=>new Request('https://sparkboats.vercel.app/admin/',{headers:c?{cookie:'__Host-spark_admin='+encodeURIComponent(c)}:{}});
ok((await mw(req(sess)))===undefined,'mw pass');
const red=await mw(req(null));ok(red.status===302&&red.headers.get('location')==='https://sparkboats.vercel.app/admin-login','mw redirect');
ok((await mw(req(sess.slice(0,-2)+'xx'))).status===302,'mw forged');
const forged=await S.sign({email:'oto@sparkboats.eu',exp:Date.now()+1e6},'z'.repeat(48));ok((await mw(req(forged))).status===302,'mw other secret');
process.env.ADMIN_EMAILS='sales@sparkboats.eu';ok((await mw(req(sess))).status===302,'mw removed from list');
process.env.SESSION_SECRET='';ok((await mw(req(sess))).status===302,'mw no secret -> closed');
console.log('passed',n);
