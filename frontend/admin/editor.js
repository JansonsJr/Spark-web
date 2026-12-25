'use strict';
// /admin editors: Lapas (texts EN/LV) and Mediji (pictures). Saves go to the draft branch through
// /api/content and /api/media; nothing reaches the live site until it is published.
(()=>{
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const PAGES=[['index.html','Sākumlapa'],['st-series.html','ST sērija'],['about.html','Par mums'],['shared','Izvēlne un kājene']];
const PAGE_NAME={...Object.fromEntries(PAGES),'explore.html':'Konfigurators'};
// Konfigurators: its texts live in the page script and come with the CRM catalogue (phase 3).
const ERR={no_token:'Saglabāšana vēl nav pieslēgta: serverim trūkst GitHub atslēgas.',conflict:'Kamēr labojāt, kāds cits saglabāja izmaiņas. Ielādējiet no jauna un atkārtojiet.',
  role:'Jūsu lomai nav tiesību labot.',bad_text:'Teksts nedrīkst būt tukšs, saturēt jaunu rindu vai būt garāks par 2000 zīmēm.',bad_file:'Fails nav derīgs.',format:'Šī pārlūkprogramma nevar izveidot WebP attēlu. Mēģiniet Chrome vai Edge datorā.',
  too_big:'Fails ir par lielu: līdz 3 MB no ierīces, video no Zīmola līdz 25 MB.',locked:'Šo moduli nevar paslēpt.',
  no_brand:'Izvēle no Zīmola vēl nav pieslēgta. Pagaidām augšupielādējiet no ierīces.',brand:'Zīmols neatbildēja. Mēģiniet vēlreiz.',not_used:'Šis attēls lapās netiek izmantots.',github:'GitHub neatbildēja. Mēģiniet vēlreiz.',
  github_auth:'GitHub atslēga nav derīga.',signed_out:'Sesija beigusies. Ienāciet vēlreiz.',bad_origin:'Pieprasījums noraidīts.',bad_request:'Nepareizs pieprasījums.'};
const msg=e=>ERR[e]||('Kļūda: '+e);
async function api(path,body){
  const r=await fetch(path,body?{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json','X-Spark-Admin':'1'},body:JSON.stringify(body)}:{credentials:'same-origin'});
  const j=await r.json().catch(()=>({error:'github'}));
  if(r.status===401)location.href='/admin-login';
  if(!r.ok)throw j.error||'github';
  return j;
}
const AREA={'nav.sh-nav':'Galvenā izvēlne','nav.tb':'Augšējā josla','nav.lp-bar':'Apakšējā josla (nākamie soļi)','footer.sf':'Kājene','head':'Lapas sākums',
  'section#top':'Pirmais ekrāns','section#everyday':'Ikdienā (video)','section#benefits':'Priekšrocības','section#peek':'Ieskats','section#stock':'Pieejamās laivas',
  'section.lp-ask':'Pieprasījums','section#questions':'Jautājumi','section#model':'Modelis','section#specifications':'Specifikācija','section.en':'Izvēlies savu ST330',
  'section#model270':'ST270','section.ab-hero':'Pirmais ekrāns','section.ab-facts':'Fakti','section.ab-story':'Stāsts','section#contact':'Kontakti','section#faq':'Biežāk uzdotie jautājumi'};
const areaName=a=>AREA[a]||a.replace(/^section[#.]?/,'Sadaļa ');
const KIND={h1:'Virsraksts',h2:'Virsraksts',h3:'Apakšvirsraksts',h4:'Apakšvirsraksts',p:'Teksts',a:'Saite',button:'Poga',summary:'Jautājums',option:'Izvēle',dt:'Nosaukums',dd:'Vērtība',li:'Punkts',small:'Paraksts',b:'Izcelts',em:'Izcelts',span:'Teksts'};

// ---------- Lapas ----------
const want=new URLSearchParams(location.search).get('p');
let LP={page:PAGES.some(([f])=>f===want)?want:'index.html',data:null,edits:new Map(),q:'',onlyLv:false};
function lapas(el){
  el.innerHTML=`<div class="bar" style="margin-bottom:16px"><nav class="seg w" aria-label="Skats"><a href="/admin/labot?p=${LP.page==='shared'?'index.html':LP.page}">Lapā</a><a href="/admin/labot?v=mod&p=${LP.page==='shared'?'index.html':LP.page}">Moduļi</a><a aria-current="page">Saraksts</a></nav></div>
  <div class="tabs" role="tablist">${PAGES.map(([f,t])=>`<button type="button" role="tab" data-p="${f}" aria-selected="${f===LP.page}">${t}</button>`).join('')}</div>
  <div class="card"><div class="tools"><div class="bar"><input type="text" id="lpQ" placeholder="Meklēt tekstu" value="${esc(LP.q)}" aria-label="Meklēt tekstu">
  <label class="sw-l"><span class="switch"><input type="checkbox" id="lpLv" ${LP.onlyLv?'checked':''}><span></span></span>Tikai bez LV tulkojuma</label></div>
  <div class="bar"><span class="note" id="lpCount"></span><button class="btn" type="button" id="lpUndo" hidden>Atcelt</button><button class="btn primary" type="button" id="lpSave" data-main disabled>Saglabāt melnrakstu</button></div></div>
  <p class="note" id="lpMsg" role="status" style="margin:10px 0 0">${LP.page==='shared'?'Izvēlne, augšējā josla un kājene ir visās lapās: šeit labotais mainās visur. ':''}Saglabātais nonāk melnrakstā. Vietnē tas parādās tikai pēc publicēšanas. LV lapas ģenerējas pašas.</p></div>
  <div class="lp-wrap"><div id="lpList"><p class="note">Ielādē…</p></div>
  <aside class="pv card" aria-label="Priekšskatījums"><div class="tools"><div class="tabs sm" role="group" aria-label="Valoda">${['en','lv'].map(l=>`<button type="button" data-pl="${l}" aria-pressed="${PV.lang===l}">${l.toUpperCase()}</button>`).join('')}</div>
   <div class="tabs sm" role="group" aria-label="Ekrāns">${[['d','Dators'],['m','Telefons']].map(([k,t])=>`<button type="button" data-pd="${k}" aria-pressed="${PV.dev===k}">${t}</button>`).join('')}</div></div>
   <p class="note" id="pvNote" style="margin:6px 0">Ielādē…</p><div class="pv-box" id="pvBox"><iframe id="pvFrame" title="Lapas priekšskatījums" tabindex="-1"></iframe></div></aside></div>`;
  el.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{if(LP.edits.size&&!confirm('Nesaglabātās izmaiņas pazudīs. Turpināt?'))return;LP.page=b.dataset.p;LP.data=null;LP.edits.clear();lapas(el)});
  el.querySelector('#lpQ').oninput=e=>{LP.q=e.target.value;list(el)};
  el.querySelector('#lpLv').onchange=e=>{LP.onlyLv=e.target.checked;list(el)};
  el.querySelector('#lpUndo').onclick=()=>{LP.edits.clear();list(el)};
  el.querySelectorAll('[data-pl]').forEach(b=>b.onclick=()=>{PV.lang=b.dataset.pl;el.querySelectorAll('[data-pl]').forEach(x=>x.setAttribute('aria-pressed',x===b));loadPreview(el)});
  el.querySelectorAll('[data-pd]').forEach(b=>b.onclick=()=>{PV.dev=b.dataset.pd;el.querySelectorAll('[data-pd]').forEach(x=>x.setAttribute('aria-pressed',x===b));fit(el)});
  if(LP.data&&LP.data.page===LP.page){list(el);return loadPreview(el)}
  api('/api/content?page='+LP.page).then(d=>{LP.data=d;list(el);loadPreview(el)}).catch(e=>{el.querySelector('#lpList').innerHTML=`<div class="card"><span class="tag bad">kļūda</span> ${esc(msg(e))}</div>`});
}
function list(el){
  const box=el.querySelector('#lpList');if(!LP.data){return}
  const q=LP.q.trim().toLowerCase();
  const items=LP.data.items.filter(i=>(!q||(i.en+' '+i.lv).toLowerCase().includes(q))&&(!LP.onlyLv||!i.lv.trim()||i.lv===i.en));
  const groups=new Map();for(const i of items){if(!groups.has(i.area))groups.set(i.area,[]);groups.get(i.area).push(i)}
  box.innerHTML=items.length?[...groups].map(([a,is])=>`<details class="card" ${q||LP.onlyLv||innerWidth>900?'open':''}><summary>${esc(areaName(a))} <span class="note">${is.length}</span></summary><div class="tx th note"><span></span><span>EN</span><span>LV</span></div>${is.map(i=>{const e=LP.edits.get(i.n)||i;
    return `<div class="tx${LP.edits.has(i.n)?' ch':''}" data-n="${i.n}"><span class="note">${esc(KIND[i.tag]||'Teksts')}</span><input type="text" data-k="en" value="${esc(e.en)}" aria-label="EN teksts"><input type="text" data-k="lv" value="${esc(e.lv)}" aria-label="LV teksts"></div>`}).join('')}</details>`).join(''):'<div class="card"><p class="note" style="margin:0">Nekas neatbilst.</p></div>';
  box.querySelectorAll('.tx input').forEach(inp=>inp.oninput=()=>{const row=inp.closest('.tx'),n=+row.dataset.n,it=LP.data.items.find(x=>x.n===n);
    const en=row.querySelector('[data-k=en]').value,lv=row.querySelector('[data-k=lv]').value;
    if(en===it.en&&lv===it.lv)LP.edits.delete(n);else LP.edits.set(n,{en,lv});row.classList.toggle('ch',LP.edits.has(n));count(el);paint(n,en,lv)});
  box.querySelectorAll('.tx input').forEach(inp=>inp.onfocus=()=>mark(+inp.closest('.tx').dataset.n));
  count(el);
}
addEventListener('spark:drafts',()=>{const el=document.querySelector('#main');if(el?.querySelector('#lpSave'))count(el)});
function count(el){const k=LP.edits.size;el.querySelector('#lpCount').textContent=k?`${k} ${k===1?'izmaiņa':'izmaiņas'}`:'';el.querySelector('#lpUndo').hidden=!k;SHELL.mainBtn(el.querySelector('#lpSave'),k,()=>save(el));window.SPARK_ADMIN?.dirty(k>0)}
async function save(el){
  const m=el.querySelector('#lpMsg'),b=el.querySelector('#lpSave');
  const edits=[...LP.edits].map(([n,v])=>{const it=LP.data.items.find(x=>x.n===n);return{n,old:{en:it.en,lv:it.lv},en:v.en,lv:v.lv}});
  if(edits.some(e=>!e.en.trim()||!e.lv.trim())){m.textContent=ERR.bad_text;return}
  b.disabled=true;m.textContent='Saglabā…';
  try{await api('/api/content',{head:LP.data.head,page:LP.page,edits});LP.edits.clear();LP.data=await api('/api/content?page='+LP.page);list(el);loadPreview(el);m.innerHTML='<span class="tag ok">saglabāts</span> Izmaiņas ir melnrakstā.';window.SPARK_ADMIN?.saved()}
  catch(e){m.innerHTML=`<span class="tag bad">nav saglabāts</span> ${esc(msg(e))}`;b.disabled=false}
}

// ---------- Priekšskatījums ----------
// The real page in a frame inside /admin. Typing changes it at once; nothing is saved or published by that.
// Source: the saved draft (/api/preview, needs the GitHub key) or, without it, the live page.
let PV={lang:'en',dev:'d',els:new Map(),src:''};
const pageFile=()=>LP.page==='shared'?'index.html':LP.page;
async function loadPreview(el){
  const f=(PV.lang==='lv'?'lv/':'')+pageFile(),fr=el.querySelector('#pvFrame'),note=el.querySelector('#pvNote');if(!fr||innerWidth<=900)return; // no preview on a phone: the "Lapā" view is one
  let src='/api/preview?page='+encodeURIComponent(f),draft=true;
  try{const r=await fetch(src,{method:'GET',credentials:'same-origin'});if(!r.ok)throw 0}catch{draft=false;src='/'+f.replace(/index\.html$/,'').replace(/\.html$/,'')}
  PV.src=src;note.textContent=draft?'Melnraksts ar jūsu nesaglabātajām izmaiņām. Vietne nemainās.':'Vietnes lapa ar jūsu nesaglabātajām izmaiņām. Vietne nemainās.';
  fr.onload=()=>wire(el);fr.src=src;fit(el);
}
function fit(el){const box=el.querySelector('#pvBox'),fr=el.querySelector('#pvFrame');if(!box||!fr)return;
  const W=PV.dev==='m'?390:1440,H=PV.dev==='m'?844:900,k=Math.min(1,box.clientWidth/W);
  fr.style.width=W+'px';fr.style.height=H+'px';fr.style.transform=`scale(${k})`;box.style.height=Math.round(H*k)+'px'}
function wire(el){
  const fr=el.querySelector('#pvFrame');let d;try{d=fr.contentDocument}catch{return}if(!d||!LP.data)return;
  const st=d.createElement('style');st.textContent='[data-en][data-lv]{cursor:pointer}[data-en][data-lv]:hover{outline:2px dashed #1770FF;outline-offset:2px}.spark-pv-on{outline:2px solid #1770FF!important;outline-offset:2px}';d.head.appendChild(st);
  // item n -> element: same original EN+LV pair, same position among equal pairs
  PV.els=new Map();const pool=new Map();
  d.querySelectorAll('[data-en][data-lv]').forEach(x=>{const k=x.dataset.en+'\u0000'+x.dataset.lv;if(!pool.has(k))pool.set(k,[]);pool.get(k).push(x)});
  const used=new Map();
  for(const it of LP.data.items){const k=it.en+'\u0000'+it.lv,i=used.get(k)||0;used.set(k,i+1);const x=pool.get(k)?.[i];if(x)PV.els.set(it.n,x)}
  for(const [n,v] of LP.edits)paint(n,v.en,v.lv);
  // click on a text in the page -> its field in the list
  d.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();const x=e.target.closest&&e.target.closest('[data-en][data-lv]');if(!x)return;
    const n=[...PV.els].find(([,y])=>y===x)?.[0];if(n===undefined)return;
    let row=el.querySelector(`.tx[data-n="${n}"]`);
    if(!row){LP.q='';LP.onlyLv=false;el.querySelector('#lpQ').value='';el.querySelector('#lpLv').checked=false;list(el);row=el.querySelector(`.tx[data-n="${n}"]`)}
    if(row){row.closest('details').open=true;row.scrollIntoView({block:'center',behavior:'smooth'});row.querySelector(`[data-k=${PV.lang}]`).focus({preventScroll:true})}},true);
  d.addEventListener('submit',e=>e.preventDefault(),true);
}
function paint(n,en,lv){const x=PV.els.get(n);if(!x)return;x.dataset.en=en;x.dataset.lv=lv;x.textContent=PV.lang==='lv'?lv:en}
function mark(n){for(const x of PV.els.values())x.classList.remove('spark-pv-on');const x=PV.els.get(n);if(x){x.classList.add('spark-pv-on');const w=x.ownerDocument.defaultView,r=x.getBoundingClientRect();w.scrollTo({top:Math.max(0,r.top+w.scrollY-w.innerHeight/3)})}}
addEventListener('resize',()=>{const m=document.querySelector('#main');if(m&&m.querySelector('#pvBox'))fit(m)});

// ---------- Mediji ----------
let MD={data:null,all:false,q:''};
const groupKey=p=>p.replace(/^media\//,'').replace(/-r\d{10}(?=\.)/,'').replace(/-(m?\d{3,4})(?=\.)/,'').replace(/\.[a-z]+$/i,'');
function mediji(el){
  el.innerHTML=`<div class="card"><div class="tools"><div class="bar"><input type="text" id="mdQ" placeholder="Meklēt failu" value="${esc(MD.q)}" aria-label="Meklēt failu">
  <label class="sw-l"><span class="switch"><input type="checkbox" id="mdAll" ${MD.all?'checked':''}><span></span></span>Rādīt arī neizmantotos</label></div></div>
  <p class="note" id="mdMsg" role="status" style="margin:10px 0 0">Aizstājot attēlu, jaunais tiek apgriezts katram izmēram (dators, telefons) un saglabāts ar jaunu nosaukumu, lai vecā kešatmiņa netraucē. Video maina lapā: Lapas > Lapā, uzspiežot uz video.</p></div>
  <div class="mgrid" id="mdList"><p class="note">Ielādē…</p></div>`;
  el.querySelector('#mdQ').oninput=e=>{MD.q=e.target.value;grid(el)};
  el.querySelector('#mdAll').onchange=e=>{MD.all=e.target.checked;grid(el)};
  api('/api/media').then(d=>{MD.data=d;grid(el)}).catch(e=>{el.querySelector('#mdList').innerHTML=`<div class="card"><span class="tag bad">kļūda</span> ${esc(msg(e))}</div>`});
}
function grid(el){
  if(!MD.data)return;const q=MD.q.trim().toLowerCase(),g=new Map();
  for(const f of MD.data.files){if(!MD.all&&!f.used.length)continue;if(q&&!f.path.toLowerCase().includes(q))continue;const k=groupKey(f.path);if(!g.has(k))g.set(k,[]);g.get(k).push(f)}
  const box=el.querySelector('#mdList');
  box.innerHTML=g.size?[...g].map(([k,fs])=>{const used=[...new Set(fs.flatMap(f=>f.used))].map(p=>PAGE_NAME[p]||p);const show=fs.find(f=>f.used.length)||fs[0];
    return `<div class="card mcard" data-k="${esc(k)}"><img src="/${esc(show.path)}" alt="" loading="lazy" onerror="this.onerror=null;this.src='/api/preview?file='+this.getAttribute('src').slice(1)">
    <b>${esc(k)}</b><span class="note">${fs.length} ${fs.length===1?'izmērs':'izmēri'} · ${used.length?esc(used.join(', ')):'netiek izmantots'}</span>
    ${fs.some(f=>f.used.length)&&!/spark-(logo|wordmark)/.test(k)?`<label class="btn sm" style="margin-top:8px">Aizstāt<input type="file" accept="image/jpeg,image/png,image/webp" hidden></label>`:''}<div class="mprev"></div></div>`}).join(''):'<p class="note">Nekas neatbilst.</p>';
  box.querySelectorAll('.mcard input[type=file]').forEach(inp=>inp.onchange=()=>inp.files[0]&&prepare(el,inp.closest('.mcard'),inp.files[0]));
}
const loadImg=src=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=src});
const TYPE={webp:'image/webp',jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png'};
// The new picture in every size and format the old one has. Throws a code from ERR.
async function crops(targets,file){
  const src=await loadImg(URL.createObjectURL(file)).catch(()=>{throw'bad_file'}),out=[];
  for(const t of targets){
    let w,h;try{const o=await loadImg('/'+t.path).catch(()=>loadImg('/api/preview?file='+t.path));w=o.naturalWidth;h=o.naturalHeight}catch{w=Math.min(2400,src.naturalWidth);h=Math.round(w*src.naturalHeight/src.naturalWidth)}
    const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');
    const s=Math.max(w/src.naturalWidth,h/src.naturalHeight),sw=w/s,sh=h/s; // cover crop, centred
    x.drawImage(src,(src.naturalWidth-sw)/2,(src.naturalHeight-sh)/2,sw,sh,0,0,w,h);
    let type=TYPE[t.path.split('.').pop().toLowerCase()],blob=await new Promise(r=>c.toBlob(r,type,.85));
    if(!blob||blob.type!==type)throw'format';
    out.push({old:t.path,blob,w,h,url:URL.createObjectURL(blob)});
  }
  return out;
}
async function prepare(el,card,file){
  const prev=card.querySelector('.mprev'),m=el.querySelector('#mdMsg');prev.innerHTML='<p class="note">Sagatavo…</p>';
  let out;try{out=await crops(MD.data.files.filter(f=>groupKey(f.path)===card.dataset.k&&f.used.length),file)}catch(e){prev.innerHTML=`<p class="note">${esc(msg(e))}</p>`;return}
  const kb=Math.round(out.reduce((a,o)=>a+o.blob.size,0)/1024);
  prev.innerHTML=`<div class="mthumbs">${out.map(o=>`<figure><img src="${o.url}" alt=""><figcaption class="note">${o.w}×${o.h} · ${Math.round(o.blob.size/1024)} KB</figcaption></figure>`).join('')}</div>
   <div class="bar"><button class="btn sm" type="button" data-a="no">Atcelt</button><button class="btn primary sm" type="button" data-a="yes" ${kb>3200?'disabled':''}>Saglabāt melnrakstu</button><span class="note">${kb} KB</span></div>`;
  if(kb>3200)m.textContent=ERR.too_big;
  prev.querySelector('[data-a=no]').onclick=()=>{prev.innerHTML=''};
  prev.querySelector('[data-a=yes]').onclick=async e=>{e.target.disabled=true;m.textContent='Saglabā…';
    try{const replace=await Promise.all(out.map(async o=>({old:o.old,base64:await b64(o.blob)})));
      await api('/api/media',{head:MD.data.head,replace});m.innerHTML='<span class="tag ok">saglabāts</span> Jaunais attēls ir melnrakstā.';MD.data=await api('/api/media');grid(el);window.SPARK_ADMIN?.saved()}
    catch(err){m.innerHTML=`<span class="tag bad">nav saglabāts</span> ${esc(msg(err))}`;e.target.disabled=false}};
}
const b64=blob=>new Promise(r=>{const f=new FileReader();f.onload=()=>r(String(f.result).split(',')[1]);f.readAsDataURL(blob)});

window.SPARK_VIEWS={lapas,mediji};
window.SPARK_EDIT={api,msg,areaName,groupKey,crops,b64,loadImg};
})();
