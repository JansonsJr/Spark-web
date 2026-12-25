/* Shared SPARK site chrome: mega menu, mobile menu, overlay header, EN/LV labels, language carried between pages, reveal animations. */
(()=>{
const html=document.documentElement;
const sh=document.querySelector('.sh');
if(sh){
 const burger=sh.querySelector('.sh-burger'),mob=sh.querySelector('.sh-mob'),groups=[...sh.querySelectorAll('.mm')];
 const tog=g=>g.querySelector('.mm-tog')||g.querySelector('.mm-btn');
 const closeAll=except=>groups.forEach(g=>{if(g!==except){g.classList.remove('open');tog(g).setAttribute('aria-expanded','false')}});
 const sync=()=>sh.classList.toggle('menu-open',groups.some(g=>g.classList.contains('open'))||sh.classList.contains('mob'));
 groups.forEach(g=>{const b=tog(g);let t;
  const open=()=>{clearTimeout(t);closeAll(g);g.classList.add('open');b.setAttribute('aria-expanded','true');sync()};
  const close=()=>{t=setTimeout(()=>{g.classList.remove('open');b.setAttribute('aria-expanded','false');sync()},140)};
  b.addEventListener('click',()=>g.classList.contains('open')?(g.classList.remove('open'),b.setAttribute('aria-expanded','false'),sync()):open());
  const l=g.querySelector('a.mm-btn');if(l&&l!==b&&!matchMedia('(hover:hover)').matches)l.addEventListener('click',e=>{e.preventDefault();b.click()});
  if(matchMedia('(hover:hover)').matches){g.addEventListener('mouseenter',open);g.addEventListener('mouseleave',close)}
  g.addEventListener('focusout',e=>{if(!g.contains(e.relatedTarget))close()})});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeAll();setMob(false);sync()}});
 document.addEventListener('click',e=>{if(!sh.contains(e.target)){closeAll();sync()}});
 const tbm=sh.querySelector('.tb-menu');
 function setMob(on){sh.classList.toggle('mob',on);burger?.setAttribute('aria-expanded',String(on));tbm?.setAttribute('aria-expanded',String(on));mob?.setAttribute('aria-hidden',String(!on));document.body.classList.toggle('menu-lock',on);sync()}
 burger?.addEventListener('click',()=>setMob(!sh.classList.contains('mob')));
 tbm?.addEventListener('click',()=>setMob(!sh.classList.contains('mob')));
 /* Active tab in the mobile bar: by page, by hash on the configurator page, by section on the BOT page */
 const tabs=sh.querySelectorAll('.tb-i[data-tb]'),page=location.pathname.split('/').pop().replace('.html','');
 const mark=k=>tabs.forEach(t=>t.dataset.tb===k?t.setAttribute('aria-current','page'):t.removeAttribute('aria-current'));
 let inCfg=false;const hashTab=()=>mark(page==='explore'||page==='offers'?(/^#(inventory|offer(?!.*config=))/.test(location.hash)?'boats':'build'):page==='bot'?(inCfg?'boats':'bot'):{'':'exp',index:'exp',experience:'exp',st330:'boats',st270:'boats','bot-faq':'faq','bot-contact':'mail'}[page]);
 const cfg=page==='bot'&&document.getElementById('configure');if(cfg)new IntersectionObserver(([e])=>{inCfg=e.isIntersecting;hashTab()},{rootMargin:'-50% 0px -50% 0px'}).observe(cfg);
 tabs.forEach(t=>t.addEventListener('click',()=>mark(t.dataset.tb)));addEventListener('hashchange',hashTab);addEventListener('pageshow',hashTab);hashTab();
 sh.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{if(a.matches('.mm-btn')&&a.parentNode.querySelector('.mm-tog')&&!matchMedia('(hover:hover)').matches)return;setMob(false);closeAll();sync()}));
 {const f=()=>{sh.classList.toggle('solid',scrollY>40);sh.classList.toggle('scrolled',scrollY>40)};addEventListener('scroll',f,{passive:true});f()}
 /* Phone: language and sound move into the menu */
 const tools=sh.querySelector('.sh-tools'),mt=sh.querySelector('.sh-mob-tools'),mq=matchMedia('(max-width:1080px)');
 const place=()=>{if(!tools||!mt)return;const items=[...(mq.matches?tools:mt).querySelectorAll(':scope > select,:scope > #sound-toggle')];(mq.matches?items:items.reverse()).forEach(n=>mq.matches?mt.append(n):tools.prepend(n))};
 mq.addEventListener?.('change',place);place();
}
/* Phone header: dark marks over light sections, white over photos */
// Menu without a bar (body.hd-clear): a dark photo/video section is under it and that section's own text is not. ST pages keep the bar, their photos are too bright for white links.
if(sh&&!sh.classList.contains('light')&&!document.body.matches('.mp,.tpg')){let q=0;const f=()=>{q=0;const h=innerWidth>1080?72:60;
 const busy=[...document.querySelectorAll('main section,.sf,footer')].some(s=>{const r=s.getBoundingClientRect();if(!r.height||r.top>=h||r.bottom<=0)return false;if(s.matches('.light,.lp-faq,.ab-faq,.mp-light'))return true;
  let t=1e9,b=-1e9;for(const e of s.querySelectorAll('h1,h2,h3,h4,p,a,button,input,textarea,li,dt,dd,small,span,b,summary,img,model-viewer')){const c=e.getBoundingClientRect();if(!c.height||e.tagName==='IMG'&&c.width>=innerWidth*.98)continue;t=Math.min(t,c.top);b=Math.max(b,c.bottom)}return t<h&&b>0});
 document.body.classList.toggle('hd-clear',!busy)},go=()=>{q||(q=requestAnimationFrame(f))};addEventListener('scroll',go,{passive:true});addEventListener('resize',go);addEventListener('load',go);f()}
if(document.querySelector('.hd-fade')){const fd=document.querySelector('.hd-fade'),f=()=>{const e=[...document.querySelectorAll('.mp-light:not([hidden]),main .light,main .lp-faq,main .ab-faq')].find(e=>{const r=e.getBoundingClientRect();return r.height&&r.top<=36&&r.bottom>36});document.body.classList.toggle('hd-light',!!e);if(e){const c=getComputedStyle(e).backgroundColor;fd.style.setProperty('--hf',/, 0\)$|transparent/.test(c)?'#fff':c)}else{const d=[...document.querySelectorAll('main section,main form,.sf,footer')].find(x=>{const r=x.getBoundingClientRect();return r.height&&r.top<=36&&r.bottom>36&&!x.querySelector(':scope>video,:scope>picture,:scope>img')&&!/^rgba|transparent/.test(getComputedStyle(x).backgroundColor)});document.body.classList.toggle('hd-solid',!!d);if(d)fd.style.setProperty('--hf',getComputedStyle(d).backgroundColor)}};addEventListener('scroll',f,{passive:true});addEventListener('resize',f);f()}
/* Floating buttons on content pages: after the first screen, out of the way of forms and the footer */
{const b=document.querySelector('.pg .lp-bar');if(b){const f=()=>{const o=[...document.querySelectorAll('main form,.sf')].some(e=>{const r=e.getBoundingClientRect();return r.top<innerHeight-60&&r.bottom>0});b.classList.toggle('on',scrollY>innerHeight*.6&&!o)};addEventListener('scroll',f,{passive:true});addEventListener('resize',f);f()}}
function current(){return html.lang==='lv'?'lv':'en'}
function label(){const l=current();document.querySelectorAll('[data-en][data-lv]').forEach(n=>{const v=n.dataset[l];if(n.textContent!==v)n.textContent=v});try{localStorage.setItem('sparkLang',l)}catch(e){}}
const own=document.getElementById('siteLang');
if(own){let l=new URLSearchParams(location.search).get('lang');if(!l)l=html.dataset.lang;if(!l)try{l=localStorage.getItem('sparkLang')}catch(e){}
 html.lang=l==='lv'?'lv':'en';own.value=html.lang;
 own.addEventListener('change',()=>{html.lang=own.value;history.replaceState(null,'','?lang='+own.value+location.hash)})}
new MutationObserver(label).observe(html,{attributes:true,attributeFilter:['lang']});label();
/* Saved configurator build (explore.html writes spark-build-<model>): buttons say Continue, ST technical pictures show the build */
{const get=m=>{try{return JSON.parse((localStorage.getItem('spark-build-'+m)||'null').replaceAll('"//media','"/media'))}catch(e){return null}},last=()=>{try{return localStorage.getItem('spark-build-last')||'st330'}catch(e){return 'st330'}};
 const ctas=[...document.querySelectorAll('a[href*="explore#configurator"]')].filter(a=>!/config=|colour=/.test(a.getAttribute('href'))&&!a.children.length&&a.dataset.en&&!a.closest('.pk-acts'));
 ctas.forEach(a=>{a.dataset.en0=a.dataset.en;a.dataset.lv0=a.dataset.lv});
 const cta=()=>ctas.forEach(a=>{const m=/model=st270/.test(a.getAttribute('href'))?'st270':last(),M=m.toUpperCase(),hd=a.classList.contains('sh-cta'),short=hd||a.closest('.lp-bar,.sb-bar,.sx-bar')||a.dataset.en0.length<=9,on=!!get(m);
  a.dataset.en=!on?a.dataset.en0:hd?'Continue build':short?'Continue':'Continue your '+M;a.dataset.lv=!on?a.dataset.lv0:hd?'Turpināt konfigurēt':short?'Turpināt':'Turpināt savu '+M;a.textContent=a.dataset[current()]});
 const spec=()=>{document.querySelectorAll('.sx[data-for]').forEach(sec=>{const m=sec.dataset.for,s=get(m);sec.querySelectorAll('.sx-layer,.sx-mine').forEach(e=>e.remove());
  sec.querySelectorAll('img[data-src0]').forEach(i=>{i.src=i.dataset.src0;i.removeAttribute('data-src0')});if(!s||!s.pics)return;let n=0;
  sec.querySelectorAll('img').forEach(i=>{const v=(i.getAttribute('src')||'').match(/-spec-(angle|side|front|back)\.webp/);if(!v||!s.pics[v[1]])return;const [base,...lay]=s.pics[v[1]];i.dataset.src0=i.getAttribute('src');i.src=base;i.parentNode.classList.add('sx-pic');lay.forEach(u=>{const l=document.createElement('img');l.className='sx-layer';l.src=u;l.alt='';l.setAttribute('aria-hidden','true');i.after(l)});n++});
  });spec3d()};
 /* ST330 technical data: first picture becomes a 3D model in the saved colours (desktop only) */
 let smv=null;const HULL={'jurmala-white':'#f1f0ea','kolka-black':'#202428','liepaja-grey':'#383e42','daugava-blue':'#24465f'},DECK={'light-grey':'#b8bcbc','dark-grey':'#4a4f53',black:'#1c1e20'};
 const paint3d=()=>{if(!smv||!smv.model)return;const s=get('st330'),q=new URLSearchParams(((s&&s.h)||'').split('?')[1]||''),cfg=(q.get('config')||'').split(','),own=cfg.includes('softNonskidCustom'),cu=cfg.includes('hullCustomColour')&&/^[0-9a-f]{6}$/i.test(q.get('custom')||''),hex=cu?'#'+q.get('custom'):HULL[q.get('colour')]||HULL['jurmala-white'],trim=own?'#b0783f':cfg.includes('softNonskidStandard')&&DECK[q.get('deck')]||DECK['light-grey'],mat=n=>smv.model.materials.find(x=>x.name===n);
  for(const [n,c] of [['Hull',hex],['HullIn',hex],['Deck',hex],['White',hex],['HullLogo',parseInt(hex.slice(3,5),16)<110?'#c9ced1':'#1d1712'],['Trim',trim],['Floor',trim],['CornerEdge',trim],['CornerPad',own?'#1b1c1d':trim],['PadEdge',own?'#141516':trim],['Groove',own?'#4a2a12':trim],['Logo','#1d1712']]){const m=mat(n);if(m)m.pbrMetallicRoughness.setBaseColorFactor(c)}
  for(const [n,on] of [['Logo',own],['Wheels',s?cfg.includes('railblazaBeachWheel'):true],['Net',cfg.includes('meshBagsSet')],['NetClip',cfg.includes('meshBagsSet')]]){const m=mat(n);if(!m)continue;const f=[...m.pbrMetallicRoughness.baseColorFactor];f[3]=on?1:0;m.setAlphaMode(on?'OPAQUE':'MASK');m.pbrMetallicRoughness.setBaseColorFactor(f)}};
 const spec3d=()=>{if(smv){paint3d();return}const a=document.querySelector('.sx[data-for="st330"] .sx-a');if(!a||!matchMedia('(min-width:1000px)').matches)return;
  const load=()=>{if(!customElements.get('model-viewer')&&!document.querySelector('script[src*=model-viewer]')){const sc=document.createElement('script');sc.type='module';self.ModelViewerElement=self.ModelViewerElement||{meshoptDecoderLocation:'/vendor/meshopt_decoder.js'};sc.src='/vendor/model-viewer-4.4.0.min.js';document.head.append(sc)}
   customElements.whenDefined('model-viewer').then(()=>{if(smv)return;smv=document.createElement('model-viewer');smv.className='sx-3d';smv.src='/models/st330-v14.glb';smv.alt='SPARK ST330 3D model';
    for(const [k,v] of Object.entries({'camera-controls':'','disable-zoom':'','interaction-prompt':'none','camera-orbit':'35deg 60deg 70%','min-camera-orbit':'auto auto 70%','shadow-intensity':'1','exposure':'1.05','environment-image':'neutral'}))smv.setAttribute(k,v);
    smv.addEventListener('load',()=>{paint3d();a.classList.add('sx-ready')});a.append(smv)})};
  new IntersectionObserver((es,o)=>{if(es[0].isIntersecting){o.disconnect();load()}},{rootMargin:'600px 0px'}).observe(a)};
 cta();spec();addEventListener('storage',e=>{if(e.key&&e.key.startsWith('spark-build-')){cta();spec()}});
 addEventListener('pageshow',e=>{if(e.persisted){cta();spec()}})}

document.addEventListener('click',e=>{const a=e.target.closest('a[href]');if(!a||a.target==='_blank')return;const h=a.getAttribute('href');
 const m=h.match(/^\/(index|experience|explore|st330|st270|terms-and-conditions|privacy-policy|about|faq|contact|bot|bot-faq|bot-contact)?([?#].*)?$/);if(!m)return;const l=current();
 if(m[1]==='explore'){if(/[?&]lang=/.test(h))return;const [b,hash='configurator']=h.split('#');a.href=b+'#'+hash+(hash.includes('?')?'&':'?')+'lang='+l}
 else{const [b,hash]=h.split('#');const u=new URL(b,location.href);u.searchParams.set('lang',l);a.href=u.pathname+u.search+(hash?'#'+hash:'')}},true);
/* Footer link "Cookies": scroll to the cookie section in the language shown */
{const go=()=>location.hash==='#cookies'&&document.querySelector(`[data-l=${current()}] .ck-h`)?.scrollIntoView();addEventListener('hashchange',go);go()}
/* Cookie choice. Fill in the IDs to switch tracking on: the banner then appears, and nothing loads from Google before the visitor agrees. */
const TAGS={ga:'',ads:''}; // ga:'G-XXXXXXX' (Analytics), ads:'AW-XXXXXXX' (Google Ads)
if(TAGS.ga||TAGS.ads){
 const KEY='sparkConsent',YEAR=31536e6;let c=null,box=null;
 try{c=JSON.parse(localStorage.getItem(KEY));if(c&&Date.now()-c.t>YEAR)c=null}catch(e){}
 const run=()=>{const ids=[c.stats&&TAGS.ga,c.ads&&TAGS.ads].filter(Boolean);if(!ids.length)return;
  window.dataLayer=window.dataLayer||[];window.gtag=function(){dataLayer.push(arguments)};
  const s=c.stats?'granted':'denied',a=c.ads?'granted':'denied';gtag('consent','default',{analytics_storage:s,ad_storage:a,ad_user_data:a,ad_personalization:a});
  gtag('js',new Date());ids.forEach(i=>gtag('config',i));const n=document.createElement('script');n.async=true;n.src='https://www.googletagmanager.com/gtag/js?id='+ids[0];document.head.append(n)};
 const save=(stats,ads)=>{const had=c;c={stats,ads,t:Date.now()};try{localStorage.setItem(KEY,JSON.stringify(c))}catch(e){}box.remove();box=null;
  if(had&&(had.stats||had.ads)){const h=location.hostname.split('.').slice(-2).join('.');document.cookie.split(';').map(x=>x.split('=')[0].trim()).filter(x=>/^_(ga|gid|gcl|gac)/.test(x)).forEach(x=>['',';domain=.'+h].forEach(d=>document.cookie=x+'=;path=/;max-age=0'+d));location.reload()}else run()};
 const ask=()=>{if(box)return;const w=(en,lv)=>current()==='lv'?lv:en,t=(en,lv)=>`<span data-en="${en}" data-lv="${lv}">${w(en,lv)}</span>`,b=(k,en,lv)=>`<button type="button" data-c="${k}" data-en="${en}" data-lv="${lv}">${w(en,lv)}</button>`;
  box=document.createElement('section');box.className='ck';box.setAttribute('aria-label',w('Cookies','Sīkdatnes'));
  box.innerHTML='<p>'+t('May we use cookies to count visits and measure our ads? The site works the same without them.','Vai drīkstam izmantot sīkdatnes, lai skaitītu apmeklējumus un mērītu reklāmu? Vietne darbojas tāpat arī bez tām.')+' <a href="/privacy-policy#cookies">'+t('Read more','Uzzināt vairāk')+'</a></p>'
   +(TAGS.ga?`<label><input type="checkbox" name="stats"${c&&c.stats?' checked':''}>${t('Statistics','Statistika')}</label>`:'')+(TAGS.ads?`<label><input type="checkbox" name="ads"${c&&c.ads?' checked':''}>${t('Advertising','Reklāma')}</label>`:'')
   +'<div>'+b('no','Reject all','Noraidīt visas')+b('yes','Accept all','Piekrist visām')+b('save','Save my choice','Saglabāt izvēli')+'</div>';
  box.addEventListener('click',e=>{const k=e.target.dataset.c;if(!k)return;const on=n=>!!box.querySelector(`[name=${n}]`)?.checked;k==='yes'?save(!!TAGS.ga,!!TAGS.ads):k==='no'?save(false,false):save(on('stats'),on('ads'))});document.body.append(box)};
 document.querySelectorAll('.ck-open').forEach(x=>{x.hidden=false;x.addEventListener('click',ask)});
 document.querySelectorAll('.ck-link').forEach(x=>x.addEventListener('click',e=>{e.preventDefault();ask()}));
 if(!html.classList.contains('sp-in-frame'))c?run():ask();
}
/* Autoplay muted clips only while visible */
const vids=document.querySelectorAll('video[data-autoplay]');if(vids.length&&'IntersectionObserver'in window){const vo=new IntersectionObserver(es=>es.forEach(x=>{const v=x.target;if(x.isIntersecting){v.play().catch(()=>{})}else v.pause()}),{threshold:.25});vids.forEach(v=>vo.observe(v))}
/* Footage: tap a clip to play or pause it */
document.querySelectorAll('.sb-clip').forEach(b=>{const v=b.querySelector('video');const st=()=>b.classList.toggle('playing',!v.paused);v.addEventListener('play',st);v.addEventListener('pause',st);b.addEventListener('click',()=>v.paused?v.play().catch(()=>{}):v.pause())});
/* Reveal on scroll and count-up numbers ([data-rv], [data-count]) */
const els=document.querySelectorAll('[data-rv],[data-count],.g-track');if(!els.length)return;
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
function count(el){const to=parseFloat(el.dataset.count),dec=(el.dataset.count.split('.')[1]||'').length,t0=performance.now(),d=1400;
 const step=t=>{const k=Math.min(1,(t-t0)/d),e=1-Math.pow(1-k,3);el.firstChild.nodeValue=(to*e).toFixed(dec);if(k<1)requestAnimationFrame(step)};
 if(!el.firstChild)el.textContent='0';requestAnimationFrame(step)}
const io=new IntersectionObserver(es=>es.forEach(x=>{if(!x.isIntersecting)return;const el=x.target;io.unobserve(el);el.classList.add('in');if(el.dataset.count&&!reduce)count(el)}),{threshold:.2,rootMargin:'0px 0px -8% 0px'});
els.forEach(el=>io.observe(el));
})();
/* BOT phone bar: the active tab follows the section on screen and the tab just pressed */
(()=>{const bq=document.querySelector('.bq');if(!bq)return;
const tabs=[...bq.querySelectorAll('.bq-i:not(.bq-go)')],mark=t=>tabs.forEach(x=>x===t?x.setAttribute('aria-current','page'):x.removeAttribute('aria-current'));
tabs.forEach(t=>t.addEventListener('click',()=>mark(t)));
const secs=['configure','tech'].map(i=>document.getElementById(i)).filter(Boolean);if(!secs.length)return;
let lock=0;tabs[1].addEventListener('click',()=>{lock=Date.now()+900});tabs[0].addEventListener('click',()=>{lock=Date.now()+900});
const f=()=>{if(Date.now()<lock)return;const m=innerHeight/2;mark(secs.some(s=>{const r=s.getBoundingClientRect();return r.top<=m&&r.bottom>m})?tabs[1]:tabs[0])};
addEventListener('scroll',f,{passive:true});addEventListener('pageshow',f);f()})();
/* Divider lines get the cut-corner tick at their right end (see .tk-l in site.css). */
(()=>{const S='.ed-f,.pk-name,.lp-faq-list,.st-p,.st-f,.ab-pts li,.rg-in>dl,.hl-z dl,.hl-s>ul,.tech-facts,.ht-stats li';const run=()=>document.querySelectorAll(S).forEach(e=>{if(e.classList.contains('tk-l'))return;const c=getComputedStyle(e);if(!parseFloat(c.borderTopWidth)||c.backgroundImage!=='none')return;e.style.setProperty('--lc',c.borderTopColor);e.classList.add('tk-l')});document.readyState==='loading'?document.addEventListener('DOMContentLoaded',run):run()})();
/* In-page links (logo -> #top etc.): CSS scroll snap with scroll-snap-stop:always makes iPad Safari stop at the next section, so switch snap off until the jump ends. */
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[href^="#"]');if(!a)return;const id=a.getAttribute('href').slice(1);const el=id?document.getElementById(id):null;if(!el)return;
 const h=document.documentElement;if(getComputedStyle(h).scrollSnapType.indexOf('mandatory')<0)return;e.preventDefault();
 const top=id==='top'?0:Math.max(0,el.getBoundingClientRect().top+scrollY);h.style.scrollSnapType='none';scrollTo({top,behavior:'smooth'});
 let last=-1,n=0;const done=()=>{h.style.scrollSnapType='';if(history.replaceState)history.replaceState(null,'','#'+id)};
 const tick=()=>{const y=scrollY;if(Math.abs(y-top)<2||n>90||(y===last&&n>10)){done();return}last=y;n++;requestAnimationFrame(tick)};requestAnimationFrame(tick)});
/* Enquiry forms: when /api/lead is connected to the CRM they send there (window.sparkLead); otherwise each form keeps opening the email app. */
(()=>{const forms=document.querySelectorAll('#lpForm,#abForm');if(!forms.length&&!window.SPARK)return;
const w=(en,lv)=>document.documentElement.lang==='lv'?lv:en;
const send=async(f,st,lead,mail)=>{const b=f.querySelector('[type=submit]');if(b.disabled)return;const label=b.innerHTML;b.disabled=true;b.textContent=w('Sending…','Sūta…');let ok=false,offer,later=false,mailed=false;const st270=lead.model==='ST270'; // not for sale yet: a place in the queue, never an offer
 try{const r=await fetch('/api/lead',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({...lead,website:f.elements.website.value,newsletter:f.elements.newsletter.checked,locale:w('en','lv')})});ok=r.status===201||r.status===202;if(ok){const x=await r.json();later=!!x.link;mailed=x.emailed===true;offer=x.offer_token||x.link}}catch{}
 b.disabled=false;b.innerHTML=label;const el=(tag,text,o)=>Object.assign(document.createElement(tag),{textContent:text},o);
 // Sent: the confirmation takes the place of the fields (.is-sent in ds.css), because on a phone the line under the button is out of view.
 if(ok){const d=f.closest('dialog');if(!d)f.style.minHeight=f.offsetHeight+'px';f.reset();f.classList.add('is-sent');st.classList.add('sent');
  st.replaceChildren(...st270?[el('strong',w('You are on the list.','Esat pieteikušies rindā.')),el('span',w('Thank you for your interest in the SPARK ST270. We have added you to the queue for information and will contact you soon.','Paldies par interesi par SPARK ST270! Esat rindā uz informācijas saņemšanu, un drīzumā ar jums sazināsimies.')),el('span',w('This model is not available yet. We plan to offer it from June 2027.','Šis modelis vēl nav pieejams. Plānojam, ka tas būs pieejams no 2027. gada jūnija.'))]
   :[el('strong',w('Enquiry sent.','Pieprasījums nosūtīts.')),el('span',w('Thank you. We have received your enquiry.','Paldies! Esam saņēmuši jūsu pieprasījumu.'))]);
  if(mailed)st.append(el('span',st270?w('We have also sent a confirmation to your email.','Apstiprinājumu nosūtījām arī uz jūsu e-pastu.'):w('We have also sent the link to your email.','Saiti nosūtījām arī uz jūsu e-pastu.')));
  if(st270)later=offer=null;
  if(later)st.append(el('span',w('Your offer is being prepared. It will open at your personal link, so please save it.','Piedāvājums tiek gatavots. Tas atvērsies jūsu personīgajā saitē, tāpēc saglabājiet to.')));
  if(offer)st.append(el('a',later?w('Open my link','Atvērt manu saiti'):w('View your indicative offer','Skatīt indikatīvo piedāvājumu'),{href:'/offers/'+offer+'?lang='+w('en','lv'),className:b.className}));
  if(d){st.append(el('button',w('Close','Aizvērt'),{type:'button',className:'btn secondary',onclick:()=>d.close()}));d.scrollTop=0;d.addEventListener('close',()=>{f.classList.remove('is-sent');st.classList.remove('sent');st.replaceChildren()},{once:true})}
  else f.scrollIntoView({block:'center'});return true}
 // Not sent: the same message, ready in the visitor's email app. A link, because a browser may block opening the app this long after the click.
 st.replaceChildren(el('span',w('We could not send it automatically. Please send the same message by email.','Automātiski nosūtīt neizdevās. Lūdzu, nosūtiet to pašu ziņu e-pastā.')),el('a',w('Open the ready email','Atvērt gatavu e-pastu'),{href:mail,className:'btn secondary',style:'display:flex;margin-top:12px'}));st.scrollIntoView({block:'center'})};
fetch('/api/lead').then(r=>r.ok?r.json():{}).then(x=>{if(!x.on)return;window.sparkLead=send;
 forms.forEach(f=>{const s=f.querySelector('small');s.setAttribute('role','status');s.dataset.en='Your enquiry goes straight to the SPARK team.';s.dataset.lv='Pieprasījums nonāks tieši pie SPARK komandas.';s.textContent=w(s.dataset.en,s.dataset.lv)});
 dispatchEvent(new Event('sparklead'))}).catch(()=>{})})();
