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
 let inCfg=false;const hashTab=()=>mark(page==='explore'||page==='offers'?(/^#(inventory|offer)/.test(location.hash)?'boats':'build'):page==='bot'?(inCfg?'boats':'bot'):{'':'exp',index:'exp',experience:'exp','bot-faq':'faq','bot-contact':'mail'}[page]);
 const cfg=page==='bot'&&document.getElementById('configure');if(cfg)new IntersectionObserver(([e])=>{inCfg=e.isIntersecting;hashTab()},{rootMargin:'-50% 0px -50% 0px'}).observe(cfg);
 tabs.forEach(t=>t.addEventListener('click',()=>mark(t.dataset.tb)));addEventListener('hashchange',hashTab);addEventListener('pageshow',hashTab);hashTab();
 sh.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{setMob(false);closeAll();sync()}));
 {const f=()=>{sh.classList.toggle('solid',scrollY>40);sh.classList.toggle('scrolled',scrollY>40)};addEventListener('scroll',f,{passive:true});f()}
 /* Phone: language and sound move into the menu */
 const tools=sh.querySelector('.sh-tools'),mt=sh.querySelector('.sh-mob-tools'),mq=matchMedia('(max-width:1080px)');
 const place=()=>{if(!tools||!mt)return;const items=[...(mq.matches?tools:mt).querySelectorAll(':scope > select,:scope > #sound-toggle')];(mq.matches?items:items.reverse()).forEach(n=>mq.matches?mt.append(n):tools.prepend(n))};
 mq.addEventListener?.('change',place);place();
}
function current(){return html.lang==='lv'?'lv':'en'}
function label(){const l=current();document.querySelectorAll('[data-en][data-lv]').forEach(n=>{const v=n.dataset[l];if(n.textContent!==v)n.textContent=v});try{localStorage.setItem('sparkLang',l)}catch(e){}}
const own=document.getElementById('siteLang');
if(own){let l=new URLSearchParams(location.search).get('lang');if(!l)try{l=localStorage.getItem('sparkLang')}catch(e){}
 html.lang=l==='lv'?'lv':'en';own.value=html.lang;
 own.addEventListener('change',()=>{html.lang=own.value;history.replaceState(null,'','?lang='+own.value+location.hash)})}
new MutationObserver(label).observe(html,{attributes:true,attributeFilter:['lang']});label();
document.addEventListener('click',e=>{const a=e.target.closest('a[href]');if(!a||a.target==='_blank')return;const h=a.getAttribute('href');
 if(!/^(index|experience|explore|st330|terms-and-conditions|privacy-policy|about|faq|contact|bot|bot-faq|bot-contact)\.html/.test(h))return;const l=current();
 if(h.startsWith('explore.html')){if(/[?&]lang=/.test(h))return;const [b,hash='configurator']=h.split('#');a.href=b+'#'+hash+(hash.includes('?')?'&':'?')+'lang='+l}
 else{const [b,hash]=h.split('#');const u=new URL(b,location.href);u.searchParams.set('lang',l);a.href=u.pathname.split('/').pop()+u.search+(hash?'#'+hash:'')}},true);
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
