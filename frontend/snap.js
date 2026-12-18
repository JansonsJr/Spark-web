/* Desktop slide mode: one wheel gesture = one section top (sections taller than the screen step through in screen-sized parts) (pinned story sections step through their .st-l parts). Phones and reduced-motion scroll freely. */
(()=>{if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;const m=document.querySelector('main'),h=document.documentElement;if(!m)return;
const targets=()=>{let o=[];[...m.children].forEach(e=>{if(e.offsetHeight<=0||getComputedStyle(e).position==='fixed')return;if(e.querySelector(':scope>.st-pin'))o.push(...e.querySelectorAll('.st-l'));else o.push(e)});return o.filter(e=>e.offsetHeight>0&&!e.hasAttribute('data-ns'))};
const points=()=>{const M=h.scrollHeight-innerHeight,y=scrollY,off=parseFloat(getComputedStyle(h).scrollPaddingTop)||0,V=innerHeight-off,o=[];targets().forEach(e=>{const r=e.getBoundingClientRect(),t=Math.max(r.top+y-off,0),end=t+r.height-V;o.push(t);if(r.height>innerHeight+2){for(let p=t+V*.8;p<end;p+=V*.8)o.push(p);o.push(end)}});return[...new Set(o.map(Math.round).filter(p=>p<M).concat(M))].sort((a,b)=>a-b)};
/* Touch screens from 1000px (iPad): CSS scroll snap to the same sections (Jansons 2026-12-18: snap on iPad on every page) */
{const tq=matchMedia('(min-width:1000px)'),fine=matchMedia('(hover:hover) and (pointer:fine)'),st=document.createElement('style');document.head.append(st);
const touch=()=>{document.querySelectorAll('.sn-t').forEach(e=>e.classList.remove('sn-t'));if(!tq.matches||fine.matches){st.textContent='';return}targets().forEach(e=>e.classList.add('sn-t'));st.textContent='html{scroll-snap-type:y mandatory!important}.sn-t{scroll-snap-align:start;scroll-snap-stop:always}.sf,body>footer{scroll-snap-align:end}'};
touch();addEventListener('load',touch);tq.addEventListener?.('change',touch)}
let lock=0,last=0;
addEventListener('wheel',e=>{if(innerWidth<1000||e.ctrlKey||Math.abs(e.deltaX)>Math.abs(e.deltaY)||!e.deltaY)return;e.preventDefault();const n=Date.now(),gap=n-last;last=n;if(n<lock){lock=Math.max(lock,n+260);return}if(gap<150&&Math.abs(e.deltaY)<20)return;
const y=scrollY,P=points(),t=e.deltaY>0?P.find(p=>p>y+4):P.filter(p=>p<y-4).pop();if(t===undefined)return;lock=n+800;scrollTo({top:t,behavior:'smooth'})},{passive:false});
})();
