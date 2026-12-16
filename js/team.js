// Área da equipa: assistência, broadcast, produtos e preços, conteúdos do site.
// Usa o cliente Supabase (db), leads, esc, toast, openModal/closeModal e fmtMT definidos em app.js.
(()=>{
const $=id=>document.getElementById(id);
const digits=v=>String(v||'').replace(/\D/g,'');
const fmtD=t=>new Date(t).toLocaleDateString('pt-PT');
const fmtDT=t=>new Date(t).toLocaleString('pt-PT',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
const slug=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,50)||'produto';
const lines=v=>String(v||'').split('\n').map(x=>x.trim()).filter(Boolean);
const commas=v=>String(v||'').split(',').map(x=>x.trim()).filter(Boolean);
const num=v=>v===''||v==null?null:Number(v);
const siteLink=code=>`${location.origin}${location.pathname}?pedido=${encodeURIComponent(code)}#acompanhar`;
const STATUSES=['Novo','Contactado','Qualificado','Fechado','Perdido'];
const STAGES=['Pedido recebido','Cotação enviada','Confirmado','Em trânsito','Desalfandegamento','Pronto para levantar','Entregue','Cancelado'];
function csv(rows,name){
  const c=v=>{v=String(v??'');return /[;"\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
  const blob=new Blob(['﻿'+rows.map(r=>r.map(c).join(';')).join('\n')],{type:'text/csv;charset=utf-8'});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500);
}
function modal(title,html){$('teamModalTitle').textContent=title;$('teamModalBody').innerHTML=html;openModal('teamModal')}

// Fotos: reduz para no máximo 1400 px e envia para o Storage do Supabase (pasta pública "site").
async function uploadImg(file){
  if(!/^image\//.test(file.type))throw new Error('Escolha uma imagem.');
  let bmp;try{bmp=await createImageBitmap(file)}catch(e){throw new Error('Não foi possível ler esta imagem.')}
  const k=Math.min(1,1400/Math.max(bmp.width,bmp.height)),w=Math.round(bmp.width*k),h=Math.round(bmp.height*k);
  const cv=document.createElement('canvas');cv.width=w;cv.height=h;const g=cv.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,w,h);g.drawImage(bmp,0,0,w,h);
  const blob=await new Promise(r=>cv.toBlob(r,'image/jpeg',.85));
  const path=`img/${Date.now()}-${Math.random().toString(36).slice(2,8)}.jpg`;
  const {error}=await db.storage.from('site').upload(path,blob,{contentType:'image/jpeg',cacheControl:'31536000'});
  if(error)throw new Error('Falha ao enviar a foto.');
  return db.storage.from('site').getPublicUrl(path).data.publicUrl;
}

// ---------------------------------------------------------------- Assistência
let support=[];
async function loadSupport(){
  const {data,error}=await db.from('support_requests').select('*').order('created_at',{ascending:false}).limit(500);
  if(error){toast('Erro ao carregar a assistência.');return false}
  support=data||[];badge();return true;
}
function badge(){const n=support.filter(s=>s.status==='Aberto').length,b=$('supBadge');if(b){b.hidden=!n;b.textContent=n}}
function renderSupport(){
  const box=$('tabSupport');
  const f=box.querySelector('#supFilter')?.value??'Aberto',q=(box.querySelector('#supSearch')?.value||'').toLowerCase();
  const list=support.filter(s=>(!f||s.status===f)&&[s.name,s.phone,s.track_code,s.message,s.topic].join(' ').toLowerCase().includes(q));
  const c=k=>support.filter(s=>s.status===k).length;
  const lead=code=>code&&leads.find(l=>l.track_code===code);
  box.innerHTML=`<div class="stats"><div class="stat"><span>Abertos</span><strong>${c('Aberto')}</strong></div><div class="stat"><span>Respondidos</span><strong>${c('Respondido')}</strong></div><div class="stat"><span>Resolvidos</span><strong>${c('Resolvido')}</strong></div><div class="stat"><span>Total</span><strong>${support.length}</strong></div></div>
  <div class="panel"><div class="panel-head"><h3>Pedidos de ajuda</h3><div class="toolbar"><input id="supSearch" placeholder="Pesquisar..." value="${esc(q)}"><select id="supFilter"><option value="">Todos</option>${['Aberto','Respondido','Resolvido'].map(s=>`<option${s===f?' selected':''}>${s}</option>`).join('')}</select><button class="iconbtn" data-sup-reload>Actualizar</button></div></div>
  <p class="hint">Os clientes pedem ajuda no site em "Pedir assistência" (secção Acompanhar e rodapé). "Responder" abre o WhatsApp do cliente com uma mensagem pronta; o envio é feito por si.</p>
  <div class="table-wrap"><table><thead><tr><th>Data</th><th>Cliente</th><th>Assunto e mensagem</th><th>Estado</th><th>Acções</th></tr></thead><tbody>${list.length?list.map(s=>{const l=lead(s.track_code);return `<tr>
    <td>${fmtDT(s.created_at)}</td>
    <td><b>${esc(s.name)}</b><br>${esc(s.phone)}${s.track_code?`<br><span class="stage-txt">${esc(s.track_code)}${l?' · '+esc(l.stage):''}</span>`:''}</td>
    <td class="msg"><b>${esc(s.topic)}</b><br>${esc(s.message)}${s.staff_note?`<br><span class="stage-txt">Nota: ${esc(s.staff_note)}</span>`:''}</td>
    <td><span class="status s-${esc(s.status)}">${esc(s.status)}</span></td>
    <td><div class="row-actions"><button class="iconbtn" data-sup-reply="${esc(s.id)}">Responder</button>${s.status!=='Resolvido'?`<button class="iconbtn" data-sup-done="${esc(s.id)}">Resolvido</button>`:''}<button class="iconbtn" data-sup-note="${esc(s.id)}">Nota</button>${l?`<button class="iconbtn" data-sup-lead="${esc(l.id)}">Ver pedido</button>`:''}<button class="iconbtn" data-sup-del="${esc(s.id)}">Apagar</button></div></td></tr>`}).join(''):`<tr><td colspan="5" class="empty">${support.length?'Nada com estes critérios.':'Ainda não há pedidos de ajuda.'}</td></tr>`}</tbody></table></div></div>`;
}
async function setSupport(id,patch){
  const {error}=await db.from('support_requests').update(patch).eq('id',id);
  if(error){toast('Erro ao guardar.');return}
  Object.assign(support.find(s=>s.id===id)||{},patch);badge();renderSupport();
}
$('tabSupport').addEventListener('input',e=>{if(e.target.id==='supSearch'){const p=e.target.selectionStart;renderSupport();const i=$('supSearch');i.focus();i.setSelectionRange(p,p)}});
$('tabSupport').addEventListener('change',e=>{if(e.target.id==='supFilter')renderSupport()});
$('tabSupport').addEventListener('click',async e=>{
  const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if('supReload' in d){await loadSupport();renderSupport();return}
  const s=support.find(x=>x.id===(d.supReply||d.supDone||d.supNote||d.supDel));
  if(d.supLead){editLead(d.supLead);return}
  if(!s)return;
  if(d.supReply){
    const ph=digits(s.phone);if(!ph){toast('Número inválido.');return}
    const msg=`Olá ${s.name.split(' ')[0]}, é a equipa GlosilyService. Recebemos a sua mensagem sobre "${s.topic}"${s.track_code?` (pedido ${s.track_code})`:''}. `;
    window.open(`https://wa.me/${ph}?text=${encodeURIComponent(msg)}`,'_blank','noopener');
    if(s.status==='Aberto')setSupport(s.id,{status:'Respondido'});
  }else if(d.supDone)setSupport(s.id,{status:'Resolvido'});
  else if(d.supDel){if(!confirm(`Apagar o pedido de ajuda de "${s.name}"?`))return;const {error}=await db.from('support_requests').delete().eq('id',s.id);if(error){toast('Erro ao apagar.');return}support=support.filter(x=>x.id!==s.id);badge();renderSupport()}
  else if(d.supNote){
    modal('Nota interna',`<form class="modal-form" id="supNoteForm"><p class="hint"><b>${esc(s.name)}</b> · ${esc(s.topic)}<br>${esc(s.message)}</p><div class="field"><label>Estado</label><select id="snStatus">${['Aberto','Respondido','Resolvido'].map(x=>`<option${x===s.status?' selected':''}>${x}</option>`).join('')}</select></div><div class="field"><label>Nota (só a equipa vê)</label><textarea id="snNote" maxlength="2000">${esc(s.staff_note||'')}</textarea></div><div class="modal-actions"><button type="button" class="small-btn" onclick="closeModal('teamModal')">Cancelar</button><button class="btn">Guardar</button></div></form>`);
    $('supNoteForm').onsubmit=async ev=>{ev.preventDefault();await setSupport(s.id,{status:$('snStatus').value,staff_note:$('snNote').value.trim()||null});closeModal('teamModal')};
  }
});

// ---------------------------------------------------------------- Broadcast
let bcs=[],openBc=null;
const FIELDS=[['{nome}','Primeiro nome'],['{produto}','Produto'],['{codigo}','Código'],['{fase}','Fase'],['{link}','Link de acompanhamento']];
const fill=(m,l)=>m.replace(/\{nome\}/g,(l.name||'').split(' ')[0]).replace(/\{produto\}/g,l.product||'').replace(/\{codigo\}/g,l.track_code||'').replace(/\{fase\}/g,l.stage||'').replace(/\{link\}/g,l.track_code?siteLink(l.track_code):'');
function audience(a){
  const seen=new Set(),q=(a.product||'').toLowerCase();let skipped=0;
  const list=leads.filter(l=>(!a.statuses||!a.statuses.length||a.statuses.includes(l.status))&&(!a.stage||l.stage===a.stage)&&(!q||(l.product||'').toLowerCase().includes(q))&&(!a.since||new Date(l.created_at)>=new Date(a.since)))
    .filter(l=>{if(l.no_broadcast){skipped++;return false}const d=digits(l.phone);if(d.length<8||seen.has(d))return false;seen.add(d);return true});
  return {list,skipped};
}
function readAud(){return {statuses:[...document.querySelectorAll('#bcStatuses input:checked')].map(i=>i.value),stage:$('bcStage').value,product:$('bcProduct').value.trim(),since:$('bcSince').value}}
async function loadBcs(){const {data,error}=await db.from('broadcasts').select('*').order('created_at',{ascending:false}).limit(100);if(!error)bcs=data||[]}
function renderBroadcast(){
  const box=$('tabBroadcast');
  if(openBc){renderBcDetail(box);return}
  const keep=$('bcMsg')?{t:$('bcTitle').value,m:$('bcMsg').value,a:readAud()}:{t:'',m:'Olá {nome}, ',a:{statuses:STATUSES.filter(s=>s!=='Perdido')}};
  box.innerHTML=`<div class="panel"><div class="panel-head"><h3>Nova mensagem para vários clientes</h3></div>
  <p class="hint">O WhatsApp não permite envio automático em massa a partir de um site. Aqui escolhe os clientes e escreve a mensagem; depois abre cada conversa já preenchida com um toque e carrega em Enviar. Para listas grandes, exporte o CSV e use as listas de transmissão do WhatsApp Business. Clientes marcados com "Não quer receber mensagens de divulgação" ficam sempre de fora.</p>
  <div class="grid2"><div class="modal-form">
    <div class="field"><label>Título (só para si)</label><input id="bcTitle" maxlength="120" placeholder="Ex.: Chegada do contentor de Janeiro" value="${esc(keep.t)}"></div>
    <div class="field"><label>Estado do atendimento</label><div class="checks" id="bcStatuses">${STATUSES.map(s=>`<label class="check"><input type="checkbox" value="${s}"${(keep.a.statuses||[]).includes(s)?' checked':''}> ${s}</label>`).join('')}</div></div>
    <div class="two"><div class="field"><label>Fase do pedido</label><select id="bcStage"><option value="">Todas</option>${STAGES.map(s=>`<option${s===keep.a.stage?' selected':''}>${s}</option>`).join('')}</select></div><div class="field"><label>Pedidos desde</label><input id="bcSince" type="date" value="${esc(keep.a.since||'')}"></div></div>
    <div class="field"><label>Produto contém</label><input id="bcProduct" placeholder="Ex.: mochila" value="${esc(keep.a.product||'')}"></div>
  </div><div class="modal-form">
    <div class="field"><label>Mensagem</label><textarea id="bcMsg" rows="7" maxlength="2000">${esc(keep.m)}</textarea></div>
    <div class="chips-row">${FIELDS.map(f=>`<button type="button" class="iconbtn" data-ins="${f[0]}" title="${f[1]}">${f[0]}</button>`).join('')}</div>
    <div class="preview" id="bcPreview"></div>
    <button class="btn" id="bcCreate">Preparar lista</button>
  </div></div></div>
  <div class="panel"><div class="panel-head"><h3>Mensagens preparadas</h3></div><div class="table-wrap"><table><thead><tr><th>Data</th><th>Título</th><th>Enviadas</th><th>Acções</th></tr></thead><tbody>${bcs.length?bcs.map(b=>`<tr><td>${fmtD(b.created_at)}</td><td><b>${esc(b.title)}</b><br><span class="stage-txt">${esc(b.message.slice(0,90))}${b.message.length>90?'…':''}</span></td><td>${b.sent.length} / ${b.recipients.length}<div class="bar"><i style="width:${b.recipients.length?Math.round(b.sent.length/b.recipients.length*100):0}%"></i></div></td><td><div class="row-actions"><button class="iconbtn" data-bc-open="${esc(b.id)}">Abrir</button><button class="iconbtn" data-bc-del="${esc(b.id)}">Apagar</button></div></td></tr>`).join(''):'<tr><td colspan="4" class="empty">Ainda não preparou nenhuma mensagem.</td></tr>'}</tbody></table></div></div>`;
  bcPreview();
}
function bcPreview(){
  const p=$('bcPreview');if(!p)return;
  const {list,skipped}=audience(readAud()),m=$('bcMsg').value;
  p.innerHTML=`<b>${list.length} cliente${list.length===1?'':'s'}</b>${skipped?` · ${skipped} sem divulgação ficam de fora`:''}${list[0]?`<p>Exemplo para ${esc(list[0].name)}:</p><blockquote>${esc(fill(m,list[0]))}</blockquote>`:'<p>Nenhum cliente com estes critérios.</p>'}`;
  $('bcCreate').disabled=!list.length||!m.trim();
}
function renderBcDetail(box){
  const b=openBc,byId=Object.fromEntries(leads.map(l=>[l.id,l])),rec=b.recipients.map(id=>byId[id]).filter(Boolean);
  box.innerHTML=`<div class="panel"><div class="panel-head"><h3>${esc(b.title)}</h3><div class="toolbar"><button class="iconbtn" data-bc-back>← Voltar</button><button class="iconbtn" data-bc-csv>Exportar CSV</button><button class="iconbtn" data-bc-copy>Copiar números</button></div></div>
  <p class="hint">Enviadas: <b>${b.sent.length} / ${b.recipients.length}</b>. "Abrir WhatsApp" abre a conversa com a mensagem já escrita e marca como enviada; confirme o envio no WhatsApp.</p><blockquote class="preview">${esc(b.message)}</blockquote>
  <div class="table-wrap"><table><thead><tr><th>Cliente</th><th>Telefone</th><th>Estado</th><th>Acções</th></tr></thead><tbody>${rec.map(l=>{const s=b.sent.includes(l.id);return `<tr><td><b>${esc(l.name)}</b><br><span class="stage-txt">${esc(l.product)}</span></td><td>${esc(l.phone)}</td><td>${s?'<span class="status s-Resolvido">Enviada</span>':'<span class="status s-Aberto">Por enviar</span>'}</td><td><div class="row-actions"><button class="iconbtn" data-bc-wa="${esc(l.id)}">Abrir WhatsApp</button>${s?`<button class="iconbtn" data-bc-unsent="${esc(l.id)}">Desmarcar</button>`:''}</div></td></tr>`}).join('')||'<tr><td colspan="4" class="empty">Os clientes desta lista já não existem.</td></tr>'}</tbody></table></div></div>`;
}
async function saveSent(){const {error}=await db.from('broadcasts').update({sent:openBc.sent}).eq('id',openBc.id);if(error)toast('Erro ao guardar o progresso.')}
$('tabBroadcast').addEventListener('input',e=>{if(e.target.closest('#bcMsg,#bcProduct,#bcTitle'))bcPreview()});
$('tabBroadcast').addEventListener('change',e=>{if(e.target.closest('#bcStatuses,#bcStage,#bcSince'))bcPreview()});
$('tabBroadcast').addEventListener('click',async e=>{
  const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.ins){const t=$('bcMsg'),p=t.selectionStart??t.value.length;t.value=t.value.slice(0,p)+d.ins+t.value.slice(t.selectionEnd??p);t.focus();t.setSelectionRange(p+d.ins.length,p+d.ins.length);bcPreview();return}
  if(b.id==='bcCreate'){
    const a=readAud(),{list}=audience(a),m=$('bcMsg').value.trim();if(!list.length||!m)return;
    const title=$('bcTitle').value.trim()||('Mensagem de '+fmtD(Date.now()));
    const {data,error}=await db.from('broadcasts').insert({title,message:m,audience:a,recipients:list.map(l=>l.id)}).select().single();
    if(error){toast('Erro ao preparar a lista.');return}
    bcs.unshift(data);openBc=data;$('bcMsg').value='';renderBroadcast();toast(`Lista preparada: ${list.length} clientes.`);return;
  }
  if(d.bcOpen){openBc=bcs.find(x=>x.id===d.bcOpen)||null;renderBroadcast();return}
  if('bcBack' in d){openBc=null;renderBroadcast();return}
  if(d.bcDel){const x=bcs.find(y=>y.id===d.bcDel);if(!x||!confirm(`Apagar "${x.title}"? Os clientes não são afectados.`))return;const {error}=await db.from('broadcasts').delete().eq('id',x.id);if(error){toast('Erro ao apagar.');return}bcs=bcs.filter(y=>y!==x);renderBroadcast();return}
  if(!openBc)return;
  const rec=()=>leads.filter(l=>openBc.recipients.includes(l.id));
  if('bcCsv' in d){csv([['Nome','Telefone','Produto','Código','Mensagem'],...rec().map(l=>[l.name,'+'+digits(l.phone),l.product,l.track_code,fill(openBc.message,l)])],`broadcast-${slug(openBc.title)}.csv`);return}
  if('bcCopy' in d){const t=rec().map(l=>'+'+digits(l.phone)).join('\n');try{await navigator.clipboard.writeText(t);toast('Números copiados.')}catch(_){modal('Números',`<textarea rows="10" style="width:100%">${esc(t)}</textarea>`)}return}
  if(d.bcWa){const l=leads.find(x=>x.id===d.bcWa);if(!l)return;window.open(`https://wa.me/${digits(l.phone)}?text=${encodeURIComponent(fill(openBc.message,l))}`,'_blank','noopener');if(!openBc.sent.includes(l.id)){openBc.sent=[...openBc.sent,l.id];await saveSent()}renderBroadcast();return}
  if(d.bcUnsent){openBc.sent=openBc.sent.filter(x=>x!==d.bcUnsent);await saveSent();renderBroadcast()}
});

// ---------------------------------------------------------------- Produtos e preços
let prods=[],cats=[];
async function loadProducts(){
  const [p,c]=await Promise.all([db.from('products').select('*').order('sort').order('name'),db.from('categories').select('*').order('sort').order('name')]);
  if(p.error||c.error){toast('Erro ao carregar o catálogo.');return}
  prods=p.data||[];cats=c.data||[];
}
const priceShow=p=>p.price_from==null?'Sob cotação':(p.price_to&&Number(p.price_to)>Number(p.price_from)?fmtMT(p.price_from).replace(' MT','')+' – '+fmtMT(p.price_to):(p.price_is_min?'A partir de ':'')+fmtMT(p.price_from));
function renderProducts(){
  const box=$('tabProducts'),q=(box.querySelector('#prSearch')?.value||'').toLowerCase();
  const list=prods.filter(p=>[p.name,p.cat].join(' ').toLowerCase().includes(q));
  box.innerHTML=`<div class="panel"><div class="panel-head"><h3>Catálogo (${prods.length})</h3><div class="toolbar"><input id="prSearch" placeholder="Pesquisar produto..." value="${esc(q)}"><button class="btn" data-pr-new>+ Novo produto</button></div></div>
  <p class="hint">Mude o preço directamente na linha e carregue em Guardar. Sem preço, o site mostra "Sob cotação". Com "de" e "até", mostra o intervalo; com "a partir de", mostra "A partir de". Valores em MT por unidade.</p>
  <div class="table-wrap"><table class="prtable"><thead><tr><th></th><th>Produto</th><th>Preço (MT)</th><th>Disponibilidade</th><th>No site</th><th>Acções</th></tr></thead><tbody>${list.map(p=>`<tr data-id="${esc(p.id)}">
    <td>${p.img?`<img class="thumb" src="${esc(p.img)}" alt="">`:'<span class="thumb"></span>'}</td>
    <td><b>${esc(p.name)}</b><br><span class="stage-txt">${esc(p.cat||'Sem categoria')}</span></td>
    <td><div class="pricebox"><input type="number" min="0" step="1" placeholder="de" value="${p.price_from??''}" data-f="price_from"><input type="number" min="0" step="1" placeholder="até" value="${p.price_to??''}" data-f="price_to"><label class="check"><input type="checkbox" data-f="price_is_min"${p.price_is_min?' checked':''}> a partir de</label><button class="iconbtn" data-pr-price>Guardar</button></div><span class="stage-txt">${esc(priceShow(p))}</span></td>
    <td><button class="iconbtn" data-pr-stock>${p.stock?'✓ Entrega imediata':'Por encomenda'}</button></td>
    <td><button class="iconbtn" data-pr-vis>${p.visible?'👁 Visível':'Escondido'}</button></td>
    <td><div class="row-actions"><button class="iconbtn" data-pr-edit>Editar</button><button class="iconbtn" data-pr-del>Apagar</button></div></td></tr>`).join('')||'<tr><td colspan="6" class="empty">Sem produtos. Carregue em "+ Novo produto".</td></tr>'}</tbody></table></div></div>`;
}
async function patchProduct(id,patch,msg){
  const {data,error}=await db.from('products').update(patch).eq('id',id).select().single();
  if(error){toast('Erro ao guardar o produto.');return false}
  prods[prods.findIndex(p=>p.id===id)]=data;renderProducts();toast(msg||'Produto guardado.');return true;
}
function productForm(p){
  const n=!p;p=p||{name:'',cat:'',description:'',features:[],colors:[],occasions:[],imgs:[],img:'',stock:false,visible:true,price_from:null,price_to:null,price_is_min:false,en:{},sort:(prods.length+1)*10};
  let imgs=(p.imgs&&p.imgs.length?p.imgs:(p.img?[p.img]:[])).slice();
  const catList=[...new Set([...cats.map(c=>c.name),...prods.map(x=>x.cat)].filter(Boolean))];
  modal(n?'Novo produto':'Editar produto',`<form class="modal-form" id="prForm">
    <div class="field"><label>Nome *</label><input id="pfName" required minlength="2" maxlength="120" value="${esc(p.name)}"></div>
    <div class="two"><div class="field"><label>Categoria</label><input id="pfCat" list="pfCats" maxlength="60" value="${esc(p.cat)}"><datalist id="pfCats">${catList.map(c=>`<option value="${esc(c)}">`).join('')}</datalist></div><div class="field"><label>Ordem no catálogo</label><input id="pfSort" type="number" step="1" value="${p.sort??0}"></div></div>
    <div class="field"><label>Descrição curta</label><textarea id="pfDesc" maxlength="600" rows="3">${esc(p.description)}</textarea></div>
    <div class="field"><label>Características (uma por linha)</label><textarea id="pfFeat" rows="4">${esc((p.features||[]).join('\n'))}</textarea></div>
    <div class="two"><div class="field"><label>Cores (separadas por vírgula)</label><input id="pfColors" value="${esc((p.colors||[]).join(', '))}"></div><div class="field"><label>Colecções (separadas por vírgula)</label><input id="pfOcc" placeholder="Regresso às aulas, Escritório" value="${esc((p.occasions||[]).join(', '))}"></div></div>
    <fieldset class="fs"><legend>Preço (MT, por unidade)</legend><div class="two"><div class="field"><label>De</label><input id="pfFrom" type="number" min="0" step="1" value="${p.price_from??''}"></div><div class="field"><label>Até (opcional)</label><input id="pfTo" type="number" min="0" step="1" value="${p.price_to??''}"></div></div><label class="check"><input type="checkbox" id="pfMin"${p.price_is_min?' checked':''}> Mostrar como "A partir de"</label><p class="hint">Vazio = "Sob cotação" no site.</p></fieldset>
    <div class="two"><label class="check"><input type="checkbox" id="pfStock"${p.stock?' checked':''}> Entrega imediata (já disponível)</label><label class="check"><input type="checkbox" id="pfVis"${p.visible?' checked':''}> Visível no site</label></div>
    <fieldset class="fs"><legend>Fotos</legend><div class="pics" id="pfPics"></div><label class="iconbtn upl">+ Adicionar fotos<input type="file" id="pfFiles" accept="image/*" multiple hidden></label><p class="hint">A primeira foto é a principal. As fotos são reduzidas automaticamente.</p></fieldset>
    <details class="fs"><summary>Versão em inglês (opcional)</summary><div class="field"><label>Name</label><input id="pfEnName" value="${esc((p.en||{}).name||'')}"></div><div class="field"><label>Category</label><input id="pfEnCat" value="${esc((p.en||{}).cat||'')}"></div><div class="field"><label>Description</label><textarea id="pfEnDesc" rows="2">${esc((p.en||{}).desc||'')}</textarea></div></details>
    <div class="error" id="pfErr"></div>
    <div class="modal-actions"><button type="button" class="small-btn" onclick="closeModal('teamModal')">Cancelar</button><button class="btn" id="pfSave">Guardar produto</button></div></form>`);
  const pics=()=>{$('pfPics').innerHTML=imgs.map((u,i)=>`<div class="pic"><img src="${esc(u)}" alt="">${i?`<button type="button" data-main="${i}" title="Tornar principal">★</button>`:'<span>Principal</span>'}<button type="button" data-rm="${i}" title="Remover">✕</button></div>`).join('')||'<p class="hint">Sem fotos.</p>'};
  pics();
  $('pfPics').onclick=e=>{const m=e.target.closest('[data-main]'),r=e.target.closest('[data-rm]');if(m){const [x]=imgs.splice(+m.dataset.main,1);imgs.unshift(x);pics()}if(r){imgs.splice(+r.dataset.rm,1);pics()}};
  $('pfFiles').onchange=async e=>{const fs=[...e.target.files];e.target.value='';for(const f of fs){$('pfSave').disabled=true;$('pfPics').insertAdjacentHTML('beforeend','<p class="hint" id="pfUp">A enviar foto...</p>');try{imgs.push(await uploadImg(f))}catch(err){toast(err.message)}$('pfUp')&&$('pfUp').remove();pics();$('pfSave').disabled=false}};
  $('prForm').onsubmit=async e=>{
    e.preventDefault();const err=$('pfErr');err.style.display='none';
    const from=num($('pfFrom').value),to=num($('pfTo').value);
    if(to!=null&&from==null){err.textContent='Indique o preço "De" antes do "Até".';err.style.display='block';return}
    if(to!=null&&to<from){err.textContent='O preço "Até" tem de ser maior que o "De".';err.style.display='block';return}
    const row={name:$('pfName').value.trim(),cat:$('pfCat').value.trim(),description:$('pfDesc').value.trim(),features:lines($('pfFeat').value),colors:commas($('pfColors').value),occasions:commas($('pfOcc').value),
      imgs,img:imgs[0]||'',stock:$('pfStock').checked,visible:$('pfVis').checked,price_from:from,price_to:to,price_is_min:$('pfMin').checked,sort:Number($('pfSort').value)||0,
      en:{name:$('pfEnName').value.trim(),cat:$('pfEnCat').value.trim(),desc:$('pfEnDesc').value.trim()}};
    Object.keys(row.en).forEach(k=>{if(!row.en[k])delete row.en[k]});
    let res;
    if(n){let id=slug(row.name);if(prods.some(x=>x.id===id))id+='-'+Math.random().toString(36).slice(2,6);res=await db.from('products').insert({...row,id}).select().single()}
    else res=await db.from('products').update(row).eq('id',p.id).select().single();
    if(res.error){err.textContent='Não foi possível guardar. Confirme os campos.';err.style.display='block';return}
    if(n)prods.push(res.data);else prods[prods.findIndex(x=>x.id===p.id)]=res.data;
    prods.sort((a,b)=>a.sort-b.sort||a.name.localeCompare(b.name));
    closeModal('teamModal');renderProducts();toast('Produto guardado. Já aparece no site.');
  };
}
$('tabProducts').addEventListener('input',e=>{if(e.target.id==='prSearch'){const p=e.target.selectionStart;renderProducts();const i=$('prSearch');i.focus();i.setSelectionRange(p,p)}});
$('tabProducts').addEventListener('click',async e=>{
  const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if('prNew' in d){productForm();return}
  const tr=b.closest('tr[data-id]');if(!tr)return;const p=prods.find(x=>x.id===tr.dataset.id);if(!p)return;
  if('prEdit' in d)productForm(p);
  else if('prStock' in d)patchProduct(p.id,{stock:!p.stock},p.stock?'Marcado como por encomenda.':'Marcado com entrega imediata.');
  else if('prVis' in d)patchProduct(p.id,{visible:!p.visible},p.visible?'Produto escondido do site.':'Produto visível no site.');
  else if('prPrice' in d){
    const v=f=>tr.querySelector(`[data-f="${f}"]`),from=num(v('price_from').value),to=num(v('price_to').value);
    if(to!=null&&(from==null||to<from)){toast('O "até" tem de ser maior que o "de".');return}
    patchProduct(p.id,{price_from:from,price_to:to,price_is_min:v('price_is_min').checked},'Preço guardado.');
  }else if('prDel' in d){
    if(!confirm(`Apagar "${p.name}" do catálogo? Para o tirar só por agora, use "Visível" em vez de apagar.`))return;
    const {error}=await db.from('products').delete().eq('id',p.id);if(error){toast('Erro ao apagar.');return}
    prods=prods.filter(x=>x!==p);renderProducts();toast('Produto apagado.');
  }
});

// ---------------------------------------------------------------- Conteúdos do site
let content={};
const TEXT_LABELS={hero_kicker:'Topo: linha pequena',hero_lead:'Topo: frase principal',hero_sub:'Topo: frase de apoio',hero_card1_label:'Topo, cartão 1: etiqueta',hero_card1_title:'Topo, cartão 1: título',
  hero_card2_label:'Topo, cartão 2: etiqueta',hero_card2_title:'Topo, cartão 2: título',hero_card2_sub:'Topo, cartão 2: subtítulo',why_us:'Porquê nós',catalog_title:'Catálogo: título',catalog_text:'Catálogo: texto',
  cats_title:'Por encomenda: título',cats_text:'Por encomenda: texto',process_title:'Processo: título',process_text:'Processo: texto',faq_title:'Perguntas frequentes: título',faq_text:'Perguntas frequentes: texto',
  contact_title:'Formulário: título',contact_text:'Formulário: texto',contact_text2:'Formulário: texto 2'};
const BIZ=[['phone','Telefone alternativo (se diferente do WhatsApp)',0],['city','Cidade / onde estão',0],['area','Zona de entrega',1],['hours','Horário',1],['responseTime','Tempo de resposta (ex.: 24 horas)',1],
  ['leadTime','Prazo típico',1],['payment','Pagamento',1],['delivery','Entrega',1],['customs','Alfândega',1],['returns','Defeitos e devoluções',1]];
async function loadContent(){
  const [s,c]=await Promise.all([db.from('site_content').select('key,data'),db.from('categories').select('*').order('sort').order('name')]);
  if(s.error||c.error){toast('Erro ao carregar os conteúdos.');return}
  content={};(s.data||[]).forEach(r=>content[r.key]=r.data||{});cats=c.data||[];
}
async function saveKey(key,data,msg){
  const {error}=await db.from('site_content').upsert({key,data});
  if(error){toast('Erro ao guardar.');return false}
  content[key]=data;toast(msg||'Guardado. O site já mostra a alteração.');return true;
}
function renderContent(){
  const box=$('tabContent'),defs=window.GLOSILY_TEXT_DEFAULTS||{},tx=(content.texts&&content.texts.items)||{},nt=content.notice||{},bz=content.business||{},be=bz.en||{},tr=bz.transit||{};
  const faq=(content.faq&&content.faq.items)||[],tes=(content.testimonials&&content.testimonials.items)||[];
  box.innerHTML=`<nav class="ctnav">${[['ctNotice','Aviso'],['ctTexts','Textos'],['ctBiz','Dados do negócio'],['ctFaq','Perguntas frequentes'],['ctTes','Opiniões'],['ctCats','Categorias']].map(x=>`<a href="#${x[0]}">${x[1]}</a>`).join('')}</nav>
  <div class="panel" id="ctNotice"><div class="panel-head"><h3>Aviso no topo do site</h3></div><p class="hint">Uma faixa curta que aparece por cima do site: promoções, chegada de encomendas, feriados.</p>
    <div class="modal-form"><label class="check"><input type="checkbox" id="ntOn"${nt.on?' checked':''}> Mostrar o aviso</label><div class="field"><label>Texto</label><input id="ntPt" maxlength="160" value="${esc(nt.pt||'')}" placeholder="Ex.: Contentor de Janeiro: últimos pedidos até dia 20"></div><div class="field"><label>Texto em inglês (opcional)</label><input id="ntEn" maxlength="160" value="${esc(nt.en||'')}"></div><button class="btn" data-save="notice">Guardar aviso</button></div></div>
  <div class="panel" id="ctTexts"><div class="panel-head"><h3>Textos do site</h3></div><p class="hint">Deixe vazio para manter o texto actual (aparece a cinzento).</p>
    <div class="txgrid">${Object.keys(TEXT_LABELS).filter(k=>defs[k]).map(k=>`<div class="field"><label>${TEXT_LABELS[k]}</label><textarea rows="2" data-tx="${k}" placeholder="${esc(defs[k].pt)}">${esc((tx[k]||{}).pt||'')}</textarea><input data-txen="${k}" placeholder="EN: ${esc(defs[k].en)}" value="${esc((tx[k]||{}).en||'')}"></div>`).join('')}</div>
    <button class="btn" data-save="texts">Guardar textos</button></div>
  <div class="panel" id="ctBiz"><div class="panel-head"><h3>Dados do negócio</h3></div><p class="hint">Aparecem na faixa "Como funciona", junto ao formulário, no rodapé e no ecrã de confirmação. O que ficar vazio não aparece. O WhatsApp e o e-mail estão em Configurações.</p>
    <div class="txgrid">${BIZ.map(f=>`<div class="field"><label>${f[1]}</label><input data-bz="${f[0]}" value="${esc(bz[f[0]]||'')}">${f[2]?`<input data-bzen="${f[0]}" placeholder="EN (opcional)" value="${esc(be[f[0]]||'')}">`:''}</div>`).join('')}
    <div class="field"><label>Dias de viagem por via aérea (mín. e máx.)</label><div class="two"><input type="number" min="0" id="trAir0" value="${(tr.air||[])[0]??''}"><input type="number" min="0" id="trAir1" value="${(tr.air||[])[1]??''}"></div></div>
    <div class="field"><label>Dias de viagem por via marítima (mín. e máx.)</label><div class="two"><input type="number" min="0" id="trSea0" value="${(tr.sea||[])[0]??''}"><input type="number" min="0" id="trSea1" value="${(tr.sea||[])[1]??''}"></div><p class="hint">Com estes dias, o site mostra "se pedir hoje, chega por volta de...".</p></div></div>
    <button class="btn" data-save="business">Guardar dados do negócio</button></div>
  <div class="panel" id="ctFaq"><div class="panel-head"><h3>Perguntas frequentes</h3><button class="iconbtn" data-add="faq">+ Pergunta</button></div><p class="hint">Perguntas sem resposta não aparecem no site.</p>
    <div id="faqEd">${faq.map((x,i)=>faqRow(x,i,faq.length)).join('')}</div><button class="btn" data-save="faq">Guardar perguntas</button></div>
  <div class="panel" id="ctTes"><div class="panel-head"><h3>Opiniões de clientes</h3><button class="iconbtn" data-add="tes">+ Opinião</button></div><p class="hint">Use só opiniões reais, com autorização do cliente. Sem opiniões, a secção fica escondida.</p>
    <div id="tesEd">${tes.map(tesRow).join('')||'<p class="hint">Ainda sem opiniões.</p>'}</div><button class="btn" data-save="tes">Guardar opiniões</button></div>
  <div class="panel" id="ctCats"><div class="panel-head"><h3>Categorias "Por encomenda"</h3><button class="iconbtn" data-add="cat">+ Categoria</button></div><p class="hint">Os cartões com foto da secção "Diga-nos o que procura".</p>
    <div id="catEd">${cats.map(catRow).join('')}</div></div>`;
}
const faqRow=(x,i,n)=>`<div class="item" data-faq><div class="item-tools"><b>${i+1}</b><button type="button" class="iconbtn" data-up>↑</button><button type="button" class="iconbtn" data-down>↓</button><button type="button" class="iconbtn" data-rm>✕</button></div><div class="field"><label>Pergunta</label><input data-k="q" maxlength="200" value="${esc(x.q||'')}"></div><div class="field"><label>Resposta</label><textarea data-k="a" rows="2" maxlength="1500">${esc(x.a||'')}</textarea></div><details><summary>Inglês (opcional)</summary><input data-k="eq" placeholder="Question" value="${esc((x.en||{}).q||'')}"><textarea data-k="ea" rows="2" placeholder="Answer">${esc((x.en||{}).a||'')}</textarea></details></div>`;
const tesRow=x=>`<div class="item" data-tes><div class="item-tools"><button type="button" class="iconbtn" data-rm>✕</button></div><div class="two"><div class="field"><label>Nome</label><input data-k="name" maxlength="80" value="${esc(x.name||'')}"></div><div class="field"><label>Cidade ou empresa</label><input data-k="role" maxlength="80" value="${esc(x.role||'')}"></div></div><div class="field"><label>Opinião</label><textarea data-k="text" rows="2" maxlength="600">${esc(x.text||'')}</textarea></div></div>`;
const catRow=c=>`<div class="item catrow" data-cat="${esc(c.id||'')}"><img class="thumb" src="${esc(c.img||'')}" alt=""><div class="field"><label>Nome</label><input data-k="name" maxlength="60" value="${esc(c.name||'')}"></div><div class="field"><label>Nome em inglês</label><input data-k="name_en" maxlength="60" value="${esc(c.name_en||'')}"></div><div class="field"><label>Ordem</label><input data-k="sort" type="number" value="${c.sort??0}"></div><label class="check"><input type="checkbox" data-k="visible"${c.visible!==false?' checked':''}> Visível</label><div class="row-actions"><label class="iconbtn upl">Trocar foto<input type="file" accept="image/*" hidden data-catfile></label><button type="button" class="iconbtn" data-catsave>Guardar</button><button type="button" class="iconbtn" data-catdel>Apagar</button></div></div>`;
function collect(sel,keys){return [...document.querySelectorAll(sel)].map(el=>{const o={};keys.forEach(k=>{const f=el.querySelector(`[data-k="${k}"]`);o[k]=f?f.value.trim():''});return o})}
$('tabContent').addEventListener('click',async e=>{
  const a=e.target.closest('.ctnav a');if(a){e.preventDefault();const t=$(a.getAttribute('href').slice(1));t&&t.scrollIntoView({behavior:'smooth'});return}
  const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  const it=b.closest('.item');
  if(it&&'rm' in d&&!it.matches('.catrow')){it.remove();return}
  if(it&&'up' in d&&it.previousElementSibling){it.parentNode.insertBefore(it,it.previousElementSibling);return}
  if(it&&'down' in d&&it.nextElementSibling){it.parentNode.insertBefore(it.nextElementSibling,it);return}
  if(d.add==='faq'){$('faqEd').insertAdjacentHTML('beforeend',faqRow({},$('faqEd').children.length,0));$('faqEd').lastElementChild.querySelector('input').focus();return}
  if(d.add==='tes'){const t=$('tesEd');if(!t.querySelector('[data-tes]'))t.innerHTML='';t.insertAdjacentHTML('beforeend',tesRow({}));t.lastElementChild.querySelector('input').focus();return}
  if(d.add==='cat'){$('catEd').insertAdjacentHTML('beforeend',catRow({sort:(cats.length+1)*10,visible:true}));$('catEd').lastElementChild.querySelector('input').focus();return}
  if(d.save==='notice'){await saveKey('notice',{on:$('ntOn').checked,pt:$('ntPt').value.trim(),en:$('ntEn').value.trim()},'Aviso guardado.');return}
  if(d.save==='texts'){const items={};document.querySelectorAll('[data-tx]').forEach(t=>{const k=t.dataset.tx,pt=t.value.trim(),en=document.querySelector(`[data-txen="${k}"]`).value.trim();if(pt||en)items[k]={pt,en}});await saveKey('texts',{items},'Textos guardados.');return}
  if(d.save==='business'){
    const bz={...(content.business||{})},en={...(bz.en||{})};
    document.querySelectorAll('[data-bz]').forEach(i=>bz[i.dataset.bz]=i.value.trim());document.querySelectorAll('[data-bzen]').forEach(i=>en[i.dataset.bzen]=i.value.trim());
    const pair=(x,y)=>{const a=num($(x).value),b=num($(y).value);return a!=null&&b!=null&&b>=a?[a,b]:null};
    bz.en=en;bz.transit={air:pair('trAir0','trAir1'),sea:pair('trSea0','trSea1')};delete bz.whatsapp;
    await saveKey('business',bz,'Dados do negócio guardados.');return;
  }
  if(d.save==='faq'){const items=collect('#faqEd [data-faq]',['q','a','eq','ea']).filter(x=>x.q).map(x=>({q:x.q,a:x.a,en:{q:x.eq,a:x.ea}}));if(await saveKey('faq',{items},'Perguntas guardadas.'))renderContent();return}
  if(d.save==='tes'){const items=collect('#tesEd [data-tes]',['name','role','text']).filter(x=>x.name&&x.text);await saveKey('testimonials',{items},'Opiniões guardadas.');return}
  const row=b.closest('.catrow');
  if(row&&'catsave' in d){
    const v=k=>row.querySelector(`[data-k="${k}"]`),rec={name:v('name').value.trim(),name_en:v('name_en').value.trim(),sort:Number(v('sort').value)||0,visible:v('visible').checked,img:row.querySelector('img').getAttribute('src')||''};
    if(rec.name.length<2){toast('Escreva o nome da categoria.');return}
    if(row.dataset.newimg){rec.credit_name='';rec.credit_user=''}
    const id=row.dataset.cat,res=id?await db.from('categories').update(rec).eq('id',id).select().single():await db.from('categories').insert(rec).select().single();
    if(res.error){toast('Erro ao guardar a categoria.');return}
    row.dataset.cat=res.data.id;delete row.dataset.newimg;const i=cats.findIndex(c=>c.id===res.data.id);i<0?cats.push(res.data):cats[i]=res.data;toast('Categoria guardada.');return;
  }
  if(row&&'catdel' in d){
    const id=row.dataset.cat;if(!confirm('Apagar esta categoria?'))return;
    if(id){const {error}=await db.from('categories').delete().eq('id',id);if(error){toast('Erro ao apagar.');return}cats=cats.filter(c=>c.id!==id)}
    row.remove();toast('Categoria apagada.');
  }
});
$('tabContent').addEventListener('change',async e=>{
  if(!e.target.matches('[data-catfile]'))return;const f=e.target.files[0];e.target.value='';if(!f)return;
  const row=e.target.closest('.catrow');toast('A enviar foto...');
  try{const u=await uploadImg(f);row.querySelector('img').src=u;row.dataset.newimg='1';toast('Foto pronta. Carregue em Guardar.')}catch(err){toast(err.message)}
});

// ---------------------------------------------------------------- Exportar pedidos
window.teamNewBroadcast=async(title,message,ids)=>{
  const {data,error}=await db.from('broadcasts').insert({title,message,audience:{lot:true},recipients:ids}).select().single();
  if(error){toast('Erro ao preparar a mensagem.');return}
  if(!loaded.bc){await loadBcs();loaded.bc=1}else bcs.unshift(data);
  openBc=bcs.find(b=>b.id===data.id)||data;showTab('broadcast');toast(`Mensagem preparada para ${ids.length} clientes.`);
};
window.exportLeads=()=>csv([['Data','Nome','Telefone','E-mail','Produto','Quantidade','Estado','Fase','Valor cotado (MT)','Envio','Código','Não quer divulgação'],
  ...leads.map(l=>[fmtD(l.created_at),l.name,l.phone,l.email,l.product,l.quantity,l.status,l.stage,l.quote_amount??'',l.shipping||'',l.track_code,l.no_broadcast?'Sim':''])],`pedidos-glosily-${new Date().toISOString().slice(0,10)}.csv`);

// ---------------------------------------------------------------- Ligação ao app.js
const loaded={};
window.teamEnter=async()=>{await loadSupport()};
window.teamTab=async tab=>{
  const box=$('tab'+tab[0].toUpperCase()+tab.slice(1));
  if(tab==='support'){if(!loaded.support){box.innerHTML='<p class="hint">A carregar...</p>'}if(await loadSupport()){loaded.support=1;renderSupport()}}
  else if(tab==='broadcast'){if(!loaded.bc){box.innerHTML='<p class="hint">A carregar...</p>';await loadBcs();loaded.bc=1}renderBroadcast()}
  else if(tab==='products'){box.innerHTML='<p class="hint">A carregar...</p>';await loadProducts();renderProducts()}
  else if(tab==='content'){box.innerHTML='<p class="hint">A carregar...</p>';await loadContent();renderContent()}
  else if(tab==='overview'){const o=support.filter(s=>s.status==='Aberto').length;$('overviewText').insertAdjacentHTML('afterbegin',`<p class="hint" style="margin-top:14px">Pedidos de ajuda por responder: <b>${o}</b>${o?' · veja em Assistência':''}.</p>`)}
};
})();
