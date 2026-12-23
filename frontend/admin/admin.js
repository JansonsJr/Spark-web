'use strict';
// SPARK /admin shell. Structure only: every section shows what it will do, where its data comes from,
// who can use it and in which phase it is built. Plan: docs/ADMIN.md. Styles: admin/brand.css (brandbook).
// Sections with an editor (editor.js: Lapas, Mediji) read and save real data; the rest show their plan.
(()=>{
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// group, id, title, phase, data (site | crm | both), roles, what it does
const SECTIONS=[
 [null,'panelis','Panelis',1,'both','Visi',['CRM savienojuma statuss','Pēdējās izmaiņas ar "Atjaunot iepriekšējo"','Jaunie pieprasījumi no klientiem','Notikumi no CRM, kur kaut kas jāizdara','Ātrās darbības']],
 ['Saturs','dizaineris','Lapas dizaineris',1,'site','Admin, Redaktors',['Atver lapu vizuāli, klikšķis izvēlas sadaļu vai elementu','Maina tekstu EN/LV, attēlu, video, pogas tekstu un saiti','Sadaļu fons, izlīdzinājums, augstums, redzamība datorā/telefonā','Sadaļu secība, dublēšana, dzēšana, jaunas sadaļas no gatavu bloku bibliotēkas','Tikai brandbook bloki un krāsas, brīva izkārtojuma nav']],
 ['Saturs','lapas','Lapas',1,'site','Admin, Redaktors',['Visu lapu teksti EN/LV pa sadaļām','Trūkstošo LV tulkojumu saraksts','BUJ jautājumi un atbildes','Priekšskatījums LV/EN']],
 ['Saturs','mediji','Mediji',1,'site','Admin, Redaktors',['Augšupielāde: attēli, video, PDF, 3D','Aizstāšana visās vietās vienlaikus','Kur katrs fails izmantots','Alt teksti EN/LV, versijas','Attēli automātiski uz WebP (2400, 1200, 900 px), video līdz 25 MB']],
 ['Saturs','seo','SEO',1,'site','Admin, Redaktors',['Title un description EN/LV katrai lapai','Google priekšskatījums un garuma skaitītājs','Sitemap, hreflang un llms.txt ģenerējas paši']],
 ['Katalogs no CRM','konfigurators','Konfigurators',3,'both','Admin, Redaktors',['Opciju un krāsu nosaukumi EN/LV, apraksti, foto','Rādīt vai slēpt vietnē','Cena un pieejamība nāk no CRM, šeit tikai skats','Līdz CRM pieslēgšanai cenas paliek vietnes kodā']],
 ['Katalogs no CRM','laivas','Pieejamās laivas',3,'both','Admin, Pārdošana',['CRM laivas ar statusu gatava vai rezervēta','Foto, teksts un "publicēt" pēc HIN','Cena no CRM, pārdotā laiva pazūd pati']],
 ['Pārdošana','piedavajumi','Piedāvājumi',1,'site','Admin, Pārdošana',['Klienta saite no konfiguratora saites','Termiņš un atsaukšana']],
 ['Saņemtais','klienti','No klientiem',2,'crm','Admin, Pārdošana',['Pieprasījumi no CRM: vārds, modelis, konfigurācija, ziņa, CRM posms','Atzīmēt kā izskatītu, atvērt CRM darījumu','Piegādes kļūdas un rezerve uz e-pastu','Posmus vada tikai CRM']],
 ['Saņemtais','no-crm','No CRM',3,'crm','Admin, Redaktors, Pārdošana',['Cenu, laivu un opciju izmaiņas','Kas jāizdara vietnē (foto, nosaukums)','Atzīmēt kā izdarītu']],
 ['Iestatījumi','vietne','Vietne',1,'site','Admin',['Vispārīgi: kontakti, sauklis, PVN, formāti','Valodas un LV rezerve','Publicēšana: kas drīkst, apstiprināšana, priekšskatījums','Paziņojumi uz e-pastu','Funkciju slēdži','Versiju vēsture un atgriešana']],
 ['Iestatījumi','integracijas','Integrācijas',2,'both','Admin',['CRM adrese un atslēga (tikai serverī)','Plūsmu slēdži: pieprasījumi, katalogs, laivas','Rezerves režīms un teksts "Cena pēc pieprasījuma"','CORS, Turnstile, savienojuma pārbaude']],
 ['Iestatījumi','lietotaji','Lietotāji un lomas',1,'site','Admin',['Uzaicināt, mainīt lomu, izslēgt','Lomu tiesību matrica','2FA, sesijas, bloķēšana pēc neveiksmīgiem mēģinājumiem']],
 ['Plāns','struktura','Struktūra',0,'','Visi',[]],
 ['Plāns','stils','Brandbook standarti',0,'','Visi',[]]
];
const DATA={site:['Vietne','tag'],crm:['CRM','tag crm'],both:['Vietne + CRM','tag crm']};
const PHASE={1:'1. kārta',2:'2. kārta',3:'3. kārta'};

function nav(cur){let g;$('#navList').innerHTML=SECTIONS.map(([grp,id,t,ph])=>{let h='';if(grp!==g){g=grp;if(grp)h+=`<div class="a-grp">${esc(grp)}</div>`}
  return h+`<a href="#${id}" ${id===cur?'aria-current="page"':''}>${esc(t)}${ph?`<span class="tag">${ph}</span>`:''}</a>`}).join('')}

function sectionView([,id,t,ph,data,roles,does]){
  return `<div class="card"><div class="bar" style="justify-content:space-between;margin-bottom:10px"><h2 style="margin:0">${esc(t)}</h2><span class="bar"><span class="${DATA[data][1]}">Dati: ${DATA[data][0]}</span><span class="tag">${PHASE[ph]}</span><span class="tag warn">nav uzbūvēts</span></span></div>
  <ul style="margin:0 0 10px;padding-inline-start:18px">${does.map(d=>`<li>${esc(d)}</li>`).join('')}</ul><p class="note" style="margin:0">Kas redz: ${esc(roles)}. Funkcionālais skats: /admin prototips. Plāns: docs/ADMIN.md.</p></div>`}

function structureView(){
  return `<div class="card"><h2>/admin karte</h2><div class="scroll"><table><thead><tr><th>Sadaļa</th><th>Dati</th><th>Kas redz</th><th>Kārta</th></tr></thead><tbody>${SECTIONS.filter(s=>s[3]).map(s=>`<tr><td><a href="#${s[1]}">${esc(s[2])}</a></td><td><span class="${DATA[s[4]][1]}">${DATA[s[4]][0]}</span></td><td>${esc(s[5])}</td><td>${PHASE[s[3]]}</td></tr>`).join('')}</tbody></table></div></div>
  <div class="grid"><div class="card"><h2>1. kārta</h2><p class="note" style="margin:0">Saturs, mediji, dizaineris, SEO, iestatījumi, lietotāji. Strādā bez CRM.</p></div><div class="card"><h2>2. kārta</h2><p class="note" style="margin:0">Pieprasījumi uz CRM, Integrācijas, Panelis ar statusu. Vajag CRM adresi.</p></div><div class="card"><h2>3. kārta</h2><p class="note" style="margin:0">Katalogs, cenas, laivas un notikumi no CRM. Vajag jaunus CRM galapunktus.</p></div></div>`}

function styleView(){
  const C=[['#231F20','Melns','teksts, izvēlne'],['#474747','Pelēks','sekundārs teksts'],['#1770FF','Zils','galvenā darbība, aktīvais'],['#498EFF','Zils 2','virs (hover)'],['#8DB8FF','Zils 3','fokuss, līnijas'],['#E9F1FF','Zils 4','fona laukumi']];
  return `<div class="card"><h2>Krāsas (brandbook)</h2><div class="grid">${C.map(c=>`<div class="row" style="justify-content:flex-start"><span style="width:44px;height:44px;background:${c[0]};border:1px solid var(--line);flex:none"></span><span><b>${c[1]}</b> <code>${c[0]}</code><br><span class="note">${c[2]}</span></span></div>`).join('')}</div></div>
  <div class="card"><h2>Fonts: DM Sans</h2><p style="font-weight:300;font-size:32px;margin:0">Light 300 · Āā Čč Ēē Ģģ</p><p style="font-weight:400;font-size:24px;margin:0">Regular 400 · virsraksti</p><p style="font-weight:500;font-size:16px;margin:0">Medium 500 · pogas, uzsvars</p><p class="note">Citus svarus un fontus neizmanto.</p></div>
  <div class="card"><h2>Pogas</h2><div class="bar"><button class="btn primary" type="button">Publicēt</button><button class="btn" type="button">Priekšskatīt</button><button class="btn sm" type="button">Mazā poga</button><button class="btn" type="button" disabled>Neaktīva</button></div><p class="note">Forma kā vietnē (ds.css): nogriezts augšējais labais stūris un rombs.</p></div>
  <div class="card"><h2>Statusi un slēdži</h2><div class="bar"><span class="tag">Vietne</span><span class="tag crm">CRM</span><span class="tag ok">gatavs</span><span class="tag warn">jāizdara</span><span class="tag bad">kļūda</span><label class="switch" aria-label="Paraugs"><input type="checkbox" checked><span></span></label></div><p class="note">Zaļš, oranžs un sarkans tikai stāvokļiem, ne dizainam.</p></div>
  <div class="card"><h2>Lauki</h2><div class="grid"><div class="field"><label for="s1">Teksts · EN</label><input type="text" id="s1" value="Made in Latvia. Tuned by the Daugava."></div><div class="field"><label for="s2">Teksts · LV</label><input type="text" id="s2" value="Ražota Latvijā. Noskaņota Daugavā."></div></div></div>`}

function render(){
  const id=location.hash.slice(1)||'panelis',s=SECTIONS.find(x=>x[1]===id)||SECTIONS[0];
  nav(s[1]);$('#title').textContent=s[2];document.title=s[2]+' · SPARK /admin';
  const V=window.SPARK_VIEWS||{};
  if(V[s[1]])V[s[1]]($('#main'));else $('#main').innerHTML=s[1]==='struktura'?structureView():s[1]==='stils'?styleView():sectionView(s);
  $('#nav').classList.remove('open');$('#menuBtn').setAttribute('aria-expanded','false');
}
$('#menuBtn').addEventListener('click',()=>{const o=$('#nav').classList.toggle('open');$('#menuBtn').setAttribute('aria-expanded',String(o))});
// Unsaved edits: warn before leaving the section or the page.
let dirty=false,last=location.hash;
window.SPARK_ADMIN={dirty:d=>{dirty=d},saved:()=>{dirty=false;status()}};
// Draft status and the Publish button (api/publish.js). Publishing merges the draft into the live branch.
let pend=null;
async function status(){
  const info=$('#draftInfo'),pub=$('#pubBtn'),prev=$('#prevBtn');
  try{const r=await fetch('/api/publish',{credentials:'same-origin'});const j=await r.json();
    if(!r.ok){pend=null;pub.disabled=true;info.textContent=j.error==='no_token'?'Saglabāšana vēl nav pieslēgta':'Melnraksta statuss nav pieejams';return}
    pend=j;const n=j.files.length;
    info.textContent=n?`Nepublicēti faili: ${n}`:'Nav nepublicētu izmaiņu';
    pub.disabled=!n||!j.canPublish;pub.title=j.canPublish?'':'Publicēt var tikai administrators';
    prev.hidden=!n;prev.href=j.preview||'/api/preview?page=index.html';prev.title='Saglabātais melnraksts (vietne nemainās)';
  }catch{info.textContent='Melnraksta statuss nav pieejams'}
}
$('#pubBtn').addEventListener('click',async()=>{
  if(!pend||!pend.files.length)return;
  if(!confirm(`Publicēt vietnē šos failus?\n\n${pend.files.join('\n')}\n\nLV lapas atjaunosies kopā ar tiem.`))return;
  const pub=$('#pubBtn'),info=$('#draftInfo');pub.disabled=true;info.textContent='Publicē…';
  try{const r=await fetch('/api/publish',{method:'POST',credentials:'same-origin',headers:{'X-Spark-Admin':'1'}});const j=await r.json();
    if(!r.ok)throw j.error;info.textContent=j.published?'Publicēts. Vietne atjaunosies pēc ~1 minūtes.':'Nebija ko publicēt';}
  catch(e){info.textContent=e==='conflict'?'Nevar publicēt: melnraksts konfliktē ar vietnes versiju. Sazinies ar izstrādātāju.':'Nepublicēts: '+e;pub.disabled=false;return}
  setTimeout(status,4000);
});
status();
addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
addEventListener('hashchange',()=>{if(dirty&&!confirm('Nesaglabātās izmaiņas pazudīs. Turpināt?')){history.replaceState(null,'',last);return}dirty=false;last=location.hash;render()});render();
// Signed-in user (the page itself is only served with a valid session, see middleware.js).
const ROLE={admin:'Administrators',editor:'Redaktors',sales:'Pārdošana',viewer:'Skatītājs'};
fetch('/api/auth/me',{credentials:'same-origin'}).then(r=>r.ok?r.json():Promise.reject(r.status)).then(u=>{$('#who').textContent=`${u.name||u.email} · ${ROLE[u.role]||u.role}`}).catch(s=>{if(s===401)location.href='/admin-login'});
})();
