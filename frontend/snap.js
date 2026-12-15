/* Section snap by proximity: scrolling is free; when it stops within half a screen before the next section top (in the direction of travel), or just past one it arrived at, it glides there slowly and evenly. Scrolling away from a top is never pulled back. */
(()=>{if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;const m=document.querySelector('main'),h=document.documentElement;if(!m)return;
const vh=()=>innerHeight,max=()=>h.scrollHeight-innerHeight;
const targets=()=>{let o=[];[...m.children].forEach(e=>{if(e.offsetHeight<=0)return;if(e.classList.contains('lp-duo')&&innerWidth<1000)o.push(...e.children);else if(e.querySelector(':scope>.st-pin'))o.push(...e.querySelectorAll('.st-l'));else o.push(e)});return o.filter(e=>e.offsetHeight>0)};
const points=()=>{const t=targets(),M=max(),P=[];t.forEach((e,i)=>{const r=e.getBoundingClientRect(),top=r.top+scrollY;P.push(top)});return[...new Set(P.map(p=>Math.round(Math.max(p,0))).filter(p=>p<=M))].sort((a,b)=>a-b)};
let timer=0,touching=false,dir=0,ly=scrollY,gs=scrollY,raf=0;
const stop=()=>{if(raf){cancelAnimationFrame(raf);raf=0}};
const glide=to=>{stop();const from=scrollY,d=to-from,T=Math.min(1300,Math.max(650,Math.abs(d)*1.9)),t0=performance.now();
const step=n=>{const k=Math.min((n-t0)/T,1),e=.5-Math.cos(Math.PI*k)/2;scrollTo({top:from+d*e,behavior:'instant'});ly=scrollY;if(k<1)raf=requestAnimationFrame(step);else{raf=0;gs=ly=scrollY}};raf=requestAnimationFrame(step)};
const settle=()=>{timer=0;if(raf||touching||innerWidth<=900||!dir)return;const P=points(),y=scrollY,R=vh()*.5,B=vh()*.2,S=vh()*.1;
let c=dir>0?P.filter(p=>p>y+1&&p-y<=R)[0]:P.filter(p=>p<y-1&&y-p<=R).pop();
if(c===undefined)c=dir>0?P.filter(p=>p<y-1&&y-p<=B&&gs<p-S).pop():P.filter(p=>p>y+1&&p-y<=B&&gs>p+S)[0];
if(c!==undefined)glide(c);else gs=y};
const kick=()=>{clearTimeout(timer);timer=setTimeout(settle,120)};
addEventListener('scroll',()=>{if(raf)return;const y=scrollY;if(y!==ly){if(!timer)gs=ly;dir=y>ly?1:-1;ly=y}kick()},{passive:true});
['wheel','touchstart','keydown','mousedown'].forEach(t=>addEventListener(t,()=>{if(raf){stop();gs=ly=scrollY}},{passive:true}));
addEventListener('touchstart',()=>{touching=true},{passive:true});addEventListener('touchend',()=>{touching=false;kick()},{passive:true});addEventListener('touchcancel',()=>{touching=false;kick()},{passive:true});
})();
