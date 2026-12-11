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

/* Mission modules */
const mod=document.querySelector('.ms-mod');
if(mod){const tabs=[...mod.querySelectorAll('[role=tab]')];
 const pick=b=>{tabs.forEach(t=>t.setAttribute('aria-selected',t===b));mod.querySelectorAll('[data-mod]:not([role])').forEach(e=>e.classList.toggle('on',e.dataset.mod===b.dataset.mod))};
 tabs.forEach((b,i)=>{b.addEventListener('click',()=>pick(b));b.addEventListener('keydown',e=>{const k={ArrowRight:1,ArrowLeft:-1}[e.key];if(k){const n=tabs[(i+k+tabs.length)%tabs.length];n.focus();pick(n)}})})}

/* Control screen: illustrative values that move with the footage */
const g=document.querySelector('.ms-gcs');if(!g)return;
const $=k=>g.querySelector(`[data-g="${k}"]`),vid=g.parentElement.querySelector('video'),tape=$('tape');
for(let r=0;r<2;r++)for(let d=0;d<360;d+=10){const s=document.createElement('span');s.textContent=d%90?d:'NESW'[d/90];tape.append(s)}
const trk=$('trk'),len=trk.getTotalLength(),bars=[...$('bars').children],t0=performance.now(),still=matchMedia('(prefers-reduced-motion:reduce)').matches;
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
