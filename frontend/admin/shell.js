'use strict';
// The /admin shell, the same on every page: menu, phone bar, drafts and publishing. Look: shell.css.
// A page is <div id="app"><main>…</main></div>; its one main button carries data-main and is shown above the phone bar.
window.SHELL=(()=>{
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const svg=d=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
// from the SPARK icon set
const IC={external:svg('<path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6"/>'),close:svg('<path d="M6 6l12 12M18 6L6 18"/>'),edit:svg('<path d="M4 20h4L19 9l-4-4L4 16z M12.5 7.5l4 4"/>'),out:svg('<path d="M14 4H5v16h9M10 12h10m-3-3 3 3-3 3"/>'),warn:svg('<path d="M12 3l9.5 17h-19z M12 9.5v5M12 16.5v1.5"/>')};
const NAV=[['',[['home','/admin/sakums','Sākums']]],['Saturs',[['lapas','/admin/labot','Lapas'],['mediji','/admin/vietne#mediji','Mediji']]],['Klientiem',[['piedavajumi','/admin/vietne#piedavajumi','Piedāvājumi']]]];
const PAGES={'index.html':'Sākumlapa','st-series.html':'ST sērija','about.html':'Par mums','explore.html':'Konfigurators'};
const app=$('#app');let on='',pend=null,menu=false;

app.insertAdjacentHTML('afterbegin','<aside class="side"></aside>');
$('main').insertAdjacentHTML('beforebegin','<div class="topm"><img src="/media/spark-logo.png" alt="SPARK" width="444" height="105"></div>');
{const w=document.createElement('div');$('.topm').before(w);w.append($('.topm'),$('main'))}
app.insertAdjacentHTML('beforeend','<div class="bf"><button class="btn primary" type="button" hidden></button><nav class="bb" aria-label="Ātrā izvēlne"></nav></div>');
const link=([k,h,t])=>`<a href="${h}" class="${k===on?'on':''}" ${k===on?'aria-current="page"':''}>${t}</a>`;
let who='';
function draw(){
  $('.side').innerHTML=`<a href="/admin/sakums" aria-label="Sākums"><img class="lg" src="/media/spark-logo.png" alt="SPARK" width="444" height="105"></a><div class="seg sys" role="group" aria-label="Sistēma"><a href="/admin/sakums" aria-current="true">Vietne</a><a href="/api/auth/login?to=brand" rel="noreferrer">Zīmols</a></div><nav aria-label="Izvēlne">${NAV.map(([g,x])=>`<div>${g?`<span class="eb">${g}</span>`:''}${x.map(link).join('')}</div>`).join('')}</nav><div class="me"><span>${esc(who)}</span><a class="ib" href="/api/auth/logout" title="Iziet" aria-label="Iziet">${IC.out}</a></div>`;
  $('.bb').innerHTML=NAV.flatMap(g=>g[1]).slice(0,4).map(([k,h,t])=>`<a href="${h}" class="${k===on&&!menu?'on':''}" ${k===on?'aria-current="page"':''}>${t}</a>`).join('')+`<button type="button" class="${menu?'on':''}" aria-expanded="${menu}">${menu?'Aizvērt':'Izvēlne'}</button>`;
  $('.bb button').onclick=()=>{menu=!menu;app.classList.toggle('open',menu);draw();mirror()};
}
// Phone: the page's main button, above the bar
function mirror(){const a=$('[data-main]'),b=$('.bf>.btn');b.hidden=menu||!a||a.hidden||a.disabled;if(!b.hidden){b.textContent=a.textContent;b.onclick=()=>a.click()}}
new MutationObserver(mirror).observe($('main'),{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['hidden','disabled']});
// The bar makes room for the keyboard
visualViewport?.addEventListener('resize',()=>document.body.classList.toggle('kb',innerHeight-visualViewport.height>150));

let tid;function toast(t,bad,btn){
  $('.toast')?.remove();clearTimeout(tid);if(!t)return;
  const x=document.createElement('div');x.className='toast'+(bad?' bad':'');x.setAttribute('role','status');x.textContent=t;
  if(btn){const b=document.createElement('button');b.type='button';b.textContent=btn[0];b.onclick=btn[1];x.append(b)}
  document.body.append(x);if(!btn)tid=setTimeout(()=>x.remove(),bad?8000:5000);
}
let back;function panel(title,html,foot=''){
  close();back=document.activeElement;
  document.body.insertAdjacentHTML('beforeend',`<div class="shade"></div><aside class="dr" role="dialog" aria-modal="true" aria-label="${esc(title)}"><header><h2>${esc(title)}</h2><button class="ib" type="button" aria-label="Aizvērt">${IC.close}</button></header><div class="in">${html}</div>${foot?`<footer>${foot}</footer>`:''}</aside>`);
  const d=$('.dr');d.querySelector('.ib').onclick=$('.shade').onclick=close;d.querySelector('.ib').focus();return d;
}
function close(){$('.dr')?.remove();$('.shade')?.remove();back?.focus?.();back=null}
addEventListener('keydown',e=>{if(e.key==='Escape')close()});

// ---------- drafts: saved, not on the site yet (api/publish.js) ----------
const n=(k,one,many)=>`${k} ${k%10===1&&k%100!==11?one:many}`;
function what(m){let x;
  if((x=m.match(/^Admin: (\d+) (text|module)\(s\) on (.+)$/)))return{t:x[3].startsWith('menu')?'Izvēlne un kājene':PAGES[x[3]]||x[3],s:x[2]==='text'?n(+x[1],'teksts','teksti'):n(+x[1],'modulis','moduļi'),p:PAGES[x[3]]&&x[3]!=='explore.html'?x[3]:'index.html'};
  if((x=m.match(/^Admin: new (picture|video) (.+)$/)))return{t:x[1]==='video'?'Jauns video':'Jauns attēls',s:x[2].split(', ')[0].split('/').pop().replace(/(-r\d{10})?\.\w+$/,''),p:null};
  return{t:m.split('\n')[0],s:'',p:null}}
async function refresh(){
  try{const r=await fetch('/api/publish',{credentials:'same-origin'});if(r.status===401){location.href='/admin-login';return}
    const j=await r.json();pend=r.ok?{...j,commits:j.commits||[]}:{error:j.error,commits:[],files:[]}}
  catch{pend={error:'github',commits:[],files:[]}}
  dispatchEvent(new CustomEvent('spark:drafts',{detail:pend}));
}
const PUB_ERR={conflict:'Nevar publicēt: melnraksts nesakrīt ar vietnes jaunāko versiju.',role:'Publicēt var tikai administrators.',github_auth:'GitHub atslēga nav derīga.'};
function review(){
  const c=pend?.commits||[];
  const d=panel('Melnraksti',c.length?`<p class="q" style="margin:0">Saglabāts, bet vēl nav vietnē. Publicējot vietnē nonāk viss saraksts.</p><div class="rows">${c.map(x=>{const w=what(x.message),t=x.at?new Date(x.at).toLocaleString('lv-LV',{timeZone:'Europe/Riga',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):'';
    return`<div class="row n"><div>${esc(w.t)}<small>${esc([w.s,(x.by||'').split('@')[0],t].filter(Boolean).join(' · '))}</small></div>${w.p?`<a class="lk" href="/admin/labot?p=${esc(w.p)}">Skatīt</a>`:''}</div>`}).join('')}</div>`:'<p class="q">Nav nepublicētu melnrakstu.</p>',
    c.length?`${pend.canPublish?'':`<span class="q">${PUB_ERR.role}</span>`}<button class="btn primary" type="button" data-a="pub" ${pend.canPublish?'':'disabled'}>Publicēt vietnē</button>${pend.canPublish?'<button class="btn" type="button" data-a="del">Atmest visus</button>':''}`:'');
  const act=async(method,b,busy,ok)=>{b.disabled=true;b.textContent=busy;
    try{const r=await fetch('/api/publish',{method,credentials:'same-origin',headers:{'X-Spark-Admin':'1'}}),j=await r.json();if(!r.ok)throw j.error;close();toast(ok);await refresh();dispatchEvent(new Event('spark:reload'))}
    catch(e){toast(PUB_ERR[e]||'Neizdevās. Mēģiniet vēlreiz.',true);review()}};
  const p=d.querySelector('[data-a=pub]'),x=d.querySelector('[data-a=del]');
  if(p)p.onclick=()=>act('POST',p,'Publicē…','Publicēts. Vietne atjaunosies apmēram minūtes laikā.');
  if(x)x.onclick=()=>{if(confirm('Atmest visus nepublicētos melnrakstus visās lapās? To nevar atsaukt. Vietne nemainās.'))act('DELETE',x,'Atmet…','Melnraksti atmesti.')};
}
// An editor's button: saves while there are changes, otherwise leads to publishing
function mainBtn(b,count,save){const c=pend?.commits.length||0;b.disabled=!count&&!c;b.textContent=count||!c?'Saglabāt melnrakstu':'Pārskatīt un publicēt';b.onclick=count?save:review}

fetch('/api/auth/me',{credentials:'same-origin'}).then(r=>r.ok?r.json():Promise.reject(r.status)).then(u=>{who=u.name||u.email;draw();dispatchEvent(new CustomEvent('spark:me',{detail:u}))}).catch(s=>{if(s===401)location.href='/admin-login'});
draw();setTimeout(refresh);
return{nav(k){on=k;if(menu){menu=false;app.classList.remove('open')}draw();mirror()},toast,panel,close,review,refresh,mainBtn,esc,IC,PAGES,what,n,get pend(){return pend}};
})();
