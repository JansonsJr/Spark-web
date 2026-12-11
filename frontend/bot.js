/* SPARK BOT: hero clip per screen, mission rail, header that steps aside, mission modules, control screen. */
(()=>{
const wideScreen=!matchMedia('(max-width:980px)').matches;
const tall=document.querySelector('.ms-hero-v.tall'),wide=document.querySelector('.ms-hero-v.wide');
const v=wideScreen?wide:tall;if(v){v.src=v.dataset.src;v.preload='auto';v.play().catch(()=>{})}

/* Mission rail: current phase, progress, shown only while a phase is on screen (desktop) */
const links=[...document.querySelectorAll('.ms-rail a')],rail=document.querySelector('.ms-rail');
const phases=links.map(a=>document.querySelector(a.getAttribute('href')));
let lastY=scrollY,ticking=false;
/* Parallax: pictures drift against the scroll ([data-px] = strength) */
const px=matchMedia('(prefers-reduced-motion:reduce)').matches?[]:[...document.querySelectorAll('[data-px]')];
const drift=h=>px.forEach(el=>{const r=el.parentElement.getBoundingClientRect();if(r.bottom<-100||r.top>h+100)return;el.style.transform=`translate3d(0,${((r.top+r.height/2-h/2)*el.dataset.px).toFixed(1)}px,0)`});
const update=()=>{ticking=false;const h=innerHeight,y=h*.35;let cur=-1;drift(h);
 phases.forEach((s,i)=>{if(s&&s.getBoundingClientRect().top<=y)cur=i});
 links.forEach((a,i)=>i===cur?a.setAttribute('aria-current','step'):a.removeAttribute('aria-current'));
 const first=phases[0].getBoundingClientRect().top,last=phases[phases.length-1].getBoundingClientRect().bottom;
 rail.style.setProperty('--p',Math.min(1,Math.max(0,(y-first)/(last-first))).toFixed(3));
 rail.classList.toggle('on',first<h*.6&&last>h*.4);
 if(!wideScreen&&cur>=0){const a=links[cur],ol=a.closest('ol');if(a.offsetLeft<ol.scrollLeft||a.offsetLeft+a.offsetWidth>ol.scrollLeft+ol.clientWidth)ol.scrollTo({left:a.offsetLeft-16,behavior:'smooth'})}
 /* header steps aside while reading down, returns on the way up */
 const d=scrollY-lastY;if(Math.abs(d)>6){document.body.classList.toggle('sh-up',d>0&&scrollY>300);lastY=scrollY}};
if(rail&&links.length){addEventListener('scroll',()=>{if(!ticking){ticking=true;requestAnimationFrame(update)}},{passive:true});addEventListener('resize',update);update()}

/* Lock-on overlay for surveillance-style pictures, sized to the picture (not its caption) */
if(!matchMedia('(prefers-reduced-motion:reduce)').matches)document.querySelectorAll('.ms [data-rv=scope]').forEach(el=>{
 const img=el.querySelector(':scope>img'),o=document.createElement('span');o.className='ms-lock';o.setAttribute('aria-hidden','true');
 o.innerHTML='<span><b class="tl"></b><b class="tr"></b><b class="bl"></b><b class="br"></b><em></em></span><i></i>';el.append(o);
 const fit=()=>{if(!el.classList.contains('ms-chase')){o.style.top=img.offsetTop+'px';o.style.height=img.offsetHeight+'px'}};
 fit();img.addEventListener('load',fit);addEventListener('resize',fit)});

/* Reveals replay each time a piece comes back into view; it enters from the side it was left on */
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
if(!still){const ro=new IntersectionObserver(es=>es.forEach(x=>{const el=x.target;
  if(x.isIntersecting&&x.intersectionRatio>=.15){el.classList.add('in');el.removeAttribute('data-from')}
  else if(!x.isIntersecting){el.classList.remove('in');el.dataset.from=x.boundingClientRect.top<0?'top':'bottom'}}),{threshold:[0,.15]});
 document.querySelectorAll('.ms [data-rv]').forEach(el=>ro.observe(el))}

/* Mission modules: advance on their own while in view; a click keeps the chosen one */
const mod=document.querySelector('.ms-mod');
if(mod){const tabs=[...mod.querySelectorAll('[role=tab]')],imgs=[...mod.querySelectorAll('.ms-mod-stage img')],DWELL=4800;
 let cur=0,auto=!still,seen=false,hold=false,t=0,last=0;
 const pick=(i,dir=Math.sign(i-cur))=>{if(i===cur)return;const was=imgs[cur],nxt=imgs[i];
  nxt.style.transition='none';nxt.style.setProperty('--x',dir*45+'%');nxt.offsetWidth;nxt.style.transition='';
  was.style.setProperty('--x',-dir*45+'%');was.classList.remove('on');nxt.classList.add('on');mod.style.setProperty('--dx',dir);cur=i;
  tabs.forEach((b,k)=>{b.setAttribute('aria-selected',k===i);b.tabIndex=k===i?0:-1});
  mod.querySelectorAll('p[data-mod]').forEach(e=>e.classList.toggle('on',e.dataset.mod===tabs[i].dataset.mod));t=0};
 const stop=()=>{auto=false;tabs.forEach(b=>b.style.removeProperty('--t'))};
 tabs.forEach((b,i)=>{b.tabIndex=i?-1:0;b.addEventListener('click',()=>{stop();pick(i)});
  b.addEventListener('keydown',e=>{const k={ArrowRight:1,ArrowLeft:-1}[e.key];if(k){const n=(i+k+tabs.length)%tabs.length;stop();pick(n,k);tabs[n].focus()}})});
 /* swipe the render left or right */
 const stage=mod.querySelector('.ms-mod-stage');let sx=null;
 stage.addEventListener('pointerdown',e=>{sx=e.clientX});
 stage.addEventListener('pointerup',e=>{if(sx===null)return;const dx=e.clientX-sx;sx=null;if(Math.abs(dx)>40){const d=dx<0?1:-1;stop();pick((cur+d+tabs.length)%tabs.length,d)}});
 stage.addEventListener('pointercancel',()=>sx=null);stage.addEventListener('dragstart',e=>e.preventDefault());
 mod.addEventListener('pointerenter',()=>hold=true);mod.addEventListener('pointerleave',()=>hold=false);
 mod.addEventListener('focusin',()=>hold=true);mod.addEventListener('focusout',()=>hold=false);
 new IntersectionObserver(([e])=>{seen=e.isIntersecting;if(seen){last=performance.now();requestAnimationFrame(run)}},{threshold:.4}).observe(mod);
 const run=now=>{if(!auto||!seen)return;if(!hold)t+=now-last;last=now;
  if(t>=DWELL)pick((cur+1)%tabs.length,1);tabs[cur].style.setProperty('--t',Math.min(1,t/DWELL).toFixed(3));requestAnimationFrame(run)};
 if(!auto)stop()}

/* Tactical platform: pinned while its figures play through, one per stretch of scroll */
const tac=document.querySelector('.ms-tac');
if(tac&&!still){tac.classList.add('pin');const st=[...tac.querySelectorAll('.ms-tac-step')],tk=[...tac.querySelectorAll('.ms-tac-ticks li')];let on=-1,q=0;
 const place=()=>{q=0;const r=tac.getBoundingClientRect(),p=Math.min(1,Math.max(0,-r.top/(r.height-innerHeight)));tac.style.setProperty('--p',p.toFixed(3));
  const i=Math.min(st.length-1,Math.floor(p*st.length*.999));if(i===on)return;on=i;
  st.forEach((s,k)=>{s.classList.toggle('on',k===i);s.classList.toggle('past',k<i)});tk.forEach((t,k)=>t.classList.toggle('on',k<=i))};
 addEventListener('scroll',()=>{if(!q)q=requestAnimationFrame(place)},{passive:true});addEventListener('resize',place);place()}

/* Trial reel: clips play one after another while in view; the room takes the clip's colours */
const reel=document.querySelector('.ms-reel');
if(reel){const v=reel.querySelector('.ms-reel-v'),btns=[...reel.querySelectorAll('.ms-reel-list button')],amb=reel.querySelector('.ms-reel-amb').getContext('2d'),
  n=reel.querySelector('.n'),tc=reel.querySelector('.tc'),tog=reel.querySelector('.ms-reel-tog');
 let cur=0,seen=false,held=still,raf=0,f=0;
 const pad=x=>String(x).padStart(2,'0');
 const paint=()=>{try{amb.drawImage(v,0,0,24,16)}catch(e){}};
 const state=()=>{const p=v.paused;reel.classList.toggle('paused',p);tog.setAttribute('aria-label',p?'Play':'Pause')};
 const tick=()=>{raf=0;const d=v.duration||1,s=v.currentTime;btns[cur].style.setProperty('--p',(s/d).toFixed(3));
  tc.textContent=`T+${pad(Math.floor(s/60))}:${pad(Math.floor(s%60))}.${Math.floor(s*10%10)}`;if(f++%3===0)paint();if(!v.paused)raf=requestAnimationFrame(tick)};
 const go=i=>{cur=i;btns.forEach((b,k)=>{k===i?b.setAttribute('aria-current','true'):b.removeAttribute('aria-current');b.style.setProperty('--p',k<i?1:0)});
  v.src=btns[i].dataset.src;v.poster=btns[i].dataset.poster;n.textContent=`${pad(i+1)} / ${pad(btns.length)}`;if(seen&&!held)v.play().catch(()=>{});else{state();tick()}};
 v.addEventListener('play',()=>{state();if(!raf)raf=requestAnimationFrame(tick)});v.addEventListener('pause',state);v.addEventListener('loadeddata',paint);
 v.addEventListener('ended',()=>go((cur+1)%btns.length));
 btns.forEach((b,i)=>b.addEventListener('click',()=>{held=false;go(i)}));
 tog.addEventListener('click',()=>{if(v.paused){held=false;v.play().catch(()=>{})}else{held=true;v.pause()}});
 new IntersectionObserver(([e])=>{seen=e.isIntersecting;if(seen&&!held){if(v.preload==='none'){v.preload='auto'}v.play().catch(()=>{})}else if(!seen)v.pause()},{threshold:.35}).observe(reel);
 state()}

/* Control screen: illustrative values that move with the footage */
const g=document.querySelector('.ms-gcs');if(!g)return;
const $=k=>g.querySelector(`[data-g="${k}"]`),vid=g.parentElement.querySelector('video'),tape=$('tape');
for(let r=0;r<2;r++)for(let d=0;d<360;d+=10){const s=document.createElement('span');s.textContent=d%90?d:'NESW'[d/90];tape.append(s)}
const trk=$('trk'),len=trk.getTotalLength(),bars=[...$('bars').children],t0=performance.now();
let next=0,on=false;
const pad=n=>String(n).padStart(2,'0');
const frame=now=>{if(!on)return;const t=vid.currentTime||0,el=(now-t0)/1000;
 const spd=31.6+1.6*Math.sin(t*.9)+.3*Math.sin(t*3.1),jet=13.4+1.1*Math.sin(t*.9+.4),hdg=(214+5*Math.sin(t*.45)+360)%360;
 $('spd').textContent=spd.toFixed(1);$('spdbar').style.width=(spd/35*100).toFixed(1)+'%';
 $('jet').textContent=jet.toFixed(1);
 $('hdg').textContent=Math.round(hdg)+'°';tape.style.transform=`translateX(${-(hdg/10)*40-20}px)`;
 const bat=Math.max(20,78-el/90);$('bat').textContent=Math.floor(bat);$('batbar').style.width=bat+'%';
 const T=744+Math.floor(el);$('t').textContent=`00:${pad(Math.floor(T/60))}:${pad(T%60)}`;
 if(now>next){next=now+600;const lat=Math.round(36+Math.random()*18);$('lat').textContent=lat;$('sat').textContent=Math.random()<.15?13:14;bars.forEach((b,i)=>b.classList.toggle('off',i===3&&lat>50))}
 const p=trk.getPointAtLength((el*4)%len);$('dot').setAttribute('cx',p.x.toFixed(1));$('dot').setAttribute('cy',p.y.toFixed(1));
 if(!still)requestAnimationFrame(frame)};
new IntersectionObserver(([e])=>{on=e.isIntersecting;if(on)requestAnimationFrame(frame)}).observe(g);
})();
