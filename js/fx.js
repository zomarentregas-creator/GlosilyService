// Efeitos visuais: inclinação 3D dos cartões e revelação ao rolar.
(()=>{
const rm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.15});
document.querySelectorAll('.section-head,.step,.lead-grid>div').forEach(el=>{el.classList.add('rv');io.observe(el)});
if(matchMedia('(pointer:fine)').matches&&!rm){
  const K='.product,.svc .card',set=(el,x,y)=>{el.style.setProperty('--ry',x*14+'deg');el.style.setProperty('--rx',-y*14+'deg')};
  document.addEventListener('pointermove',e=>{const el=e.target.closest&&e.target.closest(K);if(!el)return;const b=el.getBoundingClientRect();set(el,(e.clientX-b.left)/b.width-.5,(e.clientY-b.top)/b.height-.5);if(el.closest('.svc'))document.querySelectorAll('.svc .card').forEach(c=>c.classList.toggle('on',c===el))});
  document.addEventListener('pointerout',e=>{const el=e.target.closest&&e.target.closest(K);if(el&&!el.contains(e.relatedTarget))set(el,0,0)});
}
})();
