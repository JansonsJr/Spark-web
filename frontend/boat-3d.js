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
// Two pictures of one client's boat, for a hull colour that has no ready render: { main, side } as data URLs.
window.boat3dPics=async function(build){
  const {mv,ready}=boat3d(build);
  mv.setAttribute('shadow-intensity','0');mv.style.cssText='position:fixed;left:0;top:0;width:1200px;height:939px;opacity:0;pointer-events:none;z-index:-1';document.body.append(mv);
  try{
    await Promise.race([ready,new Promise((_,no)=>setTimeout(no,60000))]);
    customElements.get('model-viewer').minimumRenderScale=1;
    const k=devicePixelRatio||1,shot=async(orbit,w,h)=>{mv.style.width=w/k+'px';mv.style.height=h/k+'px';await new Promise(r=>setTimeout(r,300));mv.cameraOrbit=orbit;mv.jumpCameraToGoal();await new Promise(r=>setTimeout(r,300));return boat3dTrim(mv.toDataURL('image/png'))};
    return {main:await shot('215deg 55deg auto',1800,1400),side:await shot('90deg 84deg 70%',2800,1500)};
  }finally{mv.remove()}
};
async function boat3dTrim(src){
  const im=new Image();im.src=src;await im.decode();
  const c=document.createElement('canvas'),W=c.width=im.width,H=c.height=im.height,x=c.getContext('2d');x.drawImage(im,0,0);
  const a=x.getImageData(0,0,W,H).data;let l=W,r=0,t=H,b=0;
  for(let y=0;y<H;y+=2)for(let i=0;i<W;i+=2)if(a[(y*W+i)*4+3]>8){l=Math.min(l,i);r=Math.max(r,i);t=Math.min(t,y);b=Math.max(b,y)}
  if(r<=l)throw 0;
  const k=Math.min(1,2400/(r-l)),o=document.createElement('canvas');o.width=Math.round((r-l)*k);o.height=Math.round((b-t)*k);o.getContext('2d').drawImage(c,l,t,r-l,b-t,0,0,o.width,o.height);
  return o.toDataURL('image/webp',.88);
}
