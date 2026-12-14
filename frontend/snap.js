/* Section snap with a dead zone: a small scroll moves freely; scrolling a bit more (>= T from the last rest point) glides to the next section point. */
(()=>{if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;const m=document.querySelector('main'),h=document.documentElement;if(!m)return;
const vh=()=>innerHeight,max=()=>h.scrollHeight-innerHeight;
const targets=()=>{let o=[];[...m.children].forEach(e=>{if(e.offsetHeight<=0)return;if(e.classList.contains('lp-duo')&&innerWidth<1000)o.push(...e.children);else if(e.querySelector(':scope>.st-pin'))o.push(...e.querySelectorAll('.st-l'));else o.push(e)});return o.filter(e=>e.offsetHeight>0)};
const points=()=>{const t=targets(),M=max(),P=[];t.forEach((e,i)=>{const r=e.getBoundingClientRect(),top=r.top+scrollY,hh=r.height,last=i===t.length-1;if(hh<vh()*.85)P.push(top+hh/2-vh()/2);else{P.push(top);if(!last&&hh>vh()+4)P.push(top+hh-vh())}});return[...new Set(P.map(p=>Math.round(Math.min(Math.max(p,0),M))))].sort((a,b)=>a-b)};
let anchor=null,timer=0,touching=false;
const near=(P,y)=>P.reduce((a,p)=>Math.abs(p-y)<Math.abs(a-y)?p:a,P[0]);
const settle=()=>{if(touching||innerWidth<=900)return;const P=points();if(!P.length)return;const y=scrollY;if(anchor===null){anchor=near(P,y);return}
const T=Math.min(vh()*.18,160),d=y-anchor;if(Math.abs(d)<T)return;
const f=P.filter(p=>d>0?p>anchor+2:p<anchor-2);if(!f.length)return;const to=near(f,y);anchor=to;if(Math.abs(to-y)>1)scrollTo({top:to,behavior:'smooth'})};
const kick=()=>{clearTimeout(timer);timer=setTimeout(settle,140)};
addEventListener('scroll',kick,{passive:true});addEventListener('touchstart',()=>{touching=true},{passive:true});addEventListener('touchend',()=>{touching=false;kick()},{passive:true});addEventListener('touchcancel',()=>{touching=false;kick()},{passive:true});
addEventListener('resize',()=>{anchor=null;kick()});addEventListener('load',()=>{anchor=null;kick()});setTimeout(()=>{anchor=null;kick()},400);
})();
