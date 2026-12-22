'use strict';
// Buttons on the client offer page: 3D, AR, copy link, save as PDF.
(()=>{
const $=i=>document.getElementById(i),build=JSON.parse(document.currentScript.dataset.build||'null'),lv=document.documentElement.lang==='lv',tr=(a,b)=>lv?b:a;
let approx='',t3='',boat,on=false;if(build){approx=$('vn').textContent;t3=$('v3').textContent}
const say=t=>{$('vn').textContent=t};
function off(){on=false;boat?.mv.remove();$('stage').classList.remove('on');$('v3').textContent=t3;$('v3').setAttribute('aria-pressed','false')}
function code(){return window.boat3d?Promise.resolve():new Promise((ok,no)=>{const s=document.createElement('script');s.src='/boat-3d.js?v=3';s.onload=ok;s.onerror=no;document.head.append(s)})}
async function show(){
  on=true;$('v3').textContent=tr('View picture','Skatīt attēlu');$('v3').setAttribute('aria-pressed','true');say(tr('Loading 3D model.','Ielādē 3D modeli.'));
  try{await code();boat=boat||boat3d(build);if(!on)return false;$('stage').append(boat.mv);await boat.ready;if(!on)return false;
    $('stage').classList.add('on');say(tr('Drag to turn, pinch or scroll to zoom. ','Velciet, lai pagrieztu, savelciet vai ritiniet, lai tuvinātu. ')+approx);return true}
  catch{boat?.mv.remove();boat=null;off();say(tr('The 3D model could not load.','3D modeli neizdevās ielādēt.'));return false}
}
// A custom hull colour has no ready picture: both are taken from the 3D model. Until then (or if it fails) the page says that the picture shows another colour.
if(build&&document.querySelector('[data-shot]'))code().then(()=>boat3dPics(build)).then(p=>{
  document.querySelectorAll('[data-shot]').forEach(im=>{im.src=p[im.dataset.shot];im.hidden=false;if(im.dataset.shot==='main')while(im.nextSibling)im.nextSibling.remove()});
  document.querySelectorAll('.other').forEach(x=>x.remove());
}).catch(()=>{});
$('v3')?.addEventListener('click',()=>{if(on){off();say(approx)}else show()});
$('ar')?.addEventListener('click',async()=>{
  // AR must start from a tap, so after the first load the client taps once more.
  if(!on||!boat?.mv.loaded){if(await show()&&boat.mv.canActivateAR){say(tr('The model is ready. Tap View in AR again.','Modelis ir gatavs. Vēlreiz pieskarieties “Skatīt AR”.'));return}if(!on)return}
  if(boat.mv.canActivateAR){say(tr('Point the phone at an open floor and move it slowly until the boat appears.','Vērsiet telefonu pret brīvu grīdu un lēni kustiniet, līdz parādās laiva.'));boat.mv.activateAR()}
  else say(tr('AR opens on a phone or tablet with AR support. Open this page there.','AR atveras telefonā vai planšetē ar AR atbalstu. Atveriet šo lapu tur.'));
});
$('copy').addEventListener('click',async()=>{const b=$('copy'),old=b.dataset.t=b.dataset.t||b.textContent;try{await navigator.clipboard.writeText(location.href);b.textContent=tr('Link copied','Saite nokopēta');setTimeout(()=>{b.textContent=old},2200)}catch{$('pn').textContent=location.href}});
$('pdf')?.addEventListener('click',()=>print());
})();
