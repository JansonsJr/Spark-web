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
if(document.querySelector('.hd-fade')){const fd=document.querySelector('.hd-fade'),f=()=>{const e=[...document.querySelectorAll('.mp-light:not([hidden]),main .light,main .lp-faq,main .ab-faq')].find(e=>{const r=e.getBoundingClientRect();return r.height&&r.top<=36&&r.bottom>36});document.body.classList.toggle('hd-light',!!e);if(e){const c=getComputedStyle(e).backgroundColor;fd.style.setProperty('--hf',/, 0\)$|transparent/.test(c)?'#fff':c)}else{const d=[...document.querySelectorAll('main section,main form,.sf,footer')].find(x=>{const r=x.getBoundingClientRect();return r.height&&r.top<=36&&r.bottom>36&&!x.querySelector(':scope>video,:scope>picture,:scope>img')&&!/, 0\)$|transparent/.test(getComputedStyle(x).backgroundColor)});document.body.classList.toggle('hd-solid',!!d);if(d)fd.style.setProperty('--hf',getComputedStyle(d).backgroundColor)}};addEventListener('scroll',f,{passive:true});addEventListener('resize',f);f()}
/* Floating buttons on content pages: after the first screen, out of the way of forms and the footer */
{const b=document.querySelector('.pg .lp-bar');if(b){const f=()=>{const o=[...document.querySelectorAll('main form,.sf')].some(e=>{const r=e.getBoundingClientRect();return r.top<innerHeight-60&&r.bottom>0});b.classList.toggle('on',scrollY>innerHeight*.6&&!o)};addEventListener('scroll',f,{passive:true});addEventListener('resize',f);f()}}
function current(){return html.lang==='lv'?'lv':'en'}
function label(){const l=current();document.querySelectorAll('[data-en][data-lv]').forEach(n=>{const v=n.dataset[l];if(n.textContent!==v)n.textContent=v});try{localStorage.setItem('sparkLang',l)}catch(e){}}
const own=document.getElementById('siteLang');
if(own){let l=new URLSearchParams(location.search).get('lang');if(!l)l=html.dataset.lang;if(!l)try{l=localStorage.getItem('sparkLang')}catch(e){}
 html.lang=l==='lv'?'lv':'en';own.value=html.lang;
 own.addEventListener('change',()=>{html.lang=own.value;history.replaceState(null,'','?lang='+own.value+location.hash)})}
new MutationObserver(label).observe(html,{attributes:true,attributeFilter:['lang']});label();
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
