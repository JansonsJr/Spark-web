'use strict';
// The SPARK login reveal, the same as in SPARK CRM (resources/js/Components/LoginReveal.vue): the next screen opens with the old one still on top,
// and the old one is swept off along 45 degrees from the top right corner, 650 ms, with a 2 px blue edge. Reduced motion: no movement.
// Load it first in <body>. Before leaving a page: REVEAL.keep(screen). The brand hub has its own copy (brand-hub/parnese.js in the SPARK repo).
window.REVEAL={keep(el){try{sessionStorage.sparkReveal='<style>*{box-sizing:border-box}</style>'+document.querySelector('style').outerHTML+el.outerHTML}catch{}}};
(()=>{
  let html='';try{html=sessionStorage.sparkReveal||'';sessionStorage.removeItem('sparkReveal')}catch{}
  if(!html||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  const bez=(x1,y1,x2,y2)=>x=>{const c=(a,b,t)=>3*a*t*(1-t)**2+3*b*t*t*(1-t)+t**3;let lo=0,hi=1;for(let i=0;i<24;i++){const m=(lo+hi)/2;c(x1,x2,m)<x?lo=m:hi=m}return c(y1,y2,(lo+hi)/2)};
  const sweep=bez(.7,0,.2,1),box=document.createElement('div');
  box.setAttribute('aria-hidden','true');box.style.cssText='position:fixed;inset:0;z-index:200;overflow:hidden;pointer-events:none';
  box.innerHTML='<div style="position:absolute;inset:0;background:#231F20"></div><div style="position:absolute;left:0;top:0;width:4000px;height:2px;margin-left:-2000px;background:#1770FF;opacity:0"></div>';
  const [old,edge]=box.children;old.attachShadow({mode:'open'}).innerHTML=html;document.body.prepend(box);
  const run=()=>{const W=innerWidth,H=innerHeight,E=[[[0,0],[W,0]],[[W,0],[W,H]],[[W,H],[0,H]],[[0,H],[0,0]]],t0=performance.now();
    const frame=now=>{const k=Math.min(1,Math.max(0,now-t0)/650),D=sweep(k)*(W+H),f=([x,y])=>W-x+y-D,pts=[],cut=[]; // the old screen stays where (W - x) + y >= D
      for(const [a,b] of E){if(f(a)>=0)pts.push(a);if(f(a)*f(b)<0){const u=f(a)/(f(a)-f(b)),p=[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u];pts.push(p);cut.push(p)}}
      old.style.clipPath=pts.length>2?`polygon(${pts.map(p=>p[0]+'px '+p[1]+'px').join()})`:'polygon(0 0,0 0,0 0)';
      if(cut.length===2){edge.style.transform=`translate(${(cut[0][0]+cut[1][0])/2}px,${(cut[0][1]+cut[1][1])/2}px) rotate(45deg)`;edge.style.opacity=1}else edge.style.opacity=0;
      k<1?requestAnimationFrame(frame):box.remove()};requestAnimationFrame(frame)};
  addEventListener('DOMContentLoaded',()=>Promise.race([Promise.all([document.fonts.ready,...[...old.shadowRoot.querySelectorAll('img')].map(i=>i.decode().catch(()=>{}))]),new Promise(r=>setTimeout(r,400))]).then(()=>requestAnimationFrame(run)));
})();
