'use strict';
// The ST330 (or build.model 'ST270') 3D model in one client's colours. Used by the offer page and by /admin (pictures for a custom hull colour).
// Same viewer, model and material names as applyViz() in explore.html.
window.boat3d=function(build){
  const mv=document.createElement('model-viewer');
  for(const [k,v] of Object.entries({src:build.model==='ST270'?'/models/st270-v15.glb':'/models/st330-v14.glb',alt:`SPARK ${build.model||'ST330'} 3D`,'camera-controls':'','touch-action':'pan-y',ar:'','ar-modes':'webxr quick-look scene-viewer','ar-scale':'auto','camera-orbit':'215deg 58deg 78%','shadow-intensity':'1','environment-image':'neutral','interaction-prompt':'none'}))mv.setAttribute(k,v);
  mv.innerHTML='<button slot="ar-button" hidden></button>';
  function paint(){
    const mat=n=>mv.model.materials.find(x=>x.name===n),h=build.hull,t=build.deck,own=build.own;
    for(const [n,c] of [['Hull',h],['HullIn',h],['Deck',h],['White',h],['HullLogo',parseInt(h.slice(3,5),16)<110?'#c9ced1':'#1d1712'],['Trim',t],['Floor',t],['CornerEdge',t],['CornerPad',own?'#1b1c1d':t],['PadEdge',own?'#141516':t],['Groove',own?'#4a2a12':t],['Logo','#1d1712']])mat(n)?.pbrMetallicRoughness.setBaseColorFactor(c);
    for(const [n,on] of [['Logo',own],['Wheels',build.wheels],['Net',build.bags],['NetClip',build.bags]]){const m=mat(n);if(!m)continue;const f=[...m.pbrMetallicRoughness.baseColorFactor];f[3]=on?1:0;m.setAlphaMode(on?'OPAQUE':'MASK');m.pbrMetallicRoughness.setBaseColorFactor(f)}
  }
  const ready=new Promise((ok,no)=>{
    mv.addEventListener('load',()=>{paint();ok()},{once:true});mv.addEventListener('error',no,{once:true});
    if(customElements.get('model-viewer'))return;
    self.ModelViewerElement=self.ModelViewerElement||{meshoptDecoderLocation:'/vendor/meshopt_decoder.js'};
    const s=document.createElement('script');s.type='module';s.src='/vendor/model-viewer-4.4.0.min.js';s.onerror=no;document.head.append(s);
  });
  return {mv,ready};
};
