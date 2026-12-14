(()=>{if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;const m=document.querySelector('main'),f=document.querySelector('footer'),h=document.documentElement;if(!m||!f)return;
const st=document.createElement('style');st.textContent='html.snap{scroll-snap-type:y mandatory}html.snap.sf-in{scroll-snap-type:none}html.snap main>*{scroll-snap-stop:always}';document.head.appendChild(st);
const secs=()=>[...m.children].filter(e=>e.offsetHeight>0);
const set=()=>{[...m.children].forEach(e=>{e.style.scrollSnapAlign=e.offsetHeight<=0?'none':e.offsetHeight<innerHeight*.9?'center':'start end'})};
h.classList.add('snap');set();addEventListener('resize',set);addEventListener('load',set);if('ResizeObserver'in window){const ro=new ResizeObserver(set);[...m.children].forEach(e=>ro.observe(e))}
let dir=0;const atEnd=()=>{const l=secs().pop();return l&&l.getBoundingClientRect().bottom<=innerHeight+3},go=v=>{dir=v;if(v>0&&atEnd())h.classList.add('sf-in')};
addEventListener('wheel',e=>go(e.deltaY>0?1:-1),{passive:true});let ty=0;addEventListener('touchstart',e=>{ty=e.touches[0].clientY},{passive:true});addEventListener('touchmove',e=>{const d=ty-e.touches[0].clientY;if(Math.abs(d)>4)go(d>0?1:-1)},{passive:true});
addEventListener('keydown',e=>{if(['ArrowDown','PageDown','End',' '].includes(e.key))go(1);else if(['ArrowUp','PageUp','Home'].includes(e.key))go(-1)});
addEventListener('scroll',()=>{if(dir<0&&h.classList.contains('sf-in')&&f.getBoundingClientRect().top>=innerHeight-1)h.classList.remove('sf-in')},{passive:true})})();
