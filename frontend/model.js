/* Boat model pages: 3D model on demand. */
(()=>{const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const box=document.querySelector('[data-model]');
const load=()=>{if(b3)b3.style.display='none';
 const s=document.createElement('script');s.type='module';s.src=(self.ModelViewerElement=self.ModelViewerElement||{meshoptDecoderLocation:'/vendor/meshopt_decoder.js'},'/vendor/model-viewer-4.4.0.min.js');document.head.append(s);
 const mv=document.createElement('model-viewer');mv.src=box.dataset.model;mv.alt=box.dataset.alt||'';mv.addEventListener('load',()=>box.classList.add('on3'),{once:true}); // picture stays until the model is ready
 for(const [k,v] of Object.entries({'camera-controls':'','disable-zoom':'','touch-action':'pan-y','interaction-prompt':'none','camera-orbit':'-38deg 76deg auto','shadow-intensity':'1','exposure':'1.05','environment-image':'neutral'}))mv.setAttribute(k,v);
 if(!still){mv.setAttribute('auto-rotate','');mv.setAttribute('rotation-per-second','12deg')}box.append(mv)};
// Phones show ready pictures and load 3D only when asked
const b3=box&&box.querySelector('.tv-3');
if(box&&b3&&matchMedia('(max-width:900px)').matches)b3.addEventListener('click',load,{once:true});
else if(box)new IntersectionObserver((es,io)=>{if(!es[0].isIntersecting)return;io.disconnect();load()},{rootMargin:'600px 0px'}).observe(box);
})();
