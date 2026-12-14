(()=>{if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;const m=document.querySelector('main'),f=document.querySelector('footer'),h=document.documentElement;if(!m||!f)return;
const st=document.createElement('style');st.textContent='html.snap{scroll-snap-type:y mandatory}html.snap.sf-in{scroll-snap-type:none}html.snap main>*{scroll-snap-stop:always}';document.head.appendChild(st);
const secs=()=>[...m.children].filter(e=>e.offsetHeight>0);
const set=()=>{const v=secs(),l=v[v.length-1];[...m.children].forEach(e=>{e.style.scrollSnapAlign=e.offsetHeight<=0?'none':e===l?'start':e.offsetHeight<innerHeight*.9?'center':'start end'})};
h.classList.add('snap');set();addEventListener('resize',set);addEventListener('load',set);if('ResizeObserver'in window){const ro=new ResizeObserver(set);[...m.children].forEach(e=>ro.observe(e))}
let dir=0;const go=v=>{dir=v};
addEventListener('wheel',e=>go(e.deltaY>0?1:-1),{passive:true});let ty=0;addEventListener('touchstart',e=>{ty=e.touches[0].clientY},{passive:true});addEventListener('touchmove',e=>{const d=ty-e.touches[0].clientY;if(Math.abs(d)>4)go(d>0?1:-1)},{passive:true});
addEventListener('keydown',e=>{if(['ArrowDown','PageDown','End',' '].includes(e.key))go(1);else if(['ArrowUp','PageUp','Home'].includes(e.key))go(-1)});
addEventListener('scroll',()=>{const l=secs().pop();if(!l)return;const t=l.getBoundingClientRect().top;if(t<=2)h.classList.add('sf-in');else if(dir<0&&h.classList.contains('sf-in'))h.classList.remove('sf-in')},{passive:true})})();
