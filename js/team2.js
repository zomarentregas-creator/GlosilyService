// Área da equipa: calculadora de cotação, lotes de envio e pagamentos.
// Usa db, leads, loadLeads, esc, toast, openModal/closeModal, fmtMT e showTab de app.js.
(()=>{
const $=id=>document.getElementById(id);
const digits=v=>String(v||'').replace(/\D/g,'');
const num=v=>v===''||v==null||isNaN(Number(v))?null:Number(v);
const r0=n=>Math.round(n);
const fmtD=t=>t?new Date(t+(String(t).length===10?'T12:00':'')).toLocaleDateString('pt-PT'):'';
const today=()=>new Date(Date.now()-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,10);
const STAGES=['Pedido recebido','Cotação enviada','Confirmado','Em trânsito','Desalfandegamento','Pronto para levantar','Entregue','Cancelado'];
const leadLabel=l=>`${l.name} · ${l.product}${l.track_code?' · '+l.track_code:''}`;
function modal(title,html){$('teamModalTitle').textContent=title;$('teamModalBody').innerHTML=html;openModal('teamModal')}

// ---------------------------------------------------------------- Calculadora de cotação
let rates=null,calcLead='';
const RATE_FIELDS=[['cny','Câmbio: 1 CNY (yuan) em MT'],['usd','Câmbio: 1 USD em MT'],['air_kg','Frete aéreo: MT por kg'],['sea_m3','Frete marítimo: MT por m³'],
  ['customs_pct','Alfândega e taxas: % sobre produto + frete'],['margin_pct','A sua margem: % sobre o custo'],['fee','Taxa fixa por pedido (MT, opcional)']];
async function loadRates(){if(rates)return;const {data}=await db.from('team_settings').select('data').eq('key','rates').maybeSingle();rates=(data&&data.data)||{}}
function compute(v){
  const miss=[];const need=(k,label)=>{const x=num(rates[k]);if(x==null)miss.push(label);return x||0};
  const fx=v.currency==='MT'?1:need(v.currency==='CNY'?'cny':'usd','câmbio '+v.currency);
  const product=v.price*v.qty*fx;
  const freight=v.mode==='Aéreo'?need('air_kg','frete aéreo por kg')*(v.kg||0):need('sea_m3','frete marítimo por m³')*(v.m3||0);
  const customs=(product+freight)*need('customs_pct','% de alfândega')/100;
  const fee=num(rates.fee)||0,cost=product+freight+customs+fee+(v.extra||0);
  const margin=cost*need('margin_pct','% de margem')/100,total=cost+margin;
  return {miss,product:r0(product),freight:r0(freight),customs:r0(customs),fee:r0(fee),extra:r0(v.extra||0),cost:r0(cost),margin:r0(margin),total:r0(total),per_unit:v.qty?r0(total/v.qty):0};
}
function readCalc(){return {price:num($('cPrice').value)||0,currency:$('cCur').value,qty:Math.max(1,num($('cQty').value)||1),mode:$('cMode').value,kg:num($('cKg').value),m3:num($('cM3').value),extra:num($('cExtra').value)||0}}
function renderCalc(){
  const box=$('tabCalc'),R=rates||{},lead=leads.find(l=>l.id===calcLead),pd=lead&&lead.quote_detail&&lead.quote_detail.inputs||{};
  box.innerHTML=`<div class="grid2 calc">
  <div class="panel"><div class="panel-head"><h3>Calcular uma cotação</h3></div>
    <div class="modal-form">
      <div class="field"><label>Pedido (opcional, para guardar o valor)</label><select id="cLead"><option value="">Sem pedido</option>${leads.filter(l=>!['Entregue','Cancelado'].includes(l.stage)||l.id===calcLead).map(l=>`<option value="${esc(l.id)}"${l.id===calcLead?' selected':''}>${esc(leadLabel(l))}</option>`).join('')}</select></div>
      <div class="two"><div class="field"><label>Preço por unidade no fornecedor</label><input id="cPrice" type="number" min="0" step="0.01" value="${esc(pd.price??'')}"></div><div class="field"><label>Moeda</label><select id="cCur">${['CNY','USD','MT'].map(c=>`<option${c===(pd.currency||'CNY')?' selected':''}>${c}</option>`).join('')}</select></div></div>
      <div class="two"><div class="field"><label>Quantidade</label><input id="cQty" type="number" min="1" step="1" value="${esc(pd.qty??1)}"></div><div class="field"><label>Envio</label><select id="cMode">${['Aéreo','Marítimo'].map(c=>`<option${c===(pd.mode||(lead&&lead.shipping)||'Aéreo')?' selected':''}>${c}</option>`).join('')}</select></div></div>
      <div class="two"><div class="field" id="fKg"><label>Peso total (kg)</label><input id="cKg" type="number" min="0" step="0.1" value="${esc(pd.kg??'')}"></div><div class="field" id="fM3"><label>Volume total (m³)</label><input id="cM3" type="number" min="0" step="0.001" value="${esc(pd.m3??'')}"></div></div>
      <div class="field"><label>Outros custos (MT, ex.: transporte até ao armazém)</label><input id="cExtra" type="number" min="0" step="1" value="${esc(pd.extra??'')}"></div>
    </div></div>
  <div class="panel"><div class="panel-head"><h3>Resultado</h3></div><div id="cOut"></div></div></div>
  <div class="panel"><div class="panel-head"><h3>Taxas da calculadora</h3></div><p class="hint">Só a equipa vê estes valores. Actualize o câmbio e o frete quando mudarem.</p>
    <div class="txgrid">${RATE_FIELDS.map(f=>`<div class="field"><label>${f[1]}</label><input type="number" min="0" step="0.01" data-rate="${f[0]}" value="${esc(R[f[0]]??'')}"></div>`).join('')}</div>
    <button class="btn" id="rSave">Guardar taxas</button></div>`;
  calcOut();
}
function calcOut(){
  const v=readCalc();$('fKg').style.display=v.mode==='Aéreo'?'':'none';$('fM3').style.display=v.mode==='Marítimo'?'':'none';
  const c=compute(v),o=$('cOut');
  if(c.miss.length){o.innerHTML=`<p class="hint">Para calcular, preencha em "Taxas da calculadora": ${c.miss.map(esc).join(', ')}.</p>`;return}
  if(!v.price){o.innerHTML='<p class="hint">Escreva o preço do fornecedor.</p>';return}
  const row=(a,b,cls)=>`<tr${cls?` class="${cls}"`:''}><td>${a}</td><td>${fmtMT(b)}</td></tr>`;
  o.innerHTML=`<table class="calc-t"><tbody>${row(`Produto (${v.qty} × ${v.price} ${v.currency})`,c.product)}${row(v.mode==='Aéreo'?`Frete aéreo (${v.kg||0} kg)`:`Frete marítimo (${v.m3||0} m³)`,c.freight)}${row('Alfândega e taxas',c.customs)}${c.fee?row('Taxa fixa',c.fee):''}${c.extra?row('Outros custos',c.extra):''}${row('Custo total',c.cost,'sub')}${row('Margem',c.margin)}${row('Preço para o cliente',c.total,'tot')}${row('Por unidade',c.per_unit)}</tbody></table>
    ${(v.mode==='Aéreo'&&!v.kg)||(v.mode==='Marítimo'&&!v.m3)?'<p class="hint">Falta o '+(v.mode==='Aéreo'?'peso':'volume')+' para o frete.</p>':''}
    <button class="btn" id="cSave"${calcLead?'':' disabled'}>Guardar no pedido</button>${calcLead?'':'<p class="hint">Escolha o pedido em cima para guardar este valor como valor cotado.</p>'}`;
}
$('tabCalc').addEventListener('input',e=>{if(e.target.closest('#cPrice,#cQty,#cKg,#cM3,#cExtra'))calcOut()});
$('tabCalc').addEventListener('change',e=>{
  if(e.target.id==='cLead'){calcLead=e.target.value;renderCalc();return}
  if(e.target.closest('#cCur,#cMode'))calcOut();
});
$('tabCalc').addEventListener('click',async e=>{
  if(e.target.id==='rSave'){
    const d={};document.querySelectorAll('[data-rate]').forEach(i=>{const x=num(i.value);if(x!=null)d[i.dataset.rate]=x});
    const {error}=await db.from('team_settings').upsert({key:'rates',data:d});if(error){toast('Erro ao guardar as taxas.');return}
    rates=d;toast('Taxas guardadas.');calcOut();return;
  }
  if(e.target.id==='cSave'&&calcLead){
    const v=readCalc(),c=compute(v);if(c.miss.length||!c.total)return;
    const l=leads.find(x=>x.id===calcLead);
    if(!confirm(`Guardar ${fmtMT(c.total)} (envio ${v.mode.toLowerCase()}) como valor cotado de ${l?l.name:'este pedido'}?`))return;
    const {error}=await db.from('leads').update({quote_amount:c.total,shipping:v.mode,quote_detail:{inputs:v,result:c,rates:{...rates},at:new Date().toISOString()}}).eq('id',calcLead);
    if(error){toast('Erro ao guardar no pedido.');return}
    await loadLeads();toast('Valor cotado guardado no pedido.');
  }
});
window.calcFor=id=>{calcLead=id;showTab('calc')};

// ---------------------------------------------------------------- Lotes de envio
let lots=[],openLot=null;
async function loadLots(){const {data,error}=await db.from('shipments').select('*').order('created_at',{ascending:false});if(!error)lots=data||[];return !error}
window.lotName=id=>{const s=lots.find(x=>x.id===id);return s?s.name:''};
const inLot=id=>leads.filter(l=>l.shipment_id===id);
function lotForm(s){
  const n=!s;s=s||{name:'',mode:'Marítimo',eta:'',notes:'',stage:'Confirmado'};
  modal(n?'Novo lote de envio':'Editar lote',`<form class="modal-form" id="lotForm">
    <div class="field"><label>Nome do lote *</label><input id="lfName" required maxlength="120" placeholder="Ex.: Contentor Janeiro 2027" value="${esc(s.name)}"></div>
    <div class="two"><div class="field"><label>Envio</label><select id="lfMode">${['Aéreo','Marítimo'].map(m=>`<option${m===s.mode?' selected':''}>${m}</option>`).join('')}</select></div><div class="field"><label>Chegada prevista</label><input id="lfEta" type="date" value="${esc(s.eta||'')}"></div></div>
    ${n?`<div class="field"><label>Fase inicial</label><select id="lfStage">${STAGES.map(x=>`<option${x===s.stage?' selected':''}>${x}</option>`).join('')}</select></div>`:''}
    <div class="field"><label>Notas (só a equipa vê)</label><textarea id="lfNotes" maxlength="2000">${esc(s.notes||'')}</textarea></div>
    <div class="modal-actions"><button type="button" class="small-btn" onclick="closeModal('teamModal')">Cancelar</button><button class="btn">Guardar lote</button></div></form>`);
  $('lotForm').onsubmit=async e=>{
    e.preventDefault();const row={name:$('lfName').value.trim(),mode:$('lfMode').value,eta:$('lfEta').value||null,notes:$('lfNotes').value.trim()||null};
    if(n)row.stage=$('lfStage').value;
    const res=n?await db.from('shipments').insert(row).select().single():await db.from('shipments').update(row).eq('id',s.id).select().single();
    if(res.error){toast('Erro ao guardar o lote.');return}
    if(n)lots.unshift(res.data);else{lots[lots.findIndex(x=>x.id===s.id)]=res.data;if(openLot&&openLot.id===s.id)openLot=res.data}
    if(!n&&row.mode!==s.mode){await db.from('leads').update({shipping:row.mode}).eq('shipment_id',s.id);await loadLeads()}
    closeModal('teamModal');if(n)openLot=res.data;renderLots();toast('Lote guardado.');
  };
}
function renderLots(){
  const box=$('tabBatches');
  if(openLot){renderLot(box);return}
  box.innerHTML=`<div class="panel"><div class="panel-head"><h3>Lotes de envio (${lots.length})</h3><button class="btn" data-lot-new>+ Novo lote</button></div>
  <p class="hint">Junte num lote os pedidos que viajam no mesmo envio aéreo ou contentor. Quando muda a fase do lote, todos os pedidos dele mudam de fase, e cada cliente vê a nova fase e a chegada prevista em "Acompanhar".</p>
  <div class="table-wrap"><table><thead><tr><th>Lote</th><th>Envio</th><th>Fase</th><th>Chegada prevista</th><th>Pedidos</th><th>Acções</th></tr></thead><tbody>${lots.map(s=>`<tr><td><b>${esc(s.name)}</b></td><td>${esc(s.mode)}</td><td>${esc(s.stage)}</td><td>${fmtD(s.eta)||'—'}</td><td>${inLot(s.id).length}</td><td><div class="row-actions"><button class="iconbtn" data-lot-open="${esc(s.id)}">Abrir</button><button class="iconbtn" data-lot-del="${esc(s.id)}">Apagar</button></div></td></tr>`).join('')||'<tr><td colspan="6" class="empty">Ainda não há lotes. Carregue em "+ Novo lote".</td></tr>'}</tbody></table></div></div>`;
}
function renderLot(box){
  const s=openLot,mine=inLot(s.id),free=leads.filter(l=>!l.shipment_id&&!['Entregue','Cancelado'].includes(l.stage));
  box.innerHTML=`<div class="panel"><div class="panel-head"><h3>${esc(s.name)}</h3><div class="toolbar"><button class="iconbtn" data-lot-back>← Lotes</button><button class="iconbtn" data-lot-edit>Editar lote</button><button class="iconbtn" data-lot-msg${mine.length?'':' disabled'}>Preparar mensagem para estes clientes</button></div></div>
    <div class="stats"><div class="stat"><span>Envio</span><strong class="sm">${esc(s.mode)}</strong></div><div class="stat"><span>Chegada prevista</span><strong class="sm">${fmtD(s.eta)||'—'}</strong></div><div class="stat"><span>Pedidos</span><strong class="sm">${mine.length}</strong></div><div class="stat"><span>Fase</span><strong class="sm">${esc(s.stage)}</strong></div></div>
    <div class="stage-row"><label class="field"><span>Mudar a fase do lote e dos ${mine.length} pedidos</span><select id="lotStage">${STAGES.map(x=>`<option${x===s.stage?' selected':''}>${x}</option>`).join('')}</select></label><button class="btn" data-lot-stage>Aplicar a todos</button></div>
    ${s.notes?`<p class="hint">Notas: ${esc(s.notes)}</p>`:''}
    <div class="table-wrap"><table><thead><tr><th>Cliente</th><th>Produto</th><th>Fase</th><th>Acções</th></tr></thead><tbody>${mine.map(l=>`<tr><td><b>${esc(l.name)}</b><br><span class="stage-txt">${esc(l.track_code||'')}</span></td><td>${esc(l.product)}</td><td>${esc(l.stage)}</td><td><button class="iconbtn" data-lot-rm="${esc(l.id)}">Tirar do lote</button></td></tr>`).join('')||'<tr><td colspan="4" class="empty">Ainda sem pedidos neste lote.</td></tr>'}</tbody></table></div></div>
  <div class="panel"><div class="panel-head"><h3>Juntar pedidos a este lote</h3></div><p class="hint">Ao juntar, o pedido passa para a fase e o tipo de envio do lote.</p>
    ${free.length?`<div class="pick">${free.map(l=>`<label class="check"><input type="checkbox" value="${esc(l.id)}" data-free> ${esc(leadLabel(l))} <span class="stage-txt">(${esc(l.stage)})</span></label>`).join('')}</div><button class="btn" data-lot-add>Juntar seleccionados</button>`:'<p class="hint">Não há pedidos por entregar fora de lotes.</p>'}</div>`;
}
$('tabBatches').addEventListener('click',async e=>{
  const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if('lotNew' in d){lotForm();return}
  if(d.lotOpen){openLot=lots.find(x=>x.id===d.lotOpen)||null;renderLots();return}
  if(d.lotDel){const s=lots.find(x=>x.id===d.lotDel);if(!s||!confirm(`Apagar o lote "${s.name}"? Os ${inLot(s.id).length} pedidos ficam sem lote, mas mantêm a fase actual.`))return;
    const {error}=await db.from('shipments').delete().eq('id',s.id);if(error){toast('Erro ao apagar.');return}lots=lots.filter(x=>x!==s);await loadLeads();renderLots();return}
  if('lotBack' in d){openLot=null;renderLots();return}
  if(!openLot)return;const s=openLot;
  if('lotEdit' in d){lotForm(s);return}
  if('lotStage' in d){
    const st=$('lotStage').value,n=inLot(s.id).length;
    if(!confirm(`Mudar o lote "${s.name}" e os ${n} pedidos para a fase "${st}"? Os clientes vão ver esta fase em "Acompanhar".`))return;
    const r1=await db.from('shipments').update({stage:st}).eq('id',s.id).select().single();if(r1.error){toast('Erro ao mudar a fase.');return}
    const r2=await db.from('leads').update({stage:st}).eq('shipment_id',s.id);if(r2.error){toast('O lote mudou, mas os pedidos não. Tente outra vez.');return}
    openLot=r1.data;lots[lots.findIndex(x=>x.id===s.id)]=r1.data;await loadLeads();renderLots();toast(`Fase "${st}" aplicada a ${n} pedidos.`);return;
  }
  if(d.lotRm){const {error}=await db.from('leads').update({shipment_id:null}).eq('id',d.lotRm);if(error){toast('Erro.');return}await loadLeads();renderLots();return}
  if('lotAdd' in d){
    const ids=[...document.querySelectorAll('[data-free]:checked')].map(i=>i.value);if(!ids.length){toast('Seleccione pelo menos um pedido.');return}
    const {error}=await db.from('leads').update({shipment_id:s.id,stage:s.stage,shipping:s.mode}).in('id',ids);if(error){toast('Erro ao juntar pedidos.');return}
    await loadLeads();renderLots();toast(`${ids.length} pedido${ids.length>1?'s':''} juntado${ids.length>1?'s':''} ao lote.`);return;
  }
  if('lotMsg' in d){
    const ids=inLot(s.id).map(l=>l.id);
    const msg=`Olá {nome}, o seu pedido {codigo} está agora na fase "{fase}"${s.eta?`, com chegada prevista a ${fmtD(s.eta)}`:''}. Pode acompanhar aqui: {link}`;
    if(window.teamNewBroadcast)teamNewBroadcast(`Actualização: ${s.name}`,msg,ids);
  }
});

// ---------------------------------------------------------------- Pagamentos
let pays=[];
async function loadPays(){const {data,error}=await db.from('payments').select('*').order('paid_on',{ascending:false}).limit(5000);if(error){toast('Erro ao carregar pagamentos.');return false}pays=data||[];return true}
const paidOf=id=>pays.filter(p=>p.lead_id===id).reduce((a,p)=>a+Number(p.amount),0);
function payRows(){return leads.filter(l=>l.quote_amount!=null||pays.some(p=>p.lead_id===l.id)).map(l=>{const q=l.quote_amount!=null?Number(l.quote_amount):null,pd=paidOf(l.id);return {l,q,pd,due:q==null?null:Math.max(0,q-pd),last:pays.find(p=>p.lead_id===l.id)}})}
function renderPays(){
  const box=$('tabPayments'),f=box.querySelector('#payFilter')?.value??'due',q=(box.querySelector('#paySearch')?.value||'').toLowerCase();
  const rows=payRows(),sum=a=>a.reduce((x,y)=>x+y,0);
  const list=rows.filter(r=>(f==='all'||(f==='due'?r.due>0:r.due===0))&&[r.l.name,r.l.phone,r.l.product,r.l.track_code].join(' ').toLowerCase().includes(q));
  box.innerHTML=`<div class="stats"><div class="stat"><span>Total cotado</span><strong class="sm">${fmtMT(sum(rows.map(r=>r.q||0)))}</strong></div><div class="stat"><span>Recebido</span><strong class="sm">${fmtMT(sum(pays.map(p=>Number(p.amount))))}</strong></div><div class="stat"><span>Em falta</span><strong class="sm">${fmtMT(sum(rows.map(r=>r.due||0)))}</strong></div><div class="stat"><span>Pedidos com saldo</span><strong class="sm">${rows.filter(r=>r.due>0).length}</strong></div></div>
  <div class="panel"><div class="panel-head"><h3>Pagamentos por pedido</h3><div class="toolbar"><input id="paySearch" placeholder="Pesquisar..." value="${esc(q)}"><select id="payFilter"><option value="due"${f==='due'?' selected':''}>Com saldo em falta</option><option value="paid"${f==='paid'?' selected':''}>Pagos</option><option value="all"${f==='all'?' selected':''}>Todos</option></select></div></div>
  <p class="hint">Aparecem os pedidos com valor cotado (ponha-o em Pedidos → Editar, ou com a Calculadora). Registe cada sinal ou saldo em "+ Pagamento".</p>
  <div class="table-wrap"><table><thead><tr><th>Cliente</th><th>Cotado</th><th>Pago</th><th>Em falta</th><th>Último pagamento</th><th>Acções</th></tr></thead><tbody>${list.map(r=>`<tr><td><b>${esc(r.l.name)}</b><br><span class="stage-txt">${esc(r.l.product)}${r.l.track_code?' · '+esc(r.l.track_code):''}</span></td><td>${r.q==null?'—':fmtMT(r.q)}</td><td>${fmtMT(r.pd)}</td><td>${r.due==null?'—':r.due>0?`<b class="due">${fmtMT(r.due)}</b>`:'<span class="status s-Resolvido">Pago</span>'}</td><td>${r.last?`${fmtD(r.last.paid_on)}<br><span class="stage-txt">${esc(r.last.kind)} · ${esc(r.last.method)}</span>`:'—'}</td><td><div class="row-actions"><button class="iconbtn" data-pay-add="${esc(r.l.id)}">+ Pagamento</button><button class="iconbtn" data-pay-hist="${esc(r.l.id)}">Histórico</button>${r.due>0?`<button class="iconbtn" data-pay-remind="${esc(r.l.id)}">Lembrar</button>`:''}</div></td></tr>`).join('')||`<tr><td colspan="6" class="empty">${rows.length?'Nada com estes critérios.':'Ainda não há pedidos com valor cotado.'}</td></tr>`}</tbody></table></div></div>`;
}
function payForm(l){
  const due=Math.max(0,(l.quote_amount!=null?Number(l.quote_amount):0)-paidOf(l.id)),has=pays.some(p=>p.lead_id===l.id);
  modal('Registar pagamento',`<form class="modal-form" id="payForm"><p class="hint"><b>${esc(l.name)}</b> · ${esc(l.product)}${l.quote_amount!=null?`<br>Cotado ${fmtMT(l.quote_amount)} · em falta ${fmtMT(due)}`:''}</p>
    <div class="two"><div class="field"><label>Tipo</label><select id="pyKind">${['Sinal','Saldo','Outro'].map(k=>`<option${k===(has?'Saldo':'Sinal')?' selected':''}>${k}</option>`).join('')}</select></div><div class="field"><label>Valor (MT) *</label><input id="pyAmt" type="number" min="1" step="1" required value="${due||''}"></div></div>
    <div class="two"><div class="field"><label>Método</label><select id="pyMethod">${['M-Pesa','e-Mola','Transferência','Numerário','Outro'].map(k=>`<option>${k}</option>`).join('')}</select></div><div class="field"><label>Data</label><input id="pyDate" type="date" value="${today()}" required></div></div>
    <div class="field"><label>Nota (ex.: referência da transacção)</label><input id="pyNote" maxlength="500"></div>
    <div class="modal-actions"><button type="button" class="small-btn" onclick="closeModal('teamModal')">Cancelar</button><button class="btn">Registar</button></div></form>`);
  $('payForm').onsubmit=async e=>{
    e.preventDefault();const amount=num($('pyAmt').value);if(!amount||amount<=0){toast('Indique o valor.');return}
    const {data,error}=await db.from('payments').insert({lead_id:l.id,kind:$('pyKind').value,amount,method:$('pyMethod').value,paid_on:$('pyDate').value,note:$('pyNote').value.trim()||null}).select().single();
    if(error){toast('Erro ao registar o pagamento.');return}
    pays.unshift(data);pays.sort((a,b)=>b.paid_on.localeCompare(a.paid_on));closeModal('teamModal');renderPays();toast('Pagamento registado.');
  };
}
function payHist(l){
  const ps=pays.filter(p=>p.lead_id===l.id);
  modal('Pagamentos de '+l.name,`<div class="table-wrap"><table><thead><tr><th>Data</th><th>Tipo</th><th>Valor</th><th>Método</th><th></th></tr></thead><tbody>${ps.map(p=>`<tr><td>${fmtD(p.paid_on)}</td><td>${esc(p.kind)}</td><td>${fmtMT(p.amount)}</td><td>${esc(p.method)}${p.note?`<br><span class="stage-txt">${esc(p.note)}</span>`:''}</td><td><button class="iconbtn" data-pay-del="${esc(p.id)}">Apagar</button></td></tr>`).join('')||'<tr><td colspan="5" class="empty">Sem pagamentos registados.</td></tr>'}</tbody></table></div>`);
  $('teamModalBody').onclick=async e=>{const b=e.target.closest('[data-pay-del]');if(!b||!confirm('Apagar este pagamento?'))return;
    const {error}=await db.from('payments').delete().eq('id',b.dataset.payDel);if(error){toast('Erro ao apagar.');return}
    pays=pays.filter(p=>p.id!==b.dataset.payDel);renderPays();payHist(l)};
}
$('tabPayments').addEventListener('input',e=>{if(e.target.id==='paySearch'){const p=e.target.selectionStart;renderPays();const i=$('paySearch');i.focus();i.setSelectionRange(p,p)}});
$('tabPayments').addEventListener('change',e=>{if(e.target.id==='payFilter')renderPays()});
$('tabPayments').addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;const d=b.dataset,l=leads.find(x=>x.id===(d.payAdd||d.payHist||d.payRemind));if(!l)return;
  if(d.payAdd)payForm(l);else if(d.payHist)payHist(l);
  else if(d.payRemind){
    const due=Math.max(0,Number(l.quote_amount)-paidOf(l.id)),ph=digits(l.phone);if(!ph){toast('Número inválido.');return}
    const msg=`Olá ${l.name.split(' ')[0]}, é a equipa GlosilyService. Do seu pedido ${l.track_code||l.product} falta pagar ${fmtMT(due)}. `;
    window.open(`https://wa.me/${ph}?text=${encodeURIComponent(msg)}`,'_blank','noopener');
  }
});

// ---------------------------------------------------------------- Ligação
const prevTab=window.teamTab,prevEnter=window.teamEnter;
window.teamEnter=async()=>{await Promise.all([prevEnter&&prevEnter(),loadLots()]);window.renderLeads&&renderLeads()};
window.teamTab=async tab=>{
  const box=$('tab'+tab[0].toUpperCase()+tab.slice(1));
  if(tab==='calc'){box.innerHTML='<p class="hint">A carregar...</p>';await loadRates();renderCalc()}
  else if(tab==='batches'){box.innerHTML='<p class="hint">A carregar...</p>';await loadLots();if(openLot)openLot=lots.find(x=>x.id===openLot.id)||null;renderLots()}
  else if(tab==='payments'){box.innerHTML='<p class="hint">A carregar...</p>';if(await loadPays())renderPays()}
  else if(prevTab)return prevTab(tab);
};
})();
