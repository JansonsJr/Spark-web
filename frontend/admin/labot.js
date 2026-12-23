'use strict';
// "Labot lapā": the real page in a frame; click a text and type in place. Changes are kept in this browser
// at once (nothing is lost on reload) and "Saglabāt melnrakstu" saves them to the draft branch
// (/api/content, same as the Lapas list). The live site changes only when the draft is published.
(()=>{
const $=s=>document.querySelector(s),all=s=>document.querySelectorAll(s);
const PAGES=[['index.html','Sākumlapa'],['st-series.html','ST sērija'],['about.html','Par mums']];
const ERR={no_token:'Saglabāts tikai šajā pārlūkā: serverim vēl nav GitHub atslēgas, tāpēc melnrakstu citi neredz.',conflict:'Kamēr labojāt, kāds cits saglabāja. Pārlādējiet lapu un atkārtojiet.',
  role:'Jūsu lomai nav tiesību labot.',bad_text:'Teksts nedrīkst būt tukšs vai garāks par 2000 zīmēm.',github:'GitHub neatbildēja. Mēģiniet vēlreiz.',github_auth:'GitHub atslēga nav derīga.'};
const S={page:new URLSearchParams(location.search).get('p')||'index.html',lang:'en',dev:'d',data:{},edits:new Map(),els:new Map(),cur:null,before:''};
if(!PAGES.some(([f])=>f===S.page))S.page='index.html';

async function api(path,body){
  const r=await fetch(path,body?{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json','X-Spark-Admin':'1'},body:JSON.stringify(body)}:{credentials:'same-origin'});
  if(r.status===401){location.href='/admin-login';throw 'signed_out'}
  const j=await r.json().catch(()=>({error:'github'}));if(!r.ok)throw j.error||'github';return j;
}
const tip=(t,bad)=>{const x=$('#tip');x.textContent=t;x.hidden=!t;x.classList.toggle('bad',!!bad)};
const KEY=()=>'spark-labot-'+S.page;
const item=k=>{const [w,n]=k.split(':');return S.data[w]?.items.find(i=>i.n===+n)};
const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);

// ---------- this-browser draft ----------
function keep(){if(S.fail)return;try{S.edits.size?localStorage.setItem(KEY(),JSON.stringify([...S.edits].map(([k,v])=>[k,v,(({en,lv})=>({en,lv}))(item(k))]))):localStorage.removeItem(KEY())}catch{}}
function restore(){S.edits.clear();try{for(const [k,v,old] of JSON.parse(localStorage.getItem(KEY())||'[]')){const it=item(k);if(it&&it.en===old.en&&it.lv===old.lv)S.edits.set(k,v)}}catch{}}
function status(){const k=S.edits.size;$('#st').innerHTML=k?`<b>${k} ${k===1?'izmaiņa':'izmaiņas'}</b> · glabājas šajā pārlūkā`:'Nav nesaglabātu izmaiņu';$('#save').disabled=$('#undo').disabled=!k}

// ---------- load ----------
async function load(){
  $('#pages').innerHTML=PAGES.map(([f,t])=>`<button type="button" data-p="${f}" aria-pressed="${f===S.page}">${t}</button>`).join('');
  all('[data-p]').forEach(b=>b.onclick=()=>{if(b.dataset.p===S.page)return;keep();S.page=b.dataset.p;history.replaceState(null,'','?p='+S.page);load()});
  tip('Ielādē…');
  try{const [p,s]=await Promise.all([api('/api/content?page='+S.page),api('/api/content?page=shared')]);S.data={p,s}}
  catch(e){S.data={};S.edits.clear();S.fail=ERR[e]||'Neizdevās ielādēt tekstus.';status();frame();drafts();return}
  S.fail='';restore();status();frame();drafts();
}
// Load failed: show the page anyway (not editable) with a way to try again.
function failed(){const x=$('#tip');x.hidden=false;x.classList.add('bad');x.textContent=S.fail+' ';
  const b=document.createElement('button');b.type='button';b.textContent='Mēģināt vēlreiz';b.onclick=load;x.appendChild(b)}
async function frame(){
  const f=(S.lang==='lv'?'lv/':'')+S.page;let src='/api/preview?page='+encodeURIComponent(f);
  try{const r=await fetch(src,{credentials:'same-origin'});if(!r.ok)throw 0}catch{src='/'+f.replace(/index\.html$/,'').replace(/\.html$/,'')}
  const fr=$('#fr');fr.onload=wire;fr.src=src;
}
function wire(){
  if(S.fail){failed();return}
  let d;try{d=$('#fr').contentDocument}catch{return}if(!d)return;
  const st=d.createElement('style');
  st.textContent=`[data-spark-n]{cursor:text}[data-spark-n]:hover{outline:2px dashed #1770FF;outline-offset:3px}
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
  d.addEventListener('click',e=>{const x=e.target.closest?.('[data-spark-n]');
    if(x){e.preventDefault();e.stopPropagation();edit(x);return}
    if(e.target.closest?.('a[href],form button,[type=submit]')){e.preventDefault();tip('Saites šeit neatveras, lai varētu labot. Uzspied uz teksta.')}},true);
  d.addEventListener('submit',e=>e.preventDefault(),true);
  d.addEventListener('keydown',e=>{if(!S.cur)return;if(e.key==='Enter'){e.preventDefault();done()}if(e.key==='Escape'){S.cur.textContent=S.before;input();done()}},true);
  d.addEventListener('input',input,true);
  if(S.note){tip(S.note);S.note='';return}
  tip(S.edits.size?'Tavas iepriekšējās izmaiņas ir atjaunotas. Uzspied uz teksta, lai labotu.':'Uzspied uz jebkura teksta un raksti. Enter beidz, Esc atceļ.');
}
function paint(k,v){const x=S.els.get(k);if(!x)return;x.dataset.en=v.en;x.dataset.lv=v.lv;if(x!==S.cur)x.textContent=v[S.lang];x.classList.toggle('spark-ch',S.edits.has(k))}

// ---------- edit in place ----------
function edit(x){
  if(S.cur===x)return;done();S.cur=x;S.before=x.textContent;
  try{x.contentEditable='plaintext-only'}catch{x.contentEditable='true'}if(x.contentEditable!=='plaintext-only')x.contentEditable='true';
  x.focus();const d=x.ownerDocument,r=d.createRange();r.selectNodeContents(x);r.collapse(false);const s=d.getSelection();s.removeAllRanges();s.addRange(r);
  tip(S.lang==='lv'?'Labo latviešu tekstu. Angliskais paliek kā ir.':'Labo angļu tekstu. Latviskais paliek kā ir; to labo LV skatā.');
}
function input(){
  const x=S.cur;if(!x)return;const k=x.dataset.sparkN,it=item(k),v={...(S.edits.get(k)||{en:it.en,lv:it.lv})};
  v[S.lang]=x.textContent.replace(/\s*\n\s*/g,' ');
  if(v.en===it.en&&v.lv===it.lv)S.edits.delete(k);else S.edits.set(k,v);
  x.dataset.en=v.en;x.dataset.lv=v.lv;x.classList.toggle('spark-ch',S.edits.has(k));keep();status();
}
function done(){
  const x=S.cur;if(!x)return;S.cur=null;x.removeAttribute('contenteditable');
  if(!x.textContent.trim()){x.textContent=S.before;S.cur=x;input();S.cur=null;tip(ERR.bad_text,true)}else tip('');
}

// ---------- buttons ----------
all('[data-l]').forEach(b=>b.onclick=()=>{done();S.lang=b.dataset.l;all('[data-l]').forEach(y=>y.setAttribute('aria-pressed',y===b));frame()});
all('[data-d]').forEach(b=>b.onclick=()=>{S.dev=b.dataset.d;all('[data-d]').forEach(y=>y.setAttribute('aria-pressed',y===b));$('#stage').classList.toggle('m',S.dev==='m')});
$('#undo').onclick=()=>{if(!confirm('Atcelt visas nesaglabātās izmaiņas šajā lapā?'))return;done();S.edits.clear();keep();status();frame()};
$('#save').onclick=async()=>{
  done();const b=$('#save');b.disabled=true;tip('Saglabā…');
  const pick=w=>[...S.edits].filter(([k])=>k[0]===w).map(([k,v])=>{const it=item(k);return{n:it.n,old:{en:it.en,lv:it.lv},en:v.en,lv:v.lv}});
  const P=pick('p'),Sh=pick('s');
  if([...P,...Sh].some(e=>!e.en.trim()||!e.lv.trim()||e.en.length>2000||e.lv.length>2000)){tip(ERR.bad_text,true);b.disabled=false;return}
  try{
    let head=S.data.p.head;
    if(P.length)head=(await api('/api/content',{head,page:S.page,edits:P})).head;
    if(Sh.length)await api('/api/content',{head,page:'shared',edits:Sh});
    S.edits.clear();keep();S.note='Melnraksts saglabāts. Vietne nemainās, kamēr to nepublicē.';await load();
  }catch(e){tip(ERR[e]||('Kļūda: '+e),true);status()}
};
// ---------- drafts: what is saved but not live yet (api/publish.js) ----------
const NAME=Object.fromEntries(PAGES);
function what(m){let x;
  if((x=m.match(/^Admin: (\d+) text\(s\) on (.+)$/)))return{t:(x[2].startsWith('menu')?'Izvēlne un kājene (visas lapas)':(NAME[x[2]]||x[2]))+' · '+x[1]+' '+(x[1]==='1'?'teksts':'teksti'),p:NAME[x[2]]?x[2]:null};
  if((x=m.match(/^Admin: new picture (.+)$/)))return{t:'Jauns attēls: '+x[1].split(', ').map(f=>f.split('/').pop()).join(', '),p:null};
  return{t:m.split('\n')[0],p:null}}
async function drafts(){
  let j;try{j=await api('/api/publish')}catch{$('#dn').textContent='';$('#drl').innerHTML='<p class="note">Melnrakstus neizdevās ielādēt.</p>';return}
  const c=j.commits||[];$('#dn').textContent=c.length||'';$('#drd').hidden=!c.length||!j.canPublish;
  $('#drl').innerHTML=c.length?c.map(x=>{const w=what(x.message),d=x.at?new Date(x.at).toLocaleString('lv-LV',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):'';
    return`<div class="row"><div>${esc(w.t)}<small>${esc(x.by.split('@')[0])}${d?' · '+esc(d):''}</small></div>${w.p?`<button class="bt" type="button" data-open="${esc(w.p)}">Skatīt</button>`:''}</div>`}).join('')
    :'<p class="note">Nav nepublicētu melnrakstu.</p>';
  all('[data-open]').forEach(b=>b.onclick=()=>{$('#dr').hidden=true;if(b.dataset.open===S.page)return frame();keep();S.page=b.dataset.open;history.replaceState(null,'','?p='+S.page);load()});
}
$('#drafts').onclick=()=>{$('#dr').hidden=!$('#dr').hidden;if(!$('#dr').hidden)drafts()};
$('#drx').onclick=()=>{$('#dr').hidden=true};
$('#drd').onclick=async()=>{
  if(!confirm('Atmest visus nepublicētos melnrakstus visās lapās? To nevar atsaukt. Vietne nemainās.'))return;
  try{await fetch('/api/publish',{method:'DELETE',credentials:'same-origin',headers:{'X-Spark-Admin':'1'}}).then(r=>{if(!r.ok)throw 0});$('#dr').hidden=true;S.note='Melnraksti atmesti.';load()}
  catch{tip('Neizdevās atmest. Mēģiniet vēlreiz.',true)}
};
addEventListener('beforeunload',e=>{done()});
load();
})();
