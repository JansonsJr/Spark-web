'use strict';
// Lapas: the real page in a frame; click a text and type in place, click a picture or video to change it,
// or switch sections off under "Moduļi". Changes are kept in this browser
// at once (nothing is lost on reload) and "Saglabāt melnrakstu" saves them to the draft branch
// (/api/content, same as the Lapas list). The live site changes only when the draft is published.
(()=>{
const $=s=>document.querySelector(s),all=s=>document.querySelectorAll(s),{esc,n:num}=SHELL,{api,msg,areaName,groupKey,crops,b64,loadImg}=SPARK_EDIT;
const PAGES=[['index.html','Sākumlapa'],['st-series.html','ST sērija'],['about.html','Par mums']];
const Q=new URLSearchParams(location.search);
const S={page:Q.get('p')||'index.html',view:Q.get('v')==='mod'?'mod':'page',lang:'lv',data:{},edits:new Map(),mods:new Map(),els:new Map(),cur:null,before:'',media:null};
if(!PAGES.some(([f])=>f===S.page))S.page='index.html';
const tip=SHELL.toast;
const KEY=()=>'spark-labot-'+S.page;
const item=k=>{const [w,n]=k.split(':');return S.data[w]?.items.find(i=>i.n===+n)};

// ---------- this-browser draft ----------
function keep(){if(S.fail)return;try{
  S.edits.size?localStorage.setItem(KEY(),JSON.stringify([...S.edits].map(([k,v])=>[k,v,(({en,lv})=>({en,lv}))(item(k))]))):localStorage.removeItem(KEY());
  S.mods.size?localStorage.setItem(KEY()+'-mod',JSON.stringify([...S.mods])):localStorage.removeItem(KEY()+'-mod')}catch{}}
function restore(){S.edits.clear();S.mods.clear();
  try{for(const [k,v,old] of JSON.parse(localStorage.getItem(KEY())||'[]')){const it=item(k);if(it&&it.en===old.en&&it.lv===old.lv)S.edits.set(k,v)}}catch{}
  try{for(const [k,off] of JSON.parse(localStorage.getItem(KEY()+'-mod')||'[]')){const m=S.data.p.modules.find(x=>x.k===k);if(m&&!m.locked&&m.off!==off)S.mods.set(k,off)}}catch{}}
function status(){const k=S.edits.size+S.mods.size;$('#st').textContent=k?num(k,'izmaiņa','izmaiņas')+(k%10===1&&k%100!==11?' nav saglabāta':' nav saglabātas'):'';$('#undo').hidden=!k;
  SHELL.mainBtn($('#save'),k,save);$('#m').classList.toggle('act',!$('#save').disabled)}
addEventListener('spark:drafts',status);

// ---------- load ----------
function url(){history.replaceState(null,'','?p='+S.page+(S.view==='mod'?'&v=mod':''))}
function go(p){if(p===S.page)return;done();keep();S.page=p;url();load()}
function view(v){done();S.view=v;url();$('#stage').classList.toggle('v-mod',v==='mod');all('[data-v]').forEach(y=>y.setAttribute('aria-pressed',y.dataset.v===v))}
async function load(){
  $('#pages').innerHTML=PAGES.map(([f,t])=>`<button type="button" data-p="${f}" aria-pressed="${f===S.page}">${t}</button>`).join('');
  all('[data-p]').forEach(b=>b.onclick=()=>go(b.dataset.p));
  $('#pgs').innerHTML=PAGES.map(([f,t])=>`<option value="${f}" ${f===S.page?'selected':''}>${t}</option>`).join('');
  $('#lst').href='/admin/vietne?p='+S.page+'#lapas';
  tip('Ielādē…');const pg=S.page;
  try{const [p,s]=await Promise.all([api('/api/content?page='+pg),api('/api/content?page=shared')]);if(pg!==S.page)return;S.data={p,s}}
  catch(e){S.data={};S.edits.clear();S.mods.clear();S.fail=msg(e);$('#mods').innerHTML='';status();frame();return}
  S.fail='';restore();modules();status();frame();
}

// ---------- modules: sections on and off ----------
const WHY={first:'Vienmēr redzams',form:'Vienmēr redzams, caur to nāk pieteikumi',st270:'Rāda ST270 lapa'};
function modules(){
  $('#mods').innerHTML=`<div class="rows">${S.data.p.modules.map(m=>{const off=S.mods.get(m.k)??m.off;
    return`<label class="row n${off?' is-off':''}"><div>${esc(areaName(m.k))}<small>${m.locked?WHY[m.locked]:off?'Paslēpts':'Redzams'}</small></div><span class="switch"><input type="checkbox" data-m="${esc(m.k)}" ${off?'':'checked'} ${m.locked?'disabled':''}><span></span></span></label>`}).join('')}</div>
    <p class="q">Paslēptam modulim pazūd arī izvēlnes saites un pogas uz to. Teksts paliek lapas kodā, tāpēc neslēpiet šeit neko konfidenciālu.</p>`;
  all('[data-m]').forEach(x=>x.onchange=()=>{const m=S.data.p.modules.find(y=>y.k===x.dataset.m),off=!x.checked;
    if(off===m.off)S.mods.delete(m.k);else S.mods.set(m.k,off);keep();status();modules();showMods(m.k);$(`[data-m="${CSS.escape(m.k)}"]`)?.focus()});
}
function showMods(k){let d;try{d=$('#fr').contentDocument}catch{return}if(!d)return;
  for(const m of S.data.p.modules){const x=d.querySelector(m.k);if(x)x.toggleAttribute('data-off',S.mods.get(m.k)??m.off)}
  if(k&&!(S.mods.get(k)??false))d.querySelector(k)?.scrollIntoView({behavior:'smooth'})}
// Load failed: show the page anyway (not editable) with a way to try again.
function failed(){tip(S.fail,true,['Mēģināt vēlreiz',load])}
async function frame(){
  const f=(S.lang==='lv'?'lv/':'')+S.page;let src='/api/preview?page='+encodeURIComponent(f);
  try{const r=await fetch(src,{credentials:'same-origin'});if(!r.ok)throw 0}catch{src='/'+f.replace(/index\.html$/,'').replace(/\.html$/,'')}
  const fr=$('#fr');fr.onload=wire;fr.src=src;
}
function wire(){
  if(S.fail){failed();return}
  let d;try{d=$('#fr').contentDocument}catch{return}if(!d)return;
  const st=d.createElement('style');
  st.textContent=`img,video{cursor:pointer}[data-spark-n]{cursor:text}[data-spark-n]:hover{outline:2px dashed #1770FF;outline-offset:3px}
  [data-spark-n].spark-ch{outline:2px solid #8DB8FF;outline-offset:3px}[data-spark-n][contenteditable]{outline:2px solid #1770FF!important;outline-offset:3px;background:rgba(23,112,255,.08)}`;
  d.head.appendChild(st);
  // item -> element: same area, same original EN+LV pair, same position among equal pairs
  S.els=new Map();
  for(const w of ['s','p'])for(const it of S.data[w].items){
    if(it.tag==='option'||it.area==='head')continue;
    const box=[...d.querySelectorAll(it.area)];if(!box.length)continue;
    const pool=box.flatMap(b=>[...b.querySelectorAll('[data-en][data-lv]')]).filter(x=>!x.dataset.sparkN&&x.dataset.en===it.en&&x.dataset.lv===it.lv);
    const x=pool[0];if(!x)continue;x.dataset.sparkN=w+':'+it.n;S.els.set(w+':'+it.n,x);
  }
  for(const [k,v] of S.edits)paint(k,v);
  showMods();
  d.addEventListener('click',e=>{const x=e.target.closest?.('[data-spark-n]');
    if(x){e.preventDefault();e.stopPropagation();edit(x);return}
    if(!e.target.closest?.('button,summary,input,select,textarea,label,.sh-nav')){const m=mediaAt(d,e.clientX,e.clientY);if(m){e.preventDefault();e.stopPropagation();done();change(m);return}}
    if(e.target.closest?.('a[href],form button,[type=submit]')){e.preventDefault();tip('Saites šeit neatveras. Uzspiediet uz teksta, attēla vai video.')}},true);
  d.addEventListener('submit',e=>e.preventDefault(),true);
  d.addEventListener('keydown',e=>{if(!S.cur)return;if(e.key==='Enter'){e.preventDefault();done()}if(e.key==='Escape'){S.cur.textContent=S.before;input();done()}},true);
  d.addEventListener('input',input,true);
  if(S.note){tip(S.note);S.note='';return}
  tip(S.edits.size?'Jūsu nesaglabātās izmaiņas ir atjaunotas.':S.view==='mod'?'':'Uzspiediet uz teksta, attēla vai video, lai to mainītu.');
}
function paint(k,v){const x=S.els.get(k);if(!x)return;x.dataset.en=v.en;x.dataset.lv=v.lv;if(x!==S.cur)x.textContent=v[S.lang];x.classList.toggle('spark-ch',S.edits.has(k))}

// ---------- edit in place ----------
function edit(x){
  if(S.cur===x)return;done();S.cur=x;S.before=x.textContent;
  try{x.contentEditable='plaintext-only'}catch{x.contentEditable='true'}if(x.contentEditable!=='plaintext-only')x.contentEditable='true';
  x.focus();const d=x.ownerDocument,r=d.createRange();r.selectNodeContents(x);r.collapse(false);const s=d.getSelection();s.removeAllRanges();s.addRange(r);
  tip(S.lang==='lv'?'Labojat latviešu tekstu. Angļu tekstu labo EN skatā.':'Labojat angļu tekstu. Latviešu tekstu labo LV skatā.');
}
function input(){
  const x=S.cur;if(!x)return;const k=x.dataset.sparkN,it=item(k),v={...(S.edits.get(k)||{en:it.en,lv:it.lv})};
  v[S.lang]=x.textContent.replace(/\s*\n\s*/g,' ');
  if(v.en===it.en&&v.lv===it.lv)S.edits.delete(k);else S.edits.set(k,v);
  x.dataset.en=v.en;x.dataset.lv=v.lv;x.classList.toggle('spark-ch',S.edits.has(k));keep();status();
}
function done(){
  const x=S.cur;if(!x)return;S.cur=null;x.removeAttribute('contenteditable');
  if(!x.textContent.trim()){x.textContent=S.before;S.cur=x;input();S.cur=null;tip(msg('bad_text'),true)}else tip('');
}

// ---------- buttons ----------
all('[data-l]').forEach(b=>b.onclick=()=>{done();S.lang=b.dataset.l;all('[data-l]').forEach(y=>y.setAttribute('aria-pressed',y===b));frame()});
all('[data-d]').forEach(b=>b.onclick=()=>{all('[data-d]').forEach(y=>y.setAttribute('aria-pressed',y===b));$('#fw').classList.toggle('m',b.dataset.d==='m')});
all('[data-v]').forEach(b=>b.onclick=()=>view(b.dataset.v));
$('#pgs').onchange=e=>go(e.target.value);
$('#undo').onclick=()=>{if(!confirm('Atcelt visas nesaglabātās izmaiņas šajā lapā?'))return;done();S.edits.clear();S.mods.clear();keep();status();modules();frame()};
async function save(){
  done();const b=$('#save');b.disabled=true;tip('Saglabā…');
  const pick=w=>[...S.edits].filter(([k])=>k[0]===w).map(([k,v])=>{const it=item(k);return{n:it.n,old:{en:it.en,lv:it.lv},en:v.en,lv:v.lv}});
  const P=pick('p'),Sh=pick('s'),M=[...S.mods].map(([k,off])=>({k,off}));
  if([...P,...Sh].some(e=>!e.en.trim()||!e.lv.trim()||e.en.length>2000||e.lv.length>2000)){tip(msg('bad_text'),true);b.disabled=false;return}
  let head=S.data.p.head;const drop=w=>{for(const k of [...S.edits.keys()])if(k[0]===w)S.edits.delete(k)};
  try{ // three saves at most, one after another; what is saved is not sent again if a later one fails
    if(P.length){head=(await api('/api/content',{head,page:S.page,edits:P})).head;drop('p')}
    if(Sh.length){head=(await api('/api/content',{head,page:'shared',edits:Sh})).head;drop('s')}
    if(M.length){head=(await api('/api/content',{head,page:S.page,modules:M})).head;S.mods.clear()}
    keep();S.note='Melnraksts saglabāts. Vietne nemainās, kamēr to nepublicē.';SHELL.refresh();await load();
  }catch(e){keep();if(head!==S.data.p.head){S.note='';SHELL.refresh();await load()}tip(msg(e),true);status()}
}

// ---------- pictures and videos: click one on the page ----------
// What is under the click, the smallest first: texts and shades often lie on top of a picture.
function mediaAt(d,x,y){
  return[...d.querySelectorAll('main img,main video')].filter(e=>{const r=e.getBoundingClientRect();return x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom&&(!e.checkVisibility||e.checkVisibility({opacityProperty:true,visibilityProperty:true}))&&!/spark-(logo|wordmark)/.test(e.currentSrc||e.src||'')})
    .map(e=>[e,e.offsetWidth*e.offsetHeight]).sort((a,b)=>a[1]-b[1])[0]?.[0]}
const where=u=>[...new Set(u)].map(p=>SHELL.PAGES[p]||p).join(', ');
async function change(el){
  const video=el.tagName==='VIDEO',path=(video?el.outerHTML.match(/media\/[\w.-]+\.mp4/):decodeURIComponent(el.currentSrc||el.src).match(/media\/[\w.\/-]+\.(?:webp|jpe?g|png)/))?.[0];
  let files=[];
  if(!video){try{S.media=S.media?.head===S.data.p.head?S.media:await api('/api/media')}catch(e){return tip(msg(e),true)}
    files=S.media.files.filter(f=>path&&groupKey(f.path)===groupKey(path)&&f.used.length)}
  if(video?!path:!files.length)return tip('Šis attēls nāk no konfiguratora, tāpēc to šeit nemaina.');
  const now=video?(el.poster||''):(el.currentSrc||el.src),name=video?'Video':'Attēls';
  const d=SHELL.panel(name,`${now?`<img class="pic" src="${esc(now)}" alt="Tagad">`:''}<span class="q">${video?'Nomainās visur, kur šis video izmantots.':'Nomainās visur, kur izmantots: '+esc(where(files.flatMap(f=>f.used)))+'.'}</span>
    <button class="btn primary" type="button" id="mb">Izvēlēties no Zīmola</button>
    <label class="btn">Augšupielādēt no ierīces<input type="file" accept="${video?'video/mp4':'image/jpeg,image/png,image/webp'}" hidden></label><span class="q">${video?'MP4 līdz 3 MB. Lielāku vispirms ielieciet Zīmola sadaļā Mediji.':'JPG, PNG vai WebP. Apgriež automātiski.'}</span>`),box=d.querySelector('.in');
  d.querySelector('input').onchange=e=>e.target.files[0]&&ready(e.target.files[0]);
  d.querySelector('#mb').onclick=async e=>{const b=e.currentTarget;b.disabled=true;b.textContent='Ielādē…';
    try{const items=(await api('/api/media?brand=1')).items.filter(i=>i.type===(video?'video':'image'));
      box.innerHTML=items.length?`<div class="pk">${items.map(i=>`<button type="button" data-i="${esc(i.id)}" aria-label="${esc(i.alt?.lv||i.id)}"><img src="/api/media?brand=${esc(i.id)}&kind=thumb" alt="" loading="lazy"></button>`).join('')}</div>`:'<p class="q">Zīmolā vēl nekas nav atzīmēts mājaslapai: Mediji > Mājaslapa.</p>';
      box.querySelectorAll('[data-i]').forEach(x=>x.onclick=()=>ready(null,x.dataset.i))}
    catch(e){tip(msg(e),true);b.disabled=false;b.textContent='Izvēlēties no Zīmola'}};
  // shows the new one; the save button sends it
  async function ready(file,id){
    box.innerHTML='<p class="q">Sagatavo…</p>';
    try{
      const get=async kind=>{const r=await fetch(`/api/media?brand=${id}&kind=${kind}`,{credentials:'same-origin'});if(!r.ok)throw(await r.json().catch(()=>({}))).error||'brand';return r.blob()};
      let body,pic,size=0;
      if(video){
        if(file&&file.size>3e6)throw'too_big';
        const jpg=await frameJpg(file?await firstFrame(file):await loadImg(URL.createObjectURL(await get('thumb'))));
        pic=URL.createObjectURL(jpg);body=async()=>({video:path,poster:await b64(jpg),...(id?{brand:id}:{base64:await b64(file)})});
      }else{
        const out=await crops(files,file||await get('file'));size=out.reduce((a,o)=>a+o.blob.size,0);if(size>3.2*1024*1024)throw'too_big';
        pic=out.reduce((a,o)=>o.w>a.w?o:a).url;body=async()=>({replace:await Promise.all(out.map(async o=>({old:o.old,base64:await b64(o.blob)})))});
      }
      if(!d.isConnected)return;
      box.innerHTML=`<img class="pic" src="${pic}" alt="Jaunais"><button class="btn primary" type="button">Saglabāt melnrakstu</button><button class="btn" type="button">Atcelt</button>`;
      const [ok,no]=box.querySelectorAll('.btn');no.onclick=()=>change(el);
      ok.onclick=async()=>{ok.disabled=no.disabled=true;ok.textContent='Saglabā…';
        try{await api('/api/media',{head:S.data.p.head,...await body()});keep();SHELL.close();S.note=name+' saglabāts melnrakstā. Vietne nemainās, kamēr to nepublicē.';SHELL.refresh();load()}
        catch(e){tip(msg(e),true);ok.disabled=no.disabled=false;ok.textContent='Saglabāt melnrakstu'}};
    }catch(e){if(d.isConnected){tip(msg(typeof e==='string'?e:'bad_file'),true);change(el)}}
  }
}
function firstFrame(file){return new Promise((ok,no)=>{const v=document.createElement('video');v.muted=true;v.playsInline=true;v.preload='auto';v.onloadeddata=()=>{v.currentTime=Math.min(.1,v.duration/2||0)};v.onseeked=()=>ok(v);v.onerror=()=>no('bad_file');setTimeout(()=>no('bad_file'),15000);v.src=URL.createObjectURL(file)})}
function frameJpg(x){const w=x.videoWidth||x.naturalWidth,h=x.videoHeight||x.naturalHeight,k=Math.min(1,1600/w),c=document.createElement('canvas');c.width=w*k;c.height=h*k;c.getContext('2d').drawImage(x,0,0,c.width,c.height);return new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no('bad_file'),'image/jpeg',.82))}

addEventListener('spark:reload',()=>load());
addEventListener('beforeunload',()=>{done();keep()});
SHELL.nav('lapas');view(S.view);load();
})();
