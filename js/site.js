// Conteúdos editáveis pela Área da equipa (Supabase): textos, aviso, produtos, categorias, FAQ, opiniões
// e dados do negócio. Se a base de dados não responder, o site usa o que está em js/content.js.
// Também: janela pública "Pedir assistência".
(()=>{
const db=window.glosilyDB,$=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const en=()=>document.documentElement.lang==='en';
const D=window.glosilyDict||{};
let texts={},notice=null;

// Textos marcados com data-ct no HTML: valor por defeito = o que está no HTML (e a tradução do dicionário).
const defs={};
document.querySelectorAll('[data-ct]').forEach(el=>{const k=el.dataset.ct,pt=el.textContent.trim();defs[k]={pt,en:D[pt]||pt}});
window.GLOSILY_TEXT_DEFAULTS=defs;
function applyTexts(){
  document.querySelectorAll('[data-ct]').forEach(el=>{
    const k=el.dataset.ct,t=texts[k]||{},d=defs[k]||{};
    el.textContent=en()?(t.en||(t.pt&&t.pt!==d.pt?t.pt:d.en)):(t.pt||d.pt);
  });
  const n=$('notice');if(!n)return;
  let closed='';try{closed=sessionStorage.getItem('noticeX')||''}catch(e){}
  const txt=notice&&notice.on?(en()&&notice.en)||notice.pt:'';
  n.hidden=!txt||closed===txt;if(txt)$('noticeText').textContent=txt;
}
$('noticeX')&&$('noticeX').addEventListener('click',()=>{$('notice').hidden=true;try{sessionStorage.setItem('noticeX',$('noticeText').textContent)}catch(e){}});
document.addEventListener('glosily:lang',applyTexts);
applyTexts();

const mapProduct=r=>({id:r.id,name:r.name,cat:r.cat,desc:r.description,features:r.features||[],colors:r.colors||[],occasions:r.occasions||[],
  img:r.img||'',imgs:r.imgs||[],stock:!!r.stock,from:r.price_from!=null?Number(r.price_from):null,to:r.price_to!=null?Number(r.price_to):null,min:!!r.price_is_min,en:r.en||{}});
const mapCat=r=>({name:r.name,img:r.img,credit:r.credit_user?[r.credit_name||r.credit_user,r.credit_user]:null,en:{name:r.name_en||''}});
async function load(){
  if(!db)return;
  try{
    const [sc,pr,ca]=await Promise.all([
      db.from('site_content').select('key,data'),
      db.from('products').select('*').eq('visible',true).order('sort').order('name'),
      db.from('categories').select('*').eq('visible',true).order('sort').order('name')]);
    const C=window.GLOSILY_CONTENT=window.GLOSILY_CONTENT||{};
    if(!sc.error){
      const m={};(sc.data||[]).forEach(r=>m[r.key]=r.data||{});
      if(m.business)C.business={...m.business,whatsapp:(C.business||{}).whatsapp||''};
      if(m.faq)C.faq=m.faq.items||[];
      if(m.testimonials)C.testimonials=m.testimonials.items||[];
      texts=(m.texts&&m.texts.items)||{};notice=m.notice||null;
      applyTexts();
    }
    if(!pr.error)C.products=(pr.data||[]).map(mapProduct);
    if(!ca.error)C.categories=(ca.data||[]).map(mapCat);
    document.dispatchEvent(new Event('glosily:content'));
    document.dispatchEvent(new Event('glosily:settings'));
  }catch(e){}
}
load();

// ---- Pedir assistência (público) ----
const TOPICS=[['Estado do pedido','Order status'],['Pagamento','Payment'],['Entrega','Delivery'],['Produto com problema','Problem with a product'],['Outro','Other']];
const dlg=$('supDlg'),body=$('supBody');
function form(){
  const code=($('trackCode')&&$('trackCode').value.trim())||'';
  body.innerHTML=`<h3 id="supTitle">${en()?'Get help':'Pedir assistência'}</h3><p class="form-note">${en()?'Tell us what you need. We reply on WhatsApp.':'Diga-nos o que precisa. Respondemos pelo WhatsApp.'}</p>
  <form id="supForm" class="sup-form">
    <div class="field hp" aria-hidden="true"><label for="supWeb">Não preencher</label><input id="supWeb" tabindex="-1" autocomplete="off"></div>
    <div class="field"><label for="supName">${en()?'Name *':'Nome *'}</label><input id="supName" required minlength="2" maxlength="120" autocomplete="name"></div>
    <div class="field"><label for="supPhone">${en()?'WhatsApp / phone *':'WhatsApp / telefone *'}</label><input id="supPhone" type="tel" required maxlength="30" autocomplete="tel" placeholder="+258 84 123 4567"></div>
    <div class="field"><label for="supCode">${en()?'Order code (if you have one)':'Código do pedido (se tiver)'}</label><input id="supCode" maxlength="10" placeholder="GLS-XXXXXX" value="${esc(code)}" autocomplete="off"></div>
    <div class="field"><label for="supTopic">${en()?'Subject':'Assunto'}</label><select id="supTopic">${TOPICS.map(t=>`<option value="${t[0]}">${en()?t[1]:t[0]}</option>`).join('')}</select></div>
    <div class="field"><label for="supMsg">${en()?'Message *':'Mensagem *'}</label><textarea id="supMsg" required minlength="3" maxlength="2000"></textarea></div>
    <div class="error" id="supErr" role="alert"></div>
    <button class="btn" type="submit" id="supBtn">${en()?'Send':'Enviar'}</button></form>`;
}
let last=0;
function normPhone(v){
  const d=String(v||'').replace(/\D/g,'');
  if(/^8[2-7]\d{7}$/.test(d)||/^2[1-9]\d{6}$/.test(d))return '+258'+d;
  if(/^258(8[2-7]\d{7}|2[1-9]\d{6})$/.test(d))return '+'+d;
  if(/^\s*(\+|00)/.test(v)&&d.length>=8&&d.length<=15)return '+'+d.replace(/^00/,'');
  return null;
}
body&&body.addEventListener('submit',async e=>{
  e.preventDefault();
  const err=$('supErr'),show=m=>{err.textContent=m;err.style.display=m?'block':'none'};show('');
  if($('supWeb').value)return;
  if(!db){show(en()?'Service unavailable right now.':'Serviço indisponível de momento.');return}
  if(Date.now()-last<15000){show(en()?'Please wait a few seconds.':'Aguarde alguns segundos.');return}
  const phone=normPhone($('supPhone').value);
  if(!phone){show(en()?'Please check the phone number.':'Confirme o número de telefone. Exemplo: 84 123 4567.');return}
  let code=$('supCode').value.trim().toUpperCase();if(code&&!/^GLS-[A-Z0-9]{6}$/.test(code))code='';
  $('supBtn').disabled=true;
  const {error}=await db.from('support_requests').insert({name:$('supName').value.trim(),phone,track_code:code||null,topic:$('supTopic').value,message:$('supMsg').value.trim()});
  $('supBtn').disabled=false;
  if(error){show(error.code==='P0001'?(en()?'We already received several messages from this number. Please try later or talk to us on WhatsApp.':'Já recebemos várias mensagens deste número. Tente mais tarde ou fale connosco pelo WhatsApp.'):(en()?'We could not send it. Please try again.':'Não foi possível enviar. Tente novamente.'));return}
  last=Date.now();
  const wa=(window.GLOSILY_SETTINGS||{}).whatsapp;
  body.innerHTML=`<h3 id="supTitle">${en()?'Message received':'Mensagem recebida'}</h3><p>${en()?'Thank you. Our team will reply on WhatsApp as soon as possible.':'Obrigado. A nossa equipa vai responder pelo WhatsApp assim que possível.'}</p>`
    +(wa?`<a class="btn outline" href="https://wa.me/${esc(wa)}" target="_blank" rel="noopener">${en()?'Talk to us on WhatsApp now':'Falar já pelo WhatsApp'}</a>`:'');
});
document.addEventListener('click',e=>{
  if(e.target.closest('[data-support]')){e.preventDefault();if(!dlg||!dlg.showModal)return;form();dlg.showModal();setTimeout(()=>$('supName')&&$('supName').focus(),30);return}
  if(dlg&&(e.target===dlg||(e.target.closest('.x')&&e.target.closest('#supDlg'))))dlg.close();
});
})();
