/* SPARK BOT: hero clip per screen, text reveals, control screen. */
(()=>{
const wideScreen=!matchMedia('(max-width:980px)').matches;
const tall=document.querySelector('.ms-hero-v.tall'),wide=document.querySelector('.ms-hero-v.wide');
const v=wideScreen?wide:tall;if(v){v.src=v.dataset.src;v.preload='auto';v.play().catch(()=>{})}

/* Text reveals replay each time it comes back into view, entering from the side it was left on; pictures reveal once */
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
if(!still){const ro=new IntersectionObserver(es=>es.forEach(x=>{const el=x.target;
  if(x.isIntersecting&&x.intersectionRatio>=.15){el.classList.add('in');el.removeAttribute('data-from');if(el.dataset.rv||el.querySelector('img,video'))ro.unobserve(el)}
  else if(!x.isIntersecting){el.classList.remove('in');el.dataset.from=x.boundingClientRect.top<0?'top':'bottom'}}),{threshold:[0,.15]});
 document.querySelectorAll('.ms [data-rv]').forEach(el=>ro.observe(el))}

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
/* Hull modules: pick one to show it on the multi-mission hull; pick again to go back */
(()=>{const img=document.getElementById('hullA');if(!img)return;const def={src:img.getAttribute('src'),alt:img.alt},bs=[...document.querySelectorAll('.mb')];
bs.forEach(b=>b.addEventListener('click',()=>{const on=b.getAttribute('aria-pressed')!=='true';bs.forEach(x=>x.setAttribute('aria-pressed','false'));
 const src=on?b.dataset.src:def.src,alt=on?b.querySelector('h4').textContent:def.alt;
 if(on)b.setAttribute('aria-pressed','true');
 const n=new Image();n.onload=()=>{img.src=src;img.alt=alt;img.classList.toggle("m",on);img.classList.remove('sw');void img.offsetWidth;img.classList.add('sw')};n.src=src}))})();

(function(){var t=document.querySelector('.bm-t');if(t)t.addEventListener('click',function(){window.scrollTo({top:0,behavior:'smooth'})})})();

(function(){if(!matchMedia('(max-width:800px)').matches)return;var n=document.querySelectorAll('#news > .nr'),d=document.querySelector('#news .nm');if(n[1]&&d&&d.children[0])d.insertBefore(n[1],d.children[1])})();

(function(){if(!matchMedia('(max-width:800px)').matches)return;var s=document.querySelector('.hl-s'),c=s&&s.querySelector('.hl-c'),z=c&&c.querySelector('.hl-z');if(!c||!z)return;
s.appendChild(z);var lv=document.documentElement.lang==='lv',bar=document.createElement('div');bar.className='hl-tabs';
bar.innerHTML='<button type="button" class="on" data-i="0" data-en="Multi-mission USV" data-lv="Daudzfunkciju USV">'+(lv?'Daudzfunkciju USV':'Multi-mission USV')+'</button><button type="button" data-i="1" data-en="Tactical platform" data-lv="Taktiskā platforma">'+(lv?'Taktiskā platforma':'Tactical platform')+'</button>';
c.after(bar);var btn=bar.querySelectorAll('button');
function set(i){btn.forEach(function(x,k){x.classList.toggle('on',k===i)});s.classList.toggle('t-on',i===1)}
btn.forEach(function(x){x.addEventListener('click',function(){c.scrollTo({left:+x.dataset.i*c.clientWidth,behavior:'smooth'})})});
c.addEventListener('scroll',function(){set(Math.round(c.scrollLeft/c.clientWidth))},{passive:true});
})();

/* Section snap: only after a fast scroll, never in the last section or the footer; bottom bar rests at the page end there */
(function(){
var secs=['#top','#news','#proof','#configure','#tech','.ms-close'].map(function(s){return document.querySelector(s)}).filter(Boolean);
if(secs.length<2||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
var last=secs[secs.length-1],FAST=1.5,lastY=scrollY,lastT=performance.now(),peak=0,timer=null,busy=false;
function top(e){return e.getBoundingClientRect().top+scrollY}
function settle(){var p=peak;peak=0;lastY=scrollY;if(p<FAST||innerWidth>=1000||matchMedia('(max-width:800px)').matches)return;var y=scrollY,lt=top(last);if(y>=lt-2)return;
 var best=null,bd=1e9;secs.forEach(function(s){var t=top(s),d=Math.abs(t-y);if(d<bd){bd=d;best=t}});
 if(best!==null&&bd>2&&bd<innerHeight*.4){busy=true;scrollTo({top:best,behavior:'smooth'});setTimeout(function(){busy=false;lastY=scrollY},800)}}
addEventListener('scroll',function(){
 document.body.classList.toggle('bm-end',scrollY>top(last)-innerHeight*.5);
 if(busy)return;var n=performance.now(),d=Math.abs(scrollY-lastY),v=d/Math.min(Math.max(n-lastT,16),120);
 if(v>peak)peak=v;lastY=scrollY;lastT=n;clearTimeout(timer);timer=setTimeout(settle,140)},{passive:true});
})();
