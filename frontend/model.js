/* Boat model pages: 3D model on demand. */
(()=>{const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const box=document.querySelector('[data-model]');
if(box)new IntersectionObserver((es,io)=>{if(!es[0].isIntersecting)return;io.disconnect();
 const s=document.createElement('script');s.type='module';s.src='/vendor/model-viewer-4.4.0.min.js';document.head.append(s);
 const mv=document.createElement('model-viewer');mv.src=box.dataset.model;mv.alt=box.dataset.alt||'';
 for(const [k,v] of Object.entries({'camera-controls':'','disable-zoom':'','touch-action':'pan-y','interaction-prompt':'none','camera-orbit':'-38deg 76deg auto','shadow-intensity':'1','exposure':'1.05','environment-image':'neutral'}))mv.setAttribute(k,v);
 if(!still){mv.setAttribute('auto-rotate','');mv.setAttribute('rotation-per-second','12deg')}box.append(mv)},{rootMargin:'600px 0px'}).observe(box);
})();
