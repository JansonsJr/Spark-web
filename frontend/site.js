/* Shared SPARK site chrome: burger menu, overlay header, EN/LV labels, language carried between pages. */
(()=>{
const sh=document.querySelector('.sh');if(!sh)return;
const html=document.documentElement;
const burger=sh.querySelector('.sh-burger');
if(burger)burger.addEventListener('click',()=>{const o=sh.classList.toggle('open');burger.setAttribute('aria-expanded',String(o))});
sh.querySelectorAll('.sh-nav a').forEach(a=>a.addEventListener('click',()=>{sh.classList.remove('open');burger?.setAttribute('aria-expanded','false')}));
if(sh.classList.contains('overlay')){const f=()=>sh.classList.toggle('solid',scrollY>40);addEventListener('scroll',f,{passive:true});f()}
function current(){return html.lang==='lv'?'lv':'en'}
function label(){const l=current();document.querySelectorAll('[data-en][data-lv]').forEach(n=>{const v=n.dataset[l];if(n.textContent!==v)n.textContent=v});try{localStorage.setItem('sparkLang',l)}catch(e){}}
/* Pages without their own language logic (about, faq, contact, bot) */
const own=document.getElementById('siteLang');
if(own){let l=new URLSearchParams(location.search).get('lang');if(!l)try{l=localStorage.getItem('sparkLang')}catch(e){}
 html.lang=l==='lv'?'lv':'en';own.value=html.lang;
 own.addEventListener('change',()=>{html.lang=own.value;history.replaceState(null,'','?lang='+own.value+location.hash)})}
new MutationObserver(label).observe(html,{attributes:true,attributeFilter:['lang']});label();
/* Carry the language to the next page */
document.addEventListener('click',e=>{const a=e.target.closest('a[href]');if(!a||a.target==='_blank')return;const h=a.getAttribute('href');
 if(!/^(index|experience|explore|about|faq|contact|bot)\.html/.test(h))return;const l=current();
 if(h.startsWith('explore.html')){if(/[?&]lang=/.test(h))return;const [b,hash='configurator']=h.split('#');a.href=b+'#'+hash+(hash.includes('?')?'&':'?')+'lang='+l}
 else{const [b,hash]=h.split('#');const u=new URL(b,location.href);u.searchParams.set('lang',l);a.href=u.pathname.split('/').pop()+u.search+(hash?'#'+hash:'')}},true);
})();
