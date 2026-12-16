const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// ---------------------------------------------------------------------------
// Supabase
// ---------------------------------------------------------------------------
const CFG=window.GLOSILY_CONFIG||{};
const configured=!!(CFG.SUPABASE_URL&&CFG.SUPABASE_ANON_KEY&&window.supabase);
const db=configured?window.supabase.createClient(CFG.SUPABASE_URL,CFG.SUPABASE_ANON_KEY,{auth:{persistSession:true,autoRefreshToken:true}}):null;
const fmtMT=n=>String(Math.round(Number(n))).replace(/\B(?=(\d{3})+(?!\d))/g,' ')+' MT';
const T=s=>(window.glosilyT?window.glosilyT(s):s);
window.glosilyDB=db;
function track(name,data){try{if(!db||navigator.doNotTrack==='1')return;db.from('events').insert({name,data:data||null}).then(()=>{},()=>{})}catch(e){}}
try{if(!sessionStorage.getItem('pv')){sessionStorage.setItem('pv','1');track('pageview')}}catch(e){}

let leads=[];
let settings={whatsapp:'',email:''};

$('year').textContent=new Date().getFullYear();

function toast(msg){
  $('toast').textContent=msg;
  $('toast').style.display='block';
  clearTimeout(toast.t);
  toast.t=setTimeout(()=>$('toast').style.display='none',3200);
}
function showError(el,msg){el.textContent=msg;el.style.display=msg?'block':'none'}
function notConfigured(){return !db&&(toast('Serviço indisponível: base de dados não configurada.'),true)}

// ---------------------------------------------------------------------------
// Site público
// ---------------------------------------------------------------------------
function selectProduct(p){
  $('product').value=p;
  $('contacto').scrollIntoView({behavior:'smooth'});
}

async function loadPublicSettings(){
  let data=null;
  if(db){try{({data}=await db.from('settings').select('whatsapp,email').eq('id',true).maybeSingle())}catch(e){}}
  const B=(window.GLOSILY_CONTENT||{}).business||{};
  settings={whatsapp:(data&&data.whatsapp)||B.whatsapp||'',email:(data&&data.email)||B.email||''};
  if(!settings.whatsapp&&!settings.email)return;
  window.GLOSILY_SETTINGS=settings;
  document.dispatchEvent(new Event('glosily:settings'));
  if(settings.whatsapp){
    const a=$('waFloat');
    a.href=`https://wa.me/${settings.whatsapp}?text=${encodeURIComponent('Olá! Gostaria de pedir uma cotação.')}`;
    a.hidden=false;
    a.addEventListener('click',()=>{const p=$('product').value;a.href=`https://wa.me/${settings.whatsapp}?text=${encodeURIComponent(p?`Olá! Gostaria de uma cotação: ${p}.`:'Olá! Gostaria de pedir uma cotação.')}`;track('wa_click')});
  }
}

const CODE_ALPHA='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function newCode(){const a=new Uint8Array(6);crypto.getRandomValues(a);return 'GLS-'+[...a].map(n=>CODE_ALPHA[n%32]).join('')}
let lastSubmit=0;
// Telefone: aceita números de Moçambique (84 123 4567, +258 84 123 4567, 21 123 456) ou internacionais começados por +.
function normPhone(v){
  const d=String(v||'').replace(/\D/g,'');
  if(/^8[2-7]\d{7}$/.test(d)||/^2[1-9]\d{6}$/.test(d))return '+258'+d;
  if(/^258(8[2-7]\d{7}|2[1-9]\d{6})$/.test(d))return '+'+d;
  if(/^\s*(\+|00)/.test(v)&&d.length>=8&&d.length<=15)return '+'+d.replace(/^00/,'');
  return null;
}
const siteUrl=()=>location.origin+location.pathname;
function showConfirm(code){
  const f=$('leadForm'),box=$('confirmBox');
  $('confirmCode').textContent=code;
  const link=`${siteUrl()}?pedido=${encodeURIComponent(code)}#acompanhar`;
  $('waSelf').href=`https://wa.me/?text=${encodeURIComponent(T('O meu pedido GlosilyService: ')+code+T('. Para acompanhar: ')+link)}`;
  $('trackLink').href=`?pedido=${encodeURIComponent(code)}#acompanhar`;
  const rt=(window.GLOSILY_CONTENT||{}).business||{},en=document.documentElement.lang==='en';
  const resp=(en&&rt.en&&rt.en.responseTime)||rt.responseTime;
  $('responseNote').hidden=!resp;if(resp)$('responseNote').textContent=(en?'We usually reply within ':'Respondemos normalmente em ')+resp+'.';
  box.hidden=false;f.classList.add('done');
  f.scrollIntoView({behavior:'smooth',block:'start'});
  setTimeout(()=>box.focus({preventScroll:true}),400);
}
$('copyCode').addEventListener('click',async()=>{
  const c=$('confirmCode').textContent,b=$('copyCode');
  try{await navigator.clipboard.writeText(c)}catch(e){const r=document.createRange();r.selectNodeContents($('confirmCode'));const s=getSelection();s.removeAllRanges();s.addRange(r);try{document.execCommand('copy')}catch(_){}}
  b.textContent=T('Copiado ✓');track('copy_code');setTimeout(()=>b.textContent=T('Copiar'),2500);
});
$('trackLink').addEventListener('click',e=>{
  e.preventDefault();$('trackCode').value=$('confirmCode').textContent;
  $('acompanhar').scrollIntoView({behavior:'smooth'});setTimeout(()=>$('trackPhone').focus({preventScroll:true}),500);
});
$('newRequest').addEventListener('click',()=>{
  $('leadForm').classList.remove('done');$('confirmBox').hidden=true;$('name').focus();
});
// Link directo de acompanhamento: ?pedido=GLS-XXXXXX
try{const q=new URLSearchParams(location.search).get('pedido');if(q&&/^GLS-[A-Z0-9]{6}$/i.test(q)){$('trackCode').value=q.toUpperCase();addEventListener('load',()=>{$('acompanhar').scrollIntoView();$('trackPhone').focus({preventScroll:true})})}}catch(e){}
// Acompanhamento de pedido (código + 4 últimos dígitos do telefone)
const STAGES=['Pedido recebido','Cotação enviada','Confirmado','Em trânsito','Desalfandegamento','Pronto para levantar','Entregue'];
let lastTrack=0;
$('trackForm').addEventListener('submit',async e=>{
  e.preventDefault();
  showError($('trackError'),'');$('trackResult').hidden=true;
  if(notConfigured())return;
  if(Date.now()-lastTrack<3000)return;
  lastTrack=Date.now();
  const {data,error}=await db.rpc('track_order',{p_code:$('trackCode').value.trim(),p_phone4:$('trackPhone').value.trim()});
  if(error){showError($('trackError'),T('Não foi possível consultar agora. Tente novamente em instantes.'));return}
  const d=Array.isArray(data)?data[0]:data;
  if(!d){showError($('trackError'),T('Não encontrámos nenhum pedido com esses dados. Confirme o código e os 4 últimos dígitos do telefone.'));return}
  const i=STAGES.indexOf(d.stage),fmt=t=>new Date(t).toLocaleDateString('pt-PT');
  $('trackResult').innerHTML=`<div class="tr-head"><b>${esc(d.product)}</b><span>${T('Pedido de ')}${fmt(d.created_at)}${T(' · actualizado a ')}${fmt(d.updated_at)}</span></div>`
    +(d.stage==='Cancelado'?`<p class="tr-note">${T('Este pedido foi cancelado. Contacte-nos para mais informação.')}</p>`
      :`<ol class="tl">${STAGES.map((s,k)=>`<li class="${k<i?'done':k===i?'now':''}"><i></i><span>${T(s)}</span></li>`).join('')}</ol>`)
    +(d.eta?`<p class="tr-note">${T('Chegada prevista: ')}${new Date(d.eta+'T12:00').toLocaleDateString(document.documentElement.lang==='en'?'en-GB':'pt-PT',{day:'numeric',month:'long',year:'numeric'})}</p>`:'')
    +(d.public_note?`<p class="tr-note">${esc(d.public_note)}</p>`:'');
  $('trackResult').hidden=false;
  track('track_used');
});
$('leadForm').addEventListener('submit',async e=>{
  e.preventDefault();
  showError($('errorMsg'),'');
  if($('website').value)return;                       // honeypot: bots preenchem este campo
  if(notConfigured())return;
  if(Date.now()-lastSubmit<15000){showError($('errorMsg'),T('Aguarde alguns segundos antes de enviar novamente.'));return}
  const phone=normPhone($('phone').value);
  if(!phone){showError($('errorMsg'),T('Confirme o número de telefone. Exemplo: 84 123 4567 ou +258 84 123 4567.'));$('phone').focus();return}
  const btn=$('submitBtn');
  btn.disabled=true;
  const row={
    name:$('name').value.trim(),
    phone,
    email:$('email').value.trim()||null,
    product:$('product').value,
    quantity:$('quantity').value,
    message:$('message').value.trim()||null,
    channel:$('channel').value
  };
  let code=newCode();
  let {error}=await db.from('leads').insert({...row,track_code:code});
  if(error&&error.code==='23505'){code=newCode();({error}=await db.from('leads').insert({...row,track_code:code}))}
  if(error&&/track_code|column/i.test(error.message||'')){code=null;({error}=await db.from('leads').insert(row))}   // base ainda sem a migração de acompanhamento
  btn.disabled=false;
  if(error){showError($('errorMsg'),error.code==='P0001'?T('Já recebemos vários pedidos deste número na última hora. Tente mais tarde ou fale connosco pelo WhatsApp.'):T('Não foi possível enviar o pedido. Tente novamente ou contacte-nos por WhatsApp.'));return}
  lastSubmit=Date.now();
  $('leadForm').reset();
  track('quote_submitted');
  if(code){$('trackCode').value=code;showConfirm(code);return}
  const ok=$('successMsg');
  ok.textContent=T('Pedido registado. A nossa equipa poderá dar seguimento pelo canal escolhido.');
  ok.style.display='block';
  setTimeout(()=>ok.style.display='none',8000);
});

// ---------------------------------------------------------------------------
// Autenticação da equipa
// ---------------------------------------------------------------------------
async function isStaff(){
  const {data:{user}}=await db.auth.getUser();
  if(!user)return false;
  const {data}=await db.from('staff').select('user_id').eq('user_id',user.id).maybeSingle();
  return !!data;
}

let lastFocus=null;
function openModal(id){lastFocus=document.activeElement;$(id).classList.add('show');const f=$(id).querySelector('input:not([type=hidden]),select,textarea');if(f)setTimeout(()=>f.focus(),30)}
function closeModal(id){$(id).classList.remove('show');if(lastFocus&&lastFocus.focus)lastFocus.focus();lastFocus=null}
document.addEventListener('keydown',e=>{
  const m=document.querySelector('.modal.show');if(!m)return;
  if(e.key==='Escape'){e.preventDefault();m.id==='loginModal'?closeLogin():m.id==='leadModal'?closeLeadModal():closeModal(m.id);return}
  if(e.key!=='Tab')return;
  const f=[...m.querySelectorAll('button,input,select,textarea,a[href]')].filter(x=>!x.disabled&&x.type!=='hidden'&&x.offsetParent);
  if(!f.length)return;const a=f[0],z=f[f.length-1];
  if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus()}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus()}
});

async function openAdmin(){
  if(notConfigured())return;
  const {data:{session}}=await db.auth.getSession();
  if(session&&await isStaff()){enterAdmin();return}
  if(session)await db.auth.signOut();
  showError($('loginError'),'');
  openModal('loginModal');
}
function closeLogin(){closeModal('loginModal')}

$('loginForm').addEventListener('submit',async e=>{
  e.preventDefault();
  showError($('loginError'),'');
  $('loginBtn').disabled=true;
  const {error}=await db.auth.signInWithPassword({email:$('loginEmail').value.trim(),password:$('loginPass').value});
  $('loginBtn').disabled=false;
  if(error){showError($('loginError'),'E-mail ou palavra-passe incorrectos.');return}
  if(!await isStaff()){
    await db.auth.signOut();
    showError($('loginError'),'Esta conta não tem acesso à gestão.');
    return;
  }
  $('loginForm').reset();
  closeLogin();
  enterAdmin();
});

async function enterAdmin(){
  $('admin').classList.add('show');
  await Promise.all([loadLeads(),loadAdminSettings(),window.teamEnter?teamEnter():null]);
}
function closeAdmin(){$('admin').classList.remove('show')}
async function logout(){
  await db.auth.signOut();
  leads=[];
  closeAdmin();
  toast('Sessão terminada.');
}
if(db)db.auth.onAuthStateChange(ev=>{if(ev==='SIGNED_OUT')closeAdmin()});

// ---------------------------------------------------------------------------
// Área de gestão
// ---------------------------------------------------------------------------
const TABS={leads:['Clientes e pedidos','Pedidos de orçamento, fase de cada encomenda e contacto com o cliente.'],
  support:['Assistência','Pedidos de ajuda enviados pelos clientes no site.'],
  broadcast:['Broadcast','Mensagens preparadas para vários clientes de uma vez, enviadas por si no WhatsApp.'],
  calc:['Calculadora de cotação','Preço final com frete, alfândega e margem, guardado no pedido.'],
  batches:['Lotes de envio','Vários pedidos no mesmo envio aéreo ou contentor, com a mesma fase e data prevista.'],
  payments:['Pagamentos','Sinais e saldos de cada pedido, e quem ainda deve.'],
  products:['Produtos e preços','O que aparece no catálogo do site: fotos, descrições, preços e disponibilidade.'],
  content:['Conteúdos do site','Textos, aviso, dados do negócio, perguntas frequentes, opiniões e categorias.'],
  overview:['Visão geral','Resumo dos pedidos e das visitas.'],
  settings:['Configurações','Contactos da empresa usados no site.']};
function showTab(tab,btn){
  Object.keys(TABS).forEach(k=>{const el=$('tab'+k[0].toUpperCase()+k.slice(1));if(el)el.style.display=k===tab?'block':'none'});
  document.querySelectorAll('.sidebtn[data-tab]').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));
  const ab=document.querySelector(`.sidebtn[data-tab="${tab}"]`);if(ab&&ab.scrollIntoView&&innerWidth<=800)ab.scrollIntoView({inline:'nearest',block:'nearest'});
  $('adminTitle').textContent=TABS[tab][0];$('adminSub').textContent=TABS[tab][1];
  $('leadStats').style.display=tab==='leads'?'':'none';$('adminAction').style.display=tab==='leads'?'':'none';
  if(tab==='overview')renderOverview();
  if(window.teamTab)teamTab(tab);
  $('admin').querySelector('.admin-main').scrollTop=0;
}

async function loadLeads(){
  const {data,error}=await db.from('leads').select('*').order('created_at',{ascending:false}).limit(1000);
  if(error){toast('Erro ao carregar clientes.');return}
  leads=data;
  renderLeads();
}

function updateStats(){
  $('statTotal').textContent=leads.length;
  $('statNew').textContent=leads.filter(x=>x.status==='Novo').length;
  $('statActive').textContent=leads.filter(x=>['Contactado','Qualificado'].includes(x.status)).length;
  $('statWon').textContent=leads.filter(x=>x.status==='Fechado').length;
}

function renderLeads(){
  const q=($('search')?.value||'').toLowerCase(),st=$('filterStatus')?.value||'',sg=$('filterStage')?.value||'';
  const data=leads.filter(x=>(!st||x.status===st)&&(!sg||x.stage===sg)&&[x.name,x.phone,x.email,x.product,x.track_code].join(' ').toLowerCase().includes(q));
  $('leadRows').innerHTML=data.length?data.map(x=>`<tr><td><b>${esc(x.name)}</b><br><span style="color:#8c8c8c">${esc(x.email||'Sem e-mail')}</span><br><span style=\"color:#8c8c8c;font-size:11px\">${esc(x.track_code||'')}</span></td><td>${esc(x.product)}${x.quantity?`<br><span style="color:#8c8c8c">${esc(x.quantity)}</span>`:''}</td><td>${esc(x.phone)}</td><td><span class="status ${esc(x.status)}">${esc(x.status)}</span><br><span class="stage-txt">${esc(x.stage||'')}${x.shipment_id&&window.lotName&&lotName(x.shipment_id)?' · lote '+esc(lotName(x.shipment_id)):''}</span>${x.quote_amount!=null?`<br><span class="stage-txt">${fmtMT(x.quote_amount)}${x.shipping?' · '+esc(x.shipping):''}</span>`:''}</td><td>${new Date(x.created_at).toLocaleDateString('pt-PT')}</td><td><div class="row-actions"><button class="iconbtn" onclick="editLead('${esc(x.id)}')">Editar</button><button class="iconbtn" onclick="routeLead('${esc(x.id)}')">Contactar</button><button class="iconbtn" onclick="calcFor('${esc(x.id)}')">Calcular</button><button class="iconbtn" onclick="deleteLead('${esc(x.id)}')">Apagar</button></div></td></tr>`).join(''):'<tr><td colspan="6" class="empty">Ainda não existem clientes com estes critérios.</td></tr>';
  updateStats();
}

function openLeadModal(){
  $('crmForm').reset();
  $('editId').value='';
  $('modalTitle').textContent='Novo cliente';
  openModal('leadModal');
}
function closeLeadModal(){closeModal('leadModal')}

function editLead(id){
  const x=leads.find(l=>l.id===id);
  if(!x)return;
  $('editId').value=x.id;
  $('crmName').value=x.name;
  $('crmPhone').value=x.phone;
  $('crmEmail').value=x.email||'';
  $('crmProduct').value=x.product;
  $('crmQty').value=x.quantity||'';
  $('crmStatus').value=x.status;
  $('crmNotes').value=x.notes||'';
  $('crmStage').value=x.stage||'Pedido recebido';
  $('crmPublic').value=x.public_note||'';
  $('crmQuote').value=x.quote_amount??'';$('crmShip').value=x.shipping||'';$('crmNoBc').checked=!!x.no_broadcast;
  $('modalTitle').textContent='Editar cliente';
  openModal('leadModal');
}

$('crmForm').addEventListener('submit',async e=>{
  e.preventDefault();
  const id=$('editId').value;
  const row={
    name:$('crmName').value.trim(),
    phone:$('crmPhone').value.trim(),
    email:$('crmEmail').value.trim()||null,
    product:$('crmProduct').value.trim(),
    quantity:$('crmQty').value.trim()||null,
    status:$('crmStatus').value,
    notes:$('crmNotes').value.trim()||null,
    stage:$('crmStage').value,
    public_note:$('crmPublic').value.trim()||null,
    quote_amount:$('crmQuote').value===''?null:Number($('crmQuote').value),
    shipping:$('crmShip').value||null,
    no_broadcast:$('crmNoBc').checked
  };
  const {error}=id?await db.from('leads').update(row).eq('id',id):await db.from('leads').insert({...row,source:'manual'});
  if(error){toast('Erro ao guardar o cliente.');return}
  closeLeadModal();
  await loadLeads();
  toast('Cliente guardado com sucesso.');
});

async function deleteLead(id){
  const x=leads.find(l=>l.id===id);
  if(!x||!confirm(`Apagar o cliente "${x.name}"? Os pagamentos registados deste pedido também são apagados. Esta acção não pode ser desfeita.`))return;
  const {error}=await db.from('leads').delete().eq('id',id);
  if(error){toast('Erro ao apagar o cliente.');return}
  await loadLeads();
  toast('Cliente apagado.');
}

// Encaminhamento por WhatsApp ou e-mail (para o cliente)
async function routeLead(id){
  const x=leads.find(l=>l.id===id);
  if(!x)return;
  const link=x.track_code?`${siteUrl()}?pedido=${x.track_code}#acompanhar`:'';
  const stage=x.stage&&x.stage!=='Pedido recebido'?` O seu pedido está na fase "${x.stage}".`:'';
  const note=x.public_note?` ${x.public_note}`:'';
  const quote=x.quote_amount!=null?` Valor da cotação: ${fmtMT(x.quote_amount)}${x.shipping?' (envio '+x.shipping.toLowerCase()+')':''}.`:'';
  const msg=`Olá ${x.name}, recebemos o seu pedido de ${x.product}${x.quantity?' ('+x.quantity+')':''}.${stage}${quote}${note}`+(x.track_code?` Pode acompanhá-lo com o código ${x.track_code} e os 4 últimos dígitos do seu telefone: ${link}`:' Gostaríamos de dar seguimento ao seu atendimento.');
  const prefersEmail=x.channel==='E-mail'&&x.email;
  const digits=x.phone.replace(/\D/g,'');
  if(prefersEmail){
    window.location.href=`mailto:${x.email}?subject=${encodeURIComponent('Seguimento do seu pedido — GlosilyService')}&body=${encodeURIComponent(msg)}`;
  }else if(digits){
    window.open(`https://wa.me/${digits}?text=${encodeURIComponent(msg)}`,'_blank','noopener');
  }else{toast('Este cliente não tem contacto válido.');return}
  if(x.status==='Novo'){
    const {error}=await db.from('leads').update({status:'Contactado'}).eq('id',id);
    if(!error)await loadLeads();
  }
}

// Configurações da empresa
async function loadAdminSettings(){
  await loadPublicSettings();
  $('settingWa').value=settings.whatsapp;
  $('settingEmail').value=settings.email;
}
async function saveSettings(){
  const whatsapp=$('settingWa').value.replace(/\D/g,'');
  const email=$('settingEmail').value.trim();
  const {error}=await db.from('settings').update({whatsapp,email}).eq('id',true);
  if(error){toast('Erro ao guardar as configurações.');return}
  settings={whatsapp,email};
  await loadPublicSettings();
  toast('Configurações guardadas.');
}

function renderOverview(){
  const count=s=>leads.filter(x=>x.status===s).length;
  $('overviewText').innerHTML=`<div class="stats" style="margin-top:20px"><div class="stat"><span>Contactados</span><strong>${count('Contactado')}</strong></div><div class="stat"><span>Qualificados</span><strong>${count('Qualificado')}</strong></div><div class="stat"><span>Fechados</span><strong>${count('Fechado')}</strong></div><div class="stat"><span>Perdidos</span><strong>${count('Perdido')}</strong></div></div><p style="font-size:12px;color:#717171">Dica operacional: registe sempre o resultado do contacto nas notas e actualize o estado para manter o pipeline fiável.</p>`;
  loadEventStats();
}
async function loadEventStats(){
  const el=$('overviewText');if(!db)return;
  const {data,error}=await db.from('events').select('name').gte('created_at',new Date(Date.now()-30*864e5).toISOString()).limit(20000);
  if(error||!data)return;
  const c=n=>data.filter(e=>e.name===n).length,v=c('pageview'),q=c('quote_submitted'),fs=c('form_start');
  el.insertAdjacentHTML('beforeend',`<h3 style="margin:24px 0 0">Visitas e acções (últimos 30 dias)</h3><div class="stats" style="margin-top:12px"><div class="stat"><span>Visitas</span><strong>${v}</strong></div><div class="stat"><span>Pedidos enviados</span><strong>${q}</strong></div><div class="stat"><span>Conversão</span><strong>${v?(q/v*100).toFixed(1):0}%</strong></div><div class="stat"><span>Cliques WhatsApp</span><strong>${c('wa_click')}</strong></div></div><div class="stats" style="margin-top:12px"><div class="stat"><span>Começaram o formulário</span><strong>${fs}</strong></div><div class="stat"><span>Desistiram a meio</span><strong>${fs?Math.max(0,Math.round((1-q/fs)*100)):0}%</strong></div><div class="stat"><span>Usaram "Ajude-me a escolher"</span><strong>${c('help_used')}</strong></div><div class="stat"><span>Cliques em categorias</span><strong>${c('category_click')}</strong></div></div><p style="font-size:12px;color:#717171">Consultas de pedido: ${c('track_used')} · Detalhes de produto: ${c('product_view')} · Códigos copiados: ${c('copy_code')}. Sem cookies nem dados pessoais; respeita Do Not Track.</p>`);
}

loadPublicSettings();

document.addEventListener('focusin',e=>{if(e.target.matches('input,select,textarea'))document.body.classList.add('typing')});
document.addEventListener('focusout',()=>setTimeout(()=>{if(!document.activeElement||!document.activeElement.matches('input,select,textarea'))document.body.classList.remove('typing')},50));

// Medição de desistências: marca quem começa a preencher o formulário (uma vez por visita)
$('leadForm').addEventListener('focusin',()=>{try{if(sessionStorage.getItem('fs'))return;sessionStorage.setItem('fs','1')}catch(e){}track('form_start')});
