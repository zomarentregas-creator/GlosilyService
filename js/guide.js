// Guia de 3 passos (Escolher, Pedir, Acompanhar) e assistente "Ajude-me a escolher".
(()=>{
const $=id=>document.getElementById(id),en=()=>document.documentElement.lang==='en';
// --- Guia fixo: acende o passo da secção que está à vista
const guide=$('guide'),hero=document.querySelector('.hero');
if(guide&&'IntersectionObserver' in window){
  const map={produtos:1,processo:1,faq:2,provas:2,contacto:2,acompanhar:3},seen={};
  const set=n=>guide.querySelectorAll('a').forEach(a=>{const k=+a.dataset.step;a.classList.toggle('now',k===n);a.classList.toggle('done',k<n);if(k===n)a.setAttribute('aria-current','step');else a.removeAttribute('aria-current')});
  const obs=new IntersectionObserver(es=>{es.forEach(e=>seen[e.target.id]=e.isIntersecting?e.intersectionRatio:0);
    const best=Object.keys(seen).sort((a,b)=>seen[b]-seen[a])[0];if(best&&seen[best]>0)set(map[best])},{threshold:[0,.25,.5,.75],rootMargin:'-110px 0px -30% 0px'});
  Object.keys(map).forEach(id=>{const el=$(id);if(el)obs.observe(el)});
  if(hero)new IntersectionObserver(e=>guide.classList.toggle('show',!e[0].isIntersecting),{rootMargin:'-64px 0px 0px 0px'}).observe(hero);
  else guide.classList.add('show');
}
// --- Assistente: 3 perguntas e uma sugestão com o formulário preenchido
const dlg=$('helpDlg'),body=$('helpBody'),open=$('helpBtn');
if(!dlg||!body||!open||!dlg.showModal){if(open)open.hidden=true;return}
const Q=[
  {k:'use',pt:'Para que vai usar?',en:'What will you use it for?',o:[['escola','Escola ou universidade','School or university'],['trabalho','Trabalho, com portátil','Work, with a laptop'],['viagem','Viagens e fim-de-semana','Travel and weekends'],['documentos','Organizar documentos','Organising documents']]},
  {k:'laptop',pt:'Vai levar um portátil?',en:'Will you carry a laptop?',o:[['nao','Não','No'],['14','Sim, até 14"','Yes, up to 14"'],['16','Sim, 15" a 16"','Yes, 15" to 16"'],['17','Sim, 17" ou maior','Yes, 17" or larger']]},
  {k:'qty',pt:'Quantas unidades?',en:'How many units?',o:[['1 unidade','1','1'],['2 a 5 unidades','2 a 5','2 to 5'],['6 a 20 unidades','6 a 20','6 to 20'],['Mais de 20 unidades','Mais de 20','More than 20']]}
];
let step=0,ans={};
const lab=(o)=>en()?o[2]:o[1];
function pick(){
  if(ans.use==='documentos'&&ans.laptop==='nao')return 'Pastas e acessórios';
  if(ans.use==='trabalho'||ans.laptop==='16'||ans.laptop==='17')return 'Mochila executiva';
  return 'Mochila urbana';
}
const why={'Mochila urbana':['Leve e versátil para o dia-a-dia, estudo e passeios.','Light and versatile for everyday life, study and outings.'],
  'Mochila executiva':['Tem compartimentos para portátil e documentos.','It has compartments for a laptop and documents.'],
  'Pastas e acessórios':['Práticas para organizar e transportar papéis e acessórios.','Practical for organising and carrying papers and accessories.']};
function render(){
  if(step<Q.length){
    const q=Q[step];
    body.innerHTML=`<p class="help-step">${en()?'Question':'Pergunta'} ${step+1} / ${Q.length}</p><h3 id="helpTitle">${en()?q.en:q.pt}</h3><div class="help-opts">${q.o.map(o=>`<button type="button" class="chip" data-v="${o[0]}">${lab(o)}</button>`).join('')}</div>`
      +(step?`<button type="button" class="small-btn" data-back>${en()?'← Back':'← Voltar'}</button>`:'');
    const f=body.querySelector('.chip');f&&f.focus();return;
  }
  const p=pick(),names={'Mochila urbana':'Urban backpack','Mochila executiva':'Executive backpack','Pastas e acessórios':'Folders and accessories'};
  body.innerHTML=`<p class="help-step">${en()?'Our suggestion':'A nossa sugestão'}</p><h3 id="helpTitle">${en()?names[p]:p}</h3><p>${why[p][en()?1:0]}</p>`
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
    const p=pick();dlg.close();
    window.selectProduct&&selectProduct(p);
    const qty=$('quantity');if(qty)qty.value=ans.qty;qty&&qty.dispatchEvent(new Event('change'));
    const use=Q[0].o.find(o=>o[0]===ans.use),lap=Q[1].o.find(o=>o[0]===ans.laptop),m=$('message');
    if(m&&!m.value)m.value=`${en()?'Use':'Uso'}: ${lab(use)}. ${en()?'Laptop':'Portátil'}: ${lab(lap)}.`;
  }
});
open.addEventListener('click',()=>{step=0;ans={};render();dlg.showModal()});
dlg.addEventListener('click',e=>{if(e.target===dlg||e.target.closest('.x'))dlg.close()});
document.addEventListener('glosily:lang',()=>{if(dlg.open)render()});
})();
