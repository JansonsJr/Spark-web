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

// The client's answer (offers from the CRM). Sent through our server to the CRM, always with the revision the client sees.
const ask=$('ask');if(ask){
  const box=$('say'),note=$('askn'),btns=[...document.querySelectorAll('[data-answer]')],revision=+ask.dataset.revision,key='spark-offer-draft';let event='';
  const post=b=>fetch(location.pathname,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({revision,...b})});
  const pick=v=>{event=v;ask.hidden=!v;btns.forEach(b=>{const on=b.dataset.answer===v;b.setAttribute('aria-expanded',on);if(on)$('askl').textContent=b.textContent});if(v){box.required=v==='comment';box.placeholder=box.required?box.dataset.required:box.dataset.optional;box.focus()}};
  const keep={get:()=>{try{return JSON.parse(sessionStorage.getItem(key))}catch{return null}},set:v=>{try{v?sessionStorage.setItem(key,JSON.stringify(v)):sessionStorage.removeItem(key)}catch{}}};
  btns.forEach(b=>b.addEventListener('click',()=>{note.textContent='';pick(b.dataset.answer===event?'':b.dataset.answer)}));
  $('askx').addEventListener('click',()=>pick(''));
  // "Edit configuration": the configurator sends the change to this same offer. It finds the offer in this tab's storage, so the link itself carries no key.
  // draft = the build of a client whose change came too late (the offer had a new version).
  const CH='spark-offer-change',saved=()=>{try{const c=JSON.parse(sessionStorage.getItem(CH));return c&&c.path===location.pathname?c:null}catch{return null}};
  document.querySelectorAll('[data-edit]').forEach(a=>a.addEventListener('click',()=>{const c=saved();try{sessionStorage.setItem(CH,JSON.stringify({path:location.pathname,no:a.dataset.no,est:!!a.dataset.est,revision,comment:box.value||c?.comment||'',mail:ask.dataset.mail,late:!!c?.draft}))}catch{return}
    if(c?.draft)a.href=a.getAttribute('href').split('#')[0]+c.draft}));
  const back=saved();if(back?.done){try{sessionStorage.removeItem(CH)}catch{}
    if(back.lost){pick('comment');box.value=back.comment}
    note.textContent=(back.done==='comment'?tr('Thank you. SPARK has received your comment.','Paldies. SPARK ir saņēmis jūsu komentāru.'):back.done==='updated'?tr('Your configuration is updated. SPARK will check it and confirm the price.','Jūsu konfigurācija ir atjaunota. SPARK to pārbaudīs un apstiprinās cenu.'):tr('Thank you. SPARK has received your changed configuration and will contact you.','Paldies. SPARK ir saņēmis jūsu mainīto konfigurāciju un sazināsies ar jums.'))+(back.lost?' '+tr('Your comment was not sent. Please send it again.','Komentārs netika nosūtīts. Lūdzu, nosūtiet to vēlreiz.'):'');note.scrollIntoView({block:'center'})}
  const old=keep.get();if(old&&old.path===location.pathname){keep.set(null);if(old.event==='rejected')$('nosay')&&($('nosay').value=old.comment);else{pick(old.event);box.value=old.comment}note.textContent=tr('The offer has just been updated. Look at the new version and send your answer again.','Piedāvājums tikko atjaunots. Apskatiet jauno versiju un nosūtiet atbildi vēlreiz.')}
  const send=async(event,comment,label,button,note)=>{button.disabled=true;note.textContent='';
    let error='unavailable';try{const r=await post({event,comment});error=r.ok?'':(await r.json()).error}catch{}
    button.disabled=false;
    if(error==='stale_revision'){keep.set({path:location.pathname,event,comment});location.reload();return}
    if(error==='already_answered'||error==='not_published'){location.reload();return}
    if(!error)return true;
    // Not delivered: say so and let the client send the same words by e-mail.
    const a=document.createElement('a');a.className='btn mail';a.href=ask.dataset.mail+'&body='+encodeURIComponent(label+(comment?'\n\n'+comment:''));a.textContent=tr('Send by e-mail','Nosūtīt e-pastā');
    note.textContent=tr('Your answer was not sent. Try again, or: ','Atbilde netika nosūtīta. Mēģiniet vēlreiz vai: ');note.append(a)};
  const more=$('more');if(more){$('again').addEventListener('click',()=>more.showModal());more.querySelector('[data-edit]').addEventListener('click',()=>more.close());$('morex').addEventListener('click',()=>more.close())} // one more change: ask first
  const hold=$('hold'),dlg=$('no');
  const answered=text=>{pick('');box.value='';btns.forEach(b=>b.remove());hold?.remove();document.querySelectorAll('[data-edit],#again').forEach(a=>a.remove());note.textContent=text};
  ask.addEventListener('submit',async ev=>{ev.preventDefault();const comment=box.value.trim(),was=event;if(box.required&&!comment){note.textContent=tr('Please write your comment.','Lūdzu, uzrakstiet komentāru.');box.focus();return}
    if(!await send(was,comment,$('askl').textContent,ask.querySelector('[type=submit]'),note))return;
    if(was==='accepted')location.reload(); // the page then says what happens next
    else{pick('');box.value='';note.textContent=tr('Thank you. SPARK has received your comment.','Paldies. SPARK ir saņēmis jūsu komentāru.')}});
  // "No, thank you" is final: hold for a second (finger, mouse, Space or Enter), then confirm. A short press only says to hold.
  if(hold){const name=hold.textContent;let timer=0,back=0;
    const ask1=()=>{stop();hold.textContent=name;pick('');note.textContent='';$('non').textContent='';dlg.showModal();$('nox').focus()};
    const stop=()=>{clearTimeout(timer);timer=0;hold.classList.remove('on')};
    const start=()=>{if(timer)return;clearTimeout(back);hold.textContent=hold.dataset.hint;hold.classList.add('on');timer=setTimeout(ask1,1000)};
    const early=()=>{if(!timer)return;stop();back=setTimeout(()=>{hold.textContent=name},1500)};
    hold.addEventListener('pointerdown',e=>{if(e.button===0)start()});['pointerup','pointerleave','pointercancel','blur'].forEach(t=>hold.addEventListener(t,early));
    hold.addEventListener('contextmenu',e=>e.preventDefault());
    const key=e=>e.key===' '||e.key==='Enter';hold.addEventListener('keydown',e=>{if(key(e)){e.preventDefault();if(!e.repeat)start()}});hold.addEventListener('keyup',e=>{if(key(e)){e.preventDefault();early()}});
    hold.addEventListener('click',e=>{if(e.detail===0&&!timer)ask1()}); // a screen reader or voice control cannot hold; the window still asks
    dlg.addEventListener('keydown',e=>{if(e.repeat&&e.key==='Enter'&&e.target.tagName==='BUTTON')e.preventDefault()}); // the key is still down from holding
    $('nox').addEventListener('click',()=>dlg.close());
    $('noy').addEventListener('click',async()=>{if(await send('rejected',$('nosay').value.trim(),name,$('noy'),$('non'))){dlg.close();answered(tr('Thank you. SPARK has received your answer.','Paldies. SPARK ir saņēmis jūsu atbildi.'))}});
  }
}
// Contract and advance invoice: a code from the client's e-mail opens them on this device. The CRM sends and checks it, the access is in a cookie this script cannot read.
const docs=$('docs');if(docs){
  const note=$('docsn'),box=$('docsi'),go=$('docss'),again=$('docsa'),ready=()=>!$('docsc').hidden;let paper='';
  const post=async b=>{try{const r=await fetch(location.pathname,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)});return await r.json()}catch{return{error:'unavailable'}}};
  const why=e=>e==='wrong_code'?tr('The code is not right or is no longer valid. Check it or ask for a new one.','Kods nav pareizs vai vairs neder. Pārbaudiet to vai pieprasiet jaunu.'):e==='wrong_email'?tr('This is not the address SPARK sent the documents to. Check it and try again.','Šī nav adrese, uz kuru SPARK nosūtīja dokumentus. Pārbaudiet to un mēģiniet vēlreiz.'):e==='bad_email'?tr('Check the e-mail address.','Pārbaudiet e-pasta adresi.'):e==='locked'?tr('Too many wrong codes. Ask for a new one.','Pārāk daudz nepareizu kodu. Pieprasiet jaunu.'):e==='too_many'?tr('Too many tries. Please wait 10 minutes and try again.','Pārāk daudz mēģinājumu. Lūdzu, uzgaidiet 10 minūtes un mēģiniet vēlreiz.'):tr('It did not work. Try again, or contact SPARK.','Neizdevās. Mēģiniet vēlreiz vai sazinieties ar SPARK.');
  const mailBox=$('docsm'),first=$('docst').textContent,send=go.textContent;
  const busy=on=>{go.disabled=again.disabled=on};
  const step=code=>{$('docse').hidden=code;$('docsc').hidden=$('docsw').hidden=again.hidden=!code;go.textContent=code?tr('Open','Atvērt'):send;note.textContent='';if(!code)$('docst').textContent=first;(code?box:mailBox).focus()};
  const ask1=p=>{paper=p;note.textContent='';docs.showModal();(ready()?box:mailBox).focus()};
  // A wrong address is said openly (Jansons 2026-12-29). An older CRM answers the same for every address, so the text below stays careful.
  const mail=async()=>{busy(true);note.textContent='';const r=await post({event:'code',email:mailBox.value});busy(false);if(!r.ok){note.textContent=why(r.error);mailBox.select();return}
    $('docst').textContent=tr('The code comes only if SPARK sent the documents to '+mailBox.value.trim()+'. It is valid for '+r.minutes+' minutes.','Kods pienāks tikai tad, ja SPARK dokumentus nosūtīja uz '+mailBox.value.trim()+'. Tas derīgs '+r.minutes+' minūtes.');box.value='';step(true)};
  document.querySelectorAll('[data-doc]').forEach(a=>a.addEventListener('click',ev=>{ev.preventDefault();ask1(a.getAttribute('href'))}));
  again.addEventListener('click',()=>step(false));$('docsx').addEventListener('click',()=>docs.close());
  $('docsf').addEventListener('submit',async ev=>{ev.preventDefault();if(!ready())return mail();
    const code=box.value.replace(/\D/g,'');if(code.length!==6){note.textContent=tr('The code has 6 digits.','Kodā ir 6 cipari.');box.focus();return}
    busy(true);note.textContent='';const r=await post({event:'unlock',code});busy(false);if(!r.ok){note.textContent=why(r.error);box.select();return}
    location.assign(paper)}); // same tab: a new one opened after waiting for the CRM is blocked by browsers
  const want=/[?&]code=(legal|invoice|final)\b/.exec(location.search);if(want){history.replaceState(null,'',location.pathname);ask1('?'+want[1]+'=1')}
  addEventListener('pageshow',e=>{if(e.persisted)location.reload()}); // back from the paper: the page then knows that this device may open them
}
// The client approves the papers they have opened. The page is drawn again with the time the CRM recorded.
$('okdocs')?.addEventListener('click',async()=>{const b=$('okdocs'),note=$('okn');b.disabled=true;note.textContent='';
  let error='unavailable';try{const r=await fetch(location.pathname,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({event:'documents_approved',revision:+b.dataset.revision})});error=r.ok?'':(await r.json()).error}catch{}
  if(!error||error==='stale_revision'||error==='code_required'){location.reload();return}
  b.disabled=false;note.textContent=tr('It did not work. Try again, or contact SPARK.','Neizdevās. Mēģiniet vēlreiz vai sazinieties ar SPARK.')});
// "Viewed": once per version in a tab, only from a visible page in a real browser. The seller's own look, …?preview, does not count.
const rev=document.querySelector('[data-seen]')?.dataset.seen;if(rev&&!/[?&]preview\b/.test(location.search)){
  const k='spark-offer-seen:'+location.pathname+':'+rev;let seen=false;try{seen=sessionStorage.getItem(k)}catch{}
  const go=()=>{if(seen||document.visibilityState!=='visible')return;seen=true;try{sessionStorage.setItem(k,1)}catch{}fetch(location.pathname,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({event:'viewed',revision:+rev})}).catch(()=>{})};
  go();document.addEventListener('visibilitychange',go);
}
})();
