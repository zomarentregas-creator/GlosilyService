// Guia de 3 passos (Escolher, Pedir, Acompanhar) e assistente "Ajude-me a escolher".
(()=>{
const $=id=>document.getElementById(id),en=()=>document.documentElement.lang==='en';
// --- Guia fixo: acende o passo da secção que está à vista
const guide=$('guide'),hero=document.querySelector('.hero');
if(guide&&'IntersectionObserver' in window){
  const map={produtos:1,categorias:1,processo:1,faq:2,provas:2,contacto:2,acompanhar:3},seen={};
  const set=n=>guide.querySelectorAll('a').forEach(a=>{const k=+a.dataset.step;a.classList.toggle('now',k===n);a.classList.toggle('done',k<n);if(k===n)a.setAttribute('aria-current','step');else a.removeAttribute('aria-current')});
  const obs=new IntersectionObserver(es=>{es.forEach(e=>seen[e.target.id]=e.isIntersecting?e.intersectionRatio:0);
    const best=Object.keys(seen).sort((a,b)=>seen[b]-seen[a])[0];if(best&&seen[best]>0)set(map[best])},{threshold:[0,.25,.5,.75],rootMargin:'-110px 0px -30% 0px'});
  Object.keys(map).forEach(id=>{const el=$(id);if(el)obs.observe(el)});
  const tog=()=>guide.classList.toggle('show',!hero||scrollY>hero.offsetHeight*.6);
  addEventListener('scroll',tog,{passive:true});tog();
}
// --- Assistente: 3 perguntas e uma sugestão com o formulário preenchido
const dlg=$('helpDlg'),body=$('helpBody'),open=$('helpBtn');
if(!dlg||!body||!open||!dlg.showModal){if(open)open.hidden=true;return}
const Q=[
  {k:'need',pt:'O que procura?',en:'What are you looking for?',o:[['escola','Mochila para a escola','Backpack for school'],['trabalho','Mochila para portátil e trabalho','Backpack for laptop and work'],['luz','Luz para fotos, vídeos e directos','Light for photos, videos and live streams'],['som','Som portátil (coluna)','Portable sound (speaker)'],['outro','Outro produto da China','Another product from China']]},
  {k:'when',pt:'Para quando precisa?',en:'When do you need it?',o:[['ja','Preciso já','I need it now'],['espera','Posso esperar pela importação','I can wait for the import']]},
  {k:'qty',pt:'Quantas unidades?',en:'How many units?',o:[['1 unidade','1','1'],['2 a 5 unidades','2 a 5','2 to 5'],['6 a 20 unidades','6 a 20','6 to 20'],['Mais de 20 unidades','Mais de 20','More than 20']]}
];
let step=0,ans={};
const lab=(o)=>en()?o[2]:o[1];
const C=window.GLOSILY_CONTENT||{},P=C.products||[],byId=id=>P.find(p=>p.id===id);
const OTHER='Outro produto / pedido personalizado';
function pick(){
  const map={escola:ans.when==='ja'?'mochila-we-power':'mochila-escolar',trabalho:'mochila-we-power',luz:'ring-light-21',som:'coluna-hopestar-a80'};
  return byId(map[ans.need])||null;
}
const nm=p=>p?((en()&&p.en&&p.en.name)||p.name):(en()?'Custom order':'Encomenda personalizada');
function whyTxt(p){
  if(!p)return en()?'Tell us the name, a photo or a link of the product and we handle the rest: supplier, shipping and delivery.':'Diga-nos o nome, uma foto ou um link do produto e nós tratamos do resto: fornecedor, envio e entrega.';
  const d=(en()&&p.en&&p.en.desc)||p.desc;
  const st=p.stock?(en()?' Available for immediate delivery.':' Disponível com entrega imediata.'):(en()?' Imported to order.':' Importado por encomenda.');
  return d+st;
}
function render(){
  if(step<Q.length){
    const q=Q[step];
    body.innerHTML=`<p class="help-step">${en()?'Question':'Pergunta'} ${step+1} / ${Q.length}</p><h3 id="helpTitle">${en()?q.en:q.pt}</h3><div class="help-opts">${q.o.map(o=>`<button type="button" class="chip" data-v="${o[0]}">${lab(o)}</button>`).join('')}</div>`
      +(step?`<button type="button" class="small-btn" data-back>${en()?'← Back':'← Voltar'}</button>`:'');
    const f=body.querySelector('.chip');f&&f.focus();return;
  }
  const p=pick();
  body.innerHTML=`<p class="help-step">${en()?'Our suggestion':'A nossa sugestão'}</p>${p&&p.img?`<img class="help-img" src="${p.img}" alt="">`:''}<h3 id="helpTitle">${nm(p)}</h3><p>${whyTxt(p)}</p>`
    +`<p class="form-note">${en()?'We prepare the quote with what you told us. You can change anything in the form.':'Preparamos a cotação com o que nos disse. Pode mudar tudo no formulário.'}</p>`
    +`<div class="confirm-actions"><button type="button" class="btn" data-go>${en()?'Request a quote':'Pedir cotação'}</button><button type="button" class="small-btn" data-again>${en()?'Start again':'Recomeçar'}</button></div>`;
  body.querySelector('[data-go]').focus();
}
body.addEventListener('click',e=>{
  const c=e.target.closest('[data-v]');
  if(c){ans[Q[step].k]=c.dataset.v;step++;render();return}
  if(e.target.closest('[data-back]')){step--;render();return}
  if(e.target.closest('[data-again]')){step=0;ans={};render();return}
  if(e.target.closest('[data-go]')){
    const p=pick();dlg.close();window.track&&track('help_used',p?p.id:'outro');
    window.selectProduct&&selectProduct(p?p.name:OTHER);
    const qty=$('quantity');if(qty)qty.value=ans.qty;qty&&qty.dispatchEvent(new Event('change'));
    const need=Q[0].o.find(o=>o[0]===ans.need),when=Q[1].o.find(o=>o[0]===ans.when),m=$('message');
    if(m&&!m.value)m.value=`${en()?'Looking for':'Procuro'}: ${lab(need)}. ${en()?'When':'Para quando'}: ${lab(when)}.`+(p?'':(en()?' Product: ':' Produto: '));
  }
});
open.addEventListener('click',()=>{step=0;ans={};render();dlg.showModal()});
// Cartões do topo: a mochila 3D muda de cor e forma conforme o cartão
document.querySelectorAll('.svc .card').forEach((c,i)=>['pointerenter','focus','click'].forEach(ev=>c.addEventListener(ev,()=>window.glosilyFx&&glosilyFx.variant(i))));
dlg.addEventListener('click',e=>{if(e.target===dlg||e.target.closest('.x'))dlg.close()});
document.addEventListener('glosily:lang',()=>{if(dlg.open)render()});
})();
// Topo interactivo: a luz e o fundo seguem o ponteiro (no telemóvel, o toque)
(()=>{
const h=document.querySelector('.hero'),bg=h&&h.querySelector('.hero-bg');if(!h||!bg)return;
if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
let raf=0;const set=(x,y)=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>{const r=h.getBoundingClientRect(),px=(x-r.left)/r.width,py=(y-r.top)/r.height;bg.style.setProperty('--mx',px*100+'%');bg.style.setProperty('--my',py*100+'%');bg.style.setProperty('--px',(px-.5).toFixed(3));bg.style.setProperty('--py',(py-.5).toFixed(3))})};
h.addEventListener('pointermove',e=>set(e.clientX,e.clientY),{passive:true});
h.addEventListener('pointerleave',()=>{bg.style.setProperty('--px',0);bg.style.setProperty('--py',0)});
})();
