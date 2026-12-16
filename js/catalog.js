// Catálogo com filtros e colecções, detalhes com galeria, estimativa de preço, categorias por encomenda,
// dados do negócio, testemunhos e FAQ (dados em js/content.js).
(()=>{
let C=window.GLOSILY_CONTENT||{},P=C.products||[];const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const en=()=>document.documentElement.lang==='en';
const L=(o,k)=>(en()&&o.en&&o.en[k])||o[k]||'';
const money=n=>String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g,' ')+' '+(C.currency||'MT');
const OCC_EN={'Regresso às aulas':'Back to school','Escritório':'Office','Criadores de conteúdo':'Content creators','Lazer':'Leisure'};
const STOCK='__stock';
let cat='',occ='';
const sel=$('product');
const KEEP=['','Outro produto / pedido personalizado'];
function fillSelect(){
  if(!sel)return;const cur=sel.value;
  [...sel.options].forEach(o=>{if(!KEEP.includes(o.value))o.remove()});
  P.forEach(p=>{if(![...sel.options].some(o=>o.value===p.name))sel.add(new Option(p.name,p.name),sel.options.length-1)});
  if([...sel.options].some(o=>o.value===cur))sel.value=cur;
}
fillSelect();
// Preço: "de – até", "a partir de" ou valor fixo; vazio = sob cotação.
const priceTxt=p=>{
  if(!p.from)return en()?'On request':'Sob cotação';
  if(p.to&&p.to>p.from)return money(p.from).replace(/ \S+$/,'')+' – '+money(p.to);
  return (p.min?(en()?'From ':'A partir de '):'')+money(p.from);
};
const QTY={'1 unidade':[1,1],'2 a 5 unidades':[2,5],'6 a 20 unidades':[6,20],'Mais de 20 unidades':[21,null]};
function estimate(){
  const el=$('estimate');if(!el||!sel)return;
  const p=P.find(x=>x.name===sel.value),q=QTY[$('quantity').value];
  if(!p||!p.from||!q){el.hidden=true;return}
  const lo=p.from*q[0],hi=q[1]?(p.to||p.from)*q[1]:null;
  el.textContent=(en()?'Indicative estimate: ':'Estimativa indicativa: ')+(hi?(lo===hi?money(lo):money(lo)+' – '+money(hi)):(en()?'from ':'a partir de ')+money(lo))+(en()?'. Final price confirmed in the quote.':'. O valor final é confirmado na cotação.');
  el.hidden=false;
}
function quote(p,color){
  window.selectProduct&&selectProduct(p.name);
  const m=$('message');if(color&&m&&!m.value)m.value=(en()?'Preferred colour: ':'Cor preferida: ')+color;
  estimate();
}
const badge=p=>p.stock?`<span class="stock">${en()?'Immediate delivery':'Entrega imediata'}</span>`:`<span class="stock order">${en()?'To order':'Por encomenda'}</span>`;
function chips(){
  const f=$('filters');if(!f)return;
  const cats=[...new Set(P.map(p=>p.cat))],occs=[...new Set(P.flatMap(p=>p.occasions||[]))],hasStock=P.some(p=>p.stock);
  const b=(k,label,on)=>`<button type="button" class="chip${on?' on':''}" data-c="${esc(k)}">${label}</button>`;
  let h=b('',en()?'All':'Todos',!cat&&!occ)+(hasStock?b(STOCK,en()?'Immediate delivery':'Entrega imediata',cat===STOCK):'')
    +cats.map(c=>b(c,esc(L(P.find(p=>p.cat===c),'cat')),c===cat)).join('');
  if(occs.length)h+=`<span class="chip-sep">${en()?'Collections':'Colecções'}</span>`+occs.map(o=>`<button type="button" class="chip occ${o===occ?' on':''}" data-o="${esc(o)}">${esc(en()?OCC_EN[o]||o:o)}</button>`).join('');
  f.hidden=P.length<2;f.innerHTML=h;
}
function draw(){
  const box=$('catalog');if(!box||!P.length)return;
  chips();
  const list=P.filter(p=>(!cat||(cat===STOCK?p.stock:p.cat===cat))&&(!occ||(p.occasions||[]).includes(occ)));
  box.innerHTML=list.map(p=>{
    const art=p.img?`<div class="product-art photo"><img src="${esc(p.img)}" alt="${esc(L(p,'name'))}" loading="lazy">${badge(p)}</div>`:`<div class="product-art ${esc(p.art||'')}"><div class="mini-bag ${p.art?esc(p.art)+'-bag':''}"></div>${badge(p)}</div>`;
    const price=priceTxt(p);
    return `<article class="product">${art}<div class="product-info"><h3>${esc(L(p,'name'))}</h3><p>${esc(L(p,'desc'))}</p><div class="product-bottom"><span class="price">${price}</span><span class="pbtns"><button type="button" class="small-btn" data-d="${esc(p.id)}">${en()?'Details':'Detalhes'}</button><button type="button" class="small-btn" data-q="${esc(p.id)}">${en()?'I\'m interested ↗':'Tenho interesse ↗'}</button></span></div></div></article>`}).join('')
    ||`<p class="empty-cat">${en()?'No products in this collection yet. Tell us what you need in the form.':'Ainda não há produtos nesta colecção. Diga-nos o que procura no formulário.'}</p>`;
  const T=C.testimonials||[],qs=$('provas');
  if(qs){qs.hidden=!T.length;$('quotes').innerHTML=T.map(t=>`<figure class="quote"><blockquote>“${esc(L(t,'text'))}”</blockquote><figcaption><b>${esc(t.name)}</b>${t.role?' · '+esc(t.role):''}</figcaption></figure>`).join('')}
  const fq=$('faqList');if(fq)fq.innerHTML=(C.faq||[]).filter(x=>x.a).map(x=>`<details><summary>${esc(L(x,'q'))}</summary><p>${esc(L(x,'a'))}</p></details>`).join('');
  drawCats();
}
const credit=c=>c?`<a href="https://unsplash.com/@${esc(c[1])}?utm_source=glosilyservice&utm_medium=referral" target="_blank" rel="noopener">${esc(c[0])}</a>`:'';
function drawCats(){
  const box=$('cats');if(!box)return;
  const K=C.categories||[];
  box.innerHTML=K.map(k=>`<button type="button" class="cat" data-k="${esc(k.name)}"><img src="${esc(k.img)}" alt="" loading="lazy"><span>${esc(L(k,'name'))}</span></button>`).join('')
    +`<button type="button" class="cat more" data-k=""><span>${en()?'And much more':'E muito mais'}<small>${en()?'Send us a name, photo or link':'Envie nome, foto ou link'}</small></span></button>`;
  const cr=K.filter(k=>k.credit).map(k=>credit(k.credit)),sh=C.shipImg;
  const cc=$('catCredit');if(cc)cc.innerHTML=cr.length?(en()?'Photos: ':'Fotos: ')+cr.join(', ')+(en()?' on ':' no ')+'<a href="https://unsplash.com/?utm_source=glosilyservice&utm_medium=referral" target="_blank" rel="noopener">Unsplash</a>':'';
  const si=$('shipImg');if(si&&sh){si.src=sh.src;const sc=$('shipCredit');if(sc)sc.innerHTML=(en()?'Photo: ':'Foto: ')+credit(sh.credit)+(en()?' on Unsplash':' no Unsplash')}
}
window.glosilyFilter=c=>{cat=c;occ='';draw();const s=$('produtos');s&&s.scrollIntoView({behavior:'smooth'})};
// Dados do negócio: faixa "Como funciona e quanto custa", contactos junto ao formulário e no rodapé.
let B=C.business||{};
const BL=k=>(en()&&B.en&&B.en[k])||B[k]||'';
const fmtDate=d=>d.toLocaleDateString(en()?'en-GB':'pt-PT',{day:'numeric',month:'long'});
function arrival(r){if(!Array.isArray(r)||r.length<2)return '';const a=new Date(Date.now()+r[0]*864e5),b=new Date(Date.now()+r[1]*864e5);return fmtDate(a)+' – '+fmtDate(b)}
function drawBusiness(){
  const fx=$('facts');
  if(fx){
    const items=[['leadTime','Prazo típico','Typical lead time'],['payment','Pagamento','Payment'],['delivery','Entrega','Delivery'],['customs','Alfândega','Customs'],['returns','Defeitos e devoluções','Defects and returns']].filter(i=>BL(i[0])).map(i=>[en()?i[2]:i[1],esc(BL(i[0]))]);
    const tr=B.transit||{},air=arrival(tr.air),sea=arrival(tr.sea);
    if(air||sea)items.unshift([en()?'If you order today':'Se pedir hoje',[air&&(en()?'By air: around ':'Por via aérea: por volta de ')+air,sea&&(en()?'By sea: around ':'Por via marítima: por volta de ')+sea].filter(Boolean).join('<br>')]);
    fx.hidden=!items.length;
    fx.innerHTML=items.map(i=>`<div class="fact"><b>${i[0]}</b><p>${i[1]}</p></div>`).join('');
  }
  const S=window.GLOSILY_SETTINGS||{},wa=S.whatsapp||B.whatsapp||'',mail=S.email||B.email||'';
  const waTxt=wa?'+'+wa.replace(/^(258)(\d{2})(\d{3})(\d+)$/,'$1 $2 $3 $4'):'';
  const rows=[
    wa&&[en()?'WhatsApp / phone':'WhatsApp / telefone',`<a href="https://wa.me/${esc(wa)}" target="_blank" rel="noopener">${esc(waTxt)}</a>`],
    B.phone&&[en()?'Phone':'Telefone',`<a href="tel:${esc(B.phone.replace(/[^\d+]/g,''))}">${esc(B.phone)}</a>`],
    mail&&['E-mail',`<a href="mailto:${esc(mail)}">${esc(mail)}</a>`],
    B.city&&[en()?'Where we are':'Onde estamos',esc(B.city)],
    BL('area')&&[en()?'Delivery area':'Zona de entrega',esc(BL('area'))],
    BL('hours')&&[en()?'Opening hours':'Horário',esc(BL('hours'))]
  ].filter(Boolean);
  const cl=$('contactList');
  if(cl){cl.hidden=!rows.length;cl.innerHTML=rows.map(r=>`<li><span>${r[0]}</span>${r[1]}</li>`).join('')}
  const ft=$('footContact');
  if(ft)ft.innerHTML=[wa&&`<a href="https://wa.me/${esc(wa)}" target="_blank" rel="noopener">WhatsApp ${esc(waTxt)}</a>`,mail&&`<a href="mailto:${esc(mail)}">${esc(mail)}</a>`,B.city&&esc(B.city)].filter(Boolean).join(' · ');
}
document.addEventListener('glosily:settings',drawBusiness);
function openDlg(p){
  const d=$('pDlg');if(!d||!d.showModal)return quote(p);
  let col='',pic=0;const G=(p.imgs&&p.imgs.length?p.imgs:(p.img?[p.img]:[]));
  const body=()=>{$('pBody').innerHTML=(G.length?`<div class="gal"><img src="${esc(G[pic])}" alt="${esc(L(p,'name'))}">${G.length>1?`<div class="thumbs">${G.map((g,i)=>`<button type="button" class="${i===pic?'on':''}" data-pic="${i}" aria-label="${en()?'Photo':'Foto'} ${i+1}"><img src="${esc(g)}" alt=""></button>`).join('')}</div>`:''}</div>`:'')
    +`<div class="dlg-head">${badge(p)}</div><h3>${esc(L(p,'name'))}</h3><p>${esc(L(p,'desc'))}</p>`
    +(p.features&&p.features.length?`<ul>${p.features.map(f=>`<li>${esc(f)}</li>`).join('')}</ul>`:'')
    +(p.colors&&p.colors.length?`<div class="cols"><span>${en()?'Colour:':'Cor:'}</span>${p.colors.map(c=>`<button type="button" class="chip${c===col?' on':''}" data-col="${esc(c)}">${esc(c)}</button>`).join('')}</div>`:'')
    +`<p class="price">${p.from?priceTxt(p):(en()?'Price on request':'Preço sob cotação')}</p><button type="button" class="btn" data-go>${en()?'Request a quote':'Pedir orçamento'}</button>`};
  body();
  $('pBody').onclick=e=>{const c=e.target.closest('[data-col]');if(c){col=c.dataset.col;body();return}const g=e.target.closest('[data-pic]');if(g){pic=+g.dataset.pic;body();return}if(e.target.closest('[data-go]')){d.close();quote(p,col)}};
  window.track&&track('product_view',p.id);
  d.showModal();
}
document.addEventListener('click',e=>{
  const f=e.target.closest('#filters [data-c]');if(f){cat=f.dataset.c;draw();return}
  const o=e.target.closest('#filters [data-o]');if(o){occ=occ===o.dataset.o?'':o.dataset.o;draw();return}
  const k=e.target.closest('#cats [data-k]');
  if(k){window.selectProduct&&selectProduct('Outro produto / pedido personalizado');const m=$('message');if(m&&k.dataset.k&&!m.value)m.value=(en()?'Category: ':'Categoria: ')+k.dataset.k+'. ';window.track&&track('category_click',k.dataset.k||'outro');setTimeout(()=>m&&m.focus({preventScroll:true}),600);return}
  const d=e.target.closest('[data-d]'),q=e.target.closest('[data-q]');
  if(d)openDlg(P.find(p=>p.id===d.dataset.d));else if(q)quote(P.find(p=>p.id===q.dataset.q));
});
const dlg=$('pDlg');if(dlg)dlg.addEventListener('click',e=>{if(e.target===dlg||e.target.closest('.x'))dlg.close()});
if(sel){sel.addEventListener('change',estimate);$('quantity').addEventListener('change',estimate)}
document.addEventListener('glosily:lang',()=>{draw();drawBusiness();estimate()});
draw();drawBusiness();
// Conteúdos vindos da Área da equipa (Supabase): actualiza catálogo, FAQ, categorias e dados do negócio.
document.addEventListener('glosily:content',()=>{C=window.GLOSILY_CONTENT||{};P=C.products||[];B=C.business||{};if(!P.some(p=>p.cat===cat))cat='';fillSelect();draw();drawBusiness();estimate()});
})();
