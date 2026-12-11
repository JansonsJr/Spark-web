/* SPARK BOT: phone hero clip, and the mission rail (current phase + progress through the mission). */
(()=>{
const tall=document.querySelector('.ms-hero-v.tall'),wide=document.querySelector('.ms-hero-v.wide');
const v=matchMedia('(max-width:980px)').matches?tall:wide;if(v){v.src=v.dataset.src;v.preload='auto';v.play().catch(()=>{})}
const links=[...document.querySelectorAll('.ms-rail a')],rail=document.querySelector('.ms-rail');if(!links.length)return;
const phases=links.map(a=>document.querySelector(a.getAttribute('href')));
let ticking=false;
const update=()=>{ticking=false;const y=innerHeight*.35;let cur=-1;
 phases.forEach((s,i)=>{if(s&&s.getBoundingClientRect().top<=y)cur=i});
 links.forEach((a,i)=>i===cur?a.setAttribute('aria-current','step'):a.removeAttribute('aria-current'));
 const first=phases[0].getBoundingClientRect().top,last=phases[phases.length-1].getBoundingClientRect().bottom;
 const p=Math.min(1,Math.max(0,(y-first)/(last-first)));rail.style.setProperty('--p',p.toFixed(3));
 if(cur>=0){const a=links[cur],ol=a.closest('ol');if(a.offsetLeft<ol.scrollLeft||a.offsetLeft+a.offsetWidth>ol.scrollLeft+ol.clientWidth)ol.scrollTo({left:a.offsetLeft-16,behavior:'smooth'})}};
addEventListener('scroll',()=>{if(!ticking){ticking=true;requestAnimationFrame(update)}},{passive:true});
addEventListener('resize',update);update();
})();
