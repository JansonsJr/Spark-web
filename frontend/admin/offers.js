'use strict';
// /admin#piedavajumi: client offer links. The server builds the offer from the configurator link (api/offers.js).
(()=>{
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const FIELD={link:'Konfiguratora saite nav derīga. Nokopē to konfiguratorā no pārlūka adreses joslas.',no:'Numurā drīkst būt tikai latīņu burti, cipari un domuzīme.',client:'Ieraksti klienta vārdu vai uzņēmumu.',validUntil:'Termiņam jābūt šodien vai vēlāk.',contact:'Ieraksti kontaktpersonu.',phone:'Telefons nav derīgs.',email:'E-pasts nav derīgs.',delivery:'Piegādes teksts ir par garu.',pics:'Neizdevās uztaisīt attēlus no 3D modeļa.'};
const ERR={no_store:'Krātuve vēl nav pieslēgta, tāpēc saites pagaidām nevar saglabāt.',store:'Krātuve neatbildēja. Mēģini vēlreiz.',role:'Piedāvājumus redz tikai administrators un pārdošana.',no_price:'ST270 vēl nav cenas, tāpēc piedāvājumu nevar izveidot.',not_found:'Piedāvājums nav atrasts.',bad_origin:'Pieprasījums noraidīts.'};
const STATE={live:['spēkā','ok'],expired:['beidzies','warn'],revoked:['atsaukts','bad']};
const day=n=>new Intl.DateTimeFormat('sv-SE').format(Date.now()+n*864e5),dmy=s=>s.split('-').reverse().join('.'),href=id=>location.origin+'/offers/'+id;
async function api(body){
  const r=await fetch('/api/offers',body?{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json','X-Spark-Admin':'1'},body:JSON.stringify(body)}:{credentials:'same-origin'});
  const j=await r.json().catch(()=>({error:'store'}));
  if(r.status===401)location.href='/admin-login';
  if(!r.ok)throw new Error(FIELD[j.field]||ERR[j.error]||'Kļūda: '+j.error);
  return j;
}
const script=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=no;document.head.append(s)});
// A custom hull colour has no ready render, so its two pictures are taken from the 3D model here and saved with the offer.
async function pics(link){
  let p;try{p=new URLSearchParams(new URL(link).hash.split('?')[1]||'')}catch{return null}
  const cfg=p.get('config')||'',hex=p.get('custom');
  if(!cfg.includes('hullCustomColour')||!/^[0-9a-f]{6}$/i.test(hex||''))return null;
  const own=cfg.includes('softNonskidCustom'),deck=own?'#b0783f':cfg.includes('softNonskidStandard')&&{'dark-grey':'#4a4f53',black:'#1c1e20'}[p.get('deck')]||'#b8bcbc';
  if(!window.boat3d)await script('/boat-3d.js?v=2');
  const {mv,ready}=boat3d({hull:'#'+hex.toLowerCase(),deck,own,wheels:cfg.includes('railblazaBeachWheel'),bags:cfg.includes('meshBagsSet')});
  mv.setAttribute('shadow-intensity','0');mv.style.cssText='position:fixed;left:0;top:0;width:1200px;height:939px;opacity:0;pointer-events:none;z-index:-1';document.body.append(mv);
  try{
    await Promise.race([ready,new Promise((_,no)=>setTimeout(no,60000))]);
    customElements.get('model-viewer').minimumRenderScale=1;
    const k=devicePixelRatio||1,shot=async(orbit,w,h)=>{mv.style.width=w/k+'px';mv.style.height=h/k+'px';await new Promise(r=>setTimeout(r,300));mv.cameraOrbit=orbit;mv.jumpCameraToGoal();await new Promise(r=>setTimeout(r,300));return trim(mv.toDataURL('image/png'))};
    return {main:await shot('215deg 55deg auto',1800,1400),side:await shot('90deg 84deg 70%',2800,1500)};
  }catch{throw new Error(FIELD.pics)}finally{mv.remove()}
}
async function trim(src){
  const im=new Image();im.src=src;await im.decode();
  const c=document.createElement('canvas'),W=c.width=im.width,H=c.height=im.height,x=c.getContext('2d');x.drawImage(im,0,0);
  const a=x.getImageData(0,0,W,H).data;let l=W,r=0,t=H,b=0;
  for(let y=0;y<H;y+=2)for(let i=0;i<W;i+=2)if(a[(y*W+i)*4+3]>8){l=Math.min(l,i);r=Math.max(r,i);t=Math.min(t,y);b=Math.max(b,y)}
  if(r<=l)throw 0;
  const k=Math.min(1,2400/(r-l)),o=document.createElement('canvas');o.width=Math.round((r-l)*k);o.height=Math.round((b-t)*k);o.getContext('2d').drawImage(c,l,t,r-l,b-t,0,0,o.width,o.height);
  return o.toDataURL('image/webp',.88);
}
const field=(id,label,attrs='',type='text')=>`<div class="field"><label for="of-${id}">${label}</label><input type="${type}" id="of-${id}" name="${id}" ${attrs}></div>`;
function view(el){
  el.innerHTML=`<form class="card" id="ofForm" novalidate><h2>Jauna klienta saite</h2>
  ${field('link','Konfiguratora saite','placeholder="https://…/explore#configurator?…" autocomplete="off"')}
  <div class="grid">${field('client','Klients (vārds vai uzņēmums)','maxlength="80" autocomplete="off"')}${field('no','Piedāvājuma numurs','maxlength="24" autocomplete="off"')}${field('validUntil','Derīgs līdz',`min="${day(0)}" value="${day(30)}"`,'date')}
  <div class="field"><label for="of-lang">Valoda</label><select id="of-lang" name="lang"><option value="en">EN</option><option value="lv">LV</option></select></div>
  ${field('contact','Kontaktpersona','maxlength="80"')}${field('phone','Telefons','maxlength="30" value="+371 29 990 568"')}${field('email','E-pasts','maxlength="120" value="sales@sparkboats.eu"')}${field('delivery','Piegāde (tukšs = pēc vienošanās)','maxlength="80"')}</div>
  <div class="bar"><button class="btn primary" type="submit" id="ofGo">Izveidot saiti</button><span class="note" id="ofMsg" role="status">Cenas nofiksējas saites izveides brīdī. Saiti var atvērt ikviens, kam tā ir.</span></div></form>
  <div class="card"><h2>Izveidotās saites</h2><div id="ofList"><p class="note">Ielādē…</p></div></div>`;
  const f=el.querySelector('#ofForm'),msg=el.querySelector('#ofMsg'),go=el.querySelector('#ofGo');
  fetch('/api/auth/me',{credentials:'same-origin'}).then(r=>r.json()).then(u=>{if(u.name&&!f.contact.value)f.contact.value=u.name}).catch(()=>{});
  f.addEventListener('submit',async e=>{
    e.preventDefault();go.disabled=true;msg.textContent='Veido saiti…';
    try{const b=Object.fromEntries(new FormData(f));b.link=b.link.trim();b.pics=await pics(b.link);const {id}=await api(b);
      msg.innerHTML=`Gatavs: <a href="${esc(href(id))}" target="_blank" rel="noopener">atvērt klienta lapu</a>`;f.link.value=f.client.value=f.no.value='';list(el)}
    catch(x){msg.textContent=x.message}
    go.disabled=false;
  });
  list(el);
}
async function list(el){
  const box=el.querySelector('#ofList');
  try{const {offers}=await api();
    box.innerHTML=offers.length?`<div class="scroll"><table><thead><tr><th>Nr.</th><th>Klients</th><th>Kopā, bez PVN</th><th>Derīgs līdz</th><th>Statuss</th><th></th></tr></thead><tbody>${offers.map(o=>`<tr><td>${esc(o.no)}</td><td>${esc(o.client)}</td><td>${esc(o.total.toLocaleString('lv-LV'))} €</td><td>${esc(dmy(o.validUntil))}</td><td><span class="tag ${STATE[o.state][1]}">${STATE[o.state][0]}</span></td><td><div class="bar">${o.state==='live'?`<a class="btn sm" href="${esc(href(o.id))}" target="_blank" rel="noopener">Atvērt</a><button class="btn sm" type="button" data-copy="${esc(o.id)}">Kopēt</button><button class="btn sm" type="button" data-off="${esc(o.id)}" data-no="${esc(o.no)}">Atsaukt</button>`:''}</div></td></tr>`).join('')}</tbody></table></div>`:'<p class="note" style="margin:0">Vēl nav nevienas saites.</p>';
    box.querySelectorAll('[data-copy]').forEach(b=>b.onclick=async()=>{try{await navigator.clipboard.writeText(href(b.dataset.copy));b.textContent='Nokopēts'}catch{b.textContent='Neizdevās'}});
    box.querySelectorAll('[data-off]').forEach(b=>b.onclick=async()=>{if(!confirm(`Atsaukt piedāvājumu ${b.dataset.no}? Klients to vairs neredzēs, un to nevar atjaunot.`))return;b.disabled=true;try{await api({revoke:b.dataset.off});list(el)}catch(x){b.disabled=false;b.textContent=x.message}});
  }catch(x){box.innerHTML=`<span class="tag bad">kļūda</span> ${esc(x.message)}`}
}
window.SPARK_VIEWS=Object.assign(window.SPARK_VIEWS||{},{piedavajumi:view});
})();
