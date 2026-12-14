/* Boat model pages: photo story that wipes from screen to screen, video in view, 3D model on demand. */
(()=>{const still=matchMedia('(prefers-reduced-motion:reduce)').matches,st=document.querySelector('.st');
const cl=(v,a,b)=>Math.max(a,Math.min(b,v));
if(st){const L=[...st.querySelectorAll('.st-l')],n=L.length,vids=[...st.querySelectorAll('video')];
 const play=l=>vids.forEach(v=>{const on=l.contains(v)&&v.offsetParent!==null;if(on){v.preload='auto';v.play().catch(()=>{})}else v.pause()});
 if(still||n<2)st.style.setProperty('--n',n);
 else{st.classList.add('pin');st.style.setProperty('--n',n);let q=false,cur=-1;
  const up=()=>{q=false;const r=st.getBoundingClientRect(),c=cl(-r.top/(r.height-innerHeight),0,1)*n;
   L.forEach((l,i)=>{const d=c-(i+.5),o=(i===0&&d<0)||(i===n-1&&d>0)?1:cl((.62-Math.abs(d))/.22,0,1);
    l.style.setProperty('--r',(i?cl((c-i+.25)/.5,0,1):1).toFixed(4));l.style.setProperty('--y',(-d*5).toFixed(2));l.style.setProperty('--z',cl(d+.5,0,1).toFixed(3));
    l.style.setProperty('--o',o.toFixed(3));l.style.setProperty('--ty',((i===0&&d<0)||(i===n-1&&d>0)?0:d*-70).toFixed(1));l.inert=o<.05});
   const k=r.bottom<0?n:cl(Math.floor(c+.25),0,n-1);if(k!==cur){cur=k;L[k]?play(L[k]):vids.forEach(v=>v.pause())}};
  addEventListener('scroll',()=>{if(!q){q=true;requestAnimationFrame(up)}},{passive:true});addEventListener('resize',()=>{cur=-1;up()});up()}}
const box=document.querySelector('[data-model]');
if(box)new IntersectionObserver((es,io)=>{if(!es[0].isIntersecting)return;io.disconnect();
 const s=document.createElement('script');s.type='module';s.src='vendor/model-viewer-4.4.0.min.js';document.head.append(s);
 const mv=document.createElement('model-viewer');mv.src=box.dataset.model;mv.alt=box.dataset.alt||'';
 for(const [k,v] of Object.entries({'camera-controls':'','disable-zoom':'','touch-action':'pan-y','interaction-prompt':'none','camera-orbit':'-38deg 76deg auto','shadow-intensity':'1','exposure':'1.05','environment-image':'neutral'}))mv.setAttribute(k,v);
 if(!still){mv.setAttribute('auto-rotate','');mv.setAttribute('rotation-per-second','12deg')}box.append(mv)},{rootMargin:'600px 0px'}).observe(box);
})();
