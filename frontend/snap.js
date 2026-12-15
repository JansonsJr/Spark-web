/* Section snap by proximity: scrolling is free; when it stops within 35% of a screen before the next section point in the direction of travel, it glides there. Never pulls back. */
(()=>{if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;const m=document.querySelector('main'),h=document.documentElement;if(!m)return;
const vh=()=>innerHeight,max=()=>h.scrollHeight-innerHeight;
const targets=()=>{let o=[];[...m.children].forEach(e=>{if(e.offsetHeight<=0)return;if(e.classList.contains('lp-duo')&&innerWidth<1000)o.push(...e.children);else if(e.querySelector(':scope>.st-pin'))o.push(...e.querySelectorAll('.st-l'));else o.push(e)});return o.filter(e=>e.offsetHeight>0)};
const points=()=>{const t=targets(),M=max(),P=[];t.forEach((e,i)=>{const r=e.getBoundingClientRect(),top=r.top+scrollY;P.push(top)});return[...new Set(P.map(p=>Math.round(Math.max(p,0))).filter(p=>p<=M))].sort((a,b)=>a-b)};
let timer=0,touching=false,dir=0,ly=scrollY;
const settle=()=>{if(touching||innerWidth<=900||!dir)return;const P=points(),y=scrollY,R=vh()*.35;
const c=dir>0?P.filter(p=>p>y+1&&p-y<=R)[0]:P.filter(p=>p<y-1&&y-p<=R).pop();if(c!==undefined)scrollTo({top:c,behavior:'smooth'})};
const kick=()=>{clearTimeout(timer);timer=setTimeout(settle,140)};
addEventListener('scroll',()=>{const y=scrollY;if(y!==ly){dir=y>ly?1:-1;ly=y}kick()},{passive:true});addEventListener('touchstart',()=>{touching=true},{passive:true});addEventListener('touchend',()=>{touching=false;kick()},{passive:true});addEventListener('touchcancel',()=>{touching=false;kick()},{passive:true});
})();
