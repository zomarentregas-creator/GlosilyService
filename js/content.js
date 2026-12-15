// EDITE AQUI o conteúdo do site. Tudo o que ficar vazio simplesmente não aparece.
// - products: catálogo. "img" = foto principal; "imgs" = mais fotos na janela de detalhes; "stock:true" = Entrega imediata;
//   "from"/"to" = preço unitário em MT (activa a estimativa no formulário); "occasions" = colecções por ocasião.
// - categories: o que importamos por encomenda. Fotos do Unsplash (crédito obrigatório em "credit").
// - testimonials: só use opiniões reais, com autorização do cliente. Formato: {name:"Nome", role:"Cidade/Empresa", text:"..."}
// - business: dados do negócio. Aparecem no bloco "Como funciona e quanto custa", junto ao formulário,
//   no rodapé e no ecrã de confirmação. O WhatsApp e o e-mail vêm das Configurações da área da equipa
//   (o "whatsapp" daqui só é usado se as Configurações estiverem vazias).
// - faq: uma pergunta com resposta vazia (a:'') não aparece. Preencha a resposta para a mostrar.
// - "en" = tradução para inglês (opcional).
const U=(id,w)=>`https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w||640}&h=${Math.round((w||640)*.7)}&q=70`;
window.GLOSILY_CONTENT={
  currency:'MT',
  business:{
    whatsapp:'258875366060',
    phone:'',          // telefone alternativo, se for diferente do WhatsApp
    city:'',           // ex.: 'Maputo'
    area:'',           // zona de entrega, ex.: 'Maputo e Matola; resto do país por transportadora'
    hours:'',          // ex.: 'Segunda a sexta, 8h às 17h'
    responseTime:'',   // ex.: '24 horas' (aparece no ecrã depois de enviar o pedido)
    leadTime:'',       // prazo típico, ex.: 'Via aérea: 2 a 3 semanas. Via marítima: 6 a 8 semanas.'
    transit:{air:null,sea:null}, // dias de viagem [mín, máx], ex.: air:[14,21], sea:[45,60] -> mostra "se pedir hoje, chega por volta de..."
    payment:'',        // ex.: 'Sinal de 50% por M-Pesa ou transferência; o resto na entrega'
    delivery:'',       // ex.: 'Levantamento em ... ou entrega ao domicílio com custo'
    customs:'',        // ex.: 'O orçamento já inclui alfândega e transporte'
    returns:'',        // ex.: 'Se chegar com defeito, trocamos ou devolvemos o valor'
    en:{area:'',hours:'',responseTime:'',leadTime:'',payment:'',delivery:'',customs:'',returns:''}
  },
  products:[
    {id:'ring-light-21',name:'Ring light 21" com tripé',cat:'Fotografia e vídeo',stock:true,occasions:['Criadores de conteúdo'],
      img:'img/ring-light-21-kit.jpg',imgs:['img/ring-light-21-kit.jpg','img/ring-light-21-caixa.jpg'],
      desc:'Anel de luz de 21 polegadas para fotos, vídeos e directos, com suporte para 3 telemóveis.',
      features:['3 tons de luz: branca, neutra e quente','Suporte para 3 telemóveis','Comando à distância','Tripé e bolsa de transporte','Modelo FT-54, 60 W, 54 cm'],colors:[],from:null,to:null,
      en:{name:'21" ring light with tripod',cat:'Photo and video',desc:'21-inch ring light for photos, videos and live streams, with a holder for 3 phones.'}},
    {id:'mochila-we-power',name:'Mochila executiva We Power',cat:'Mochilas',stock:true,occasions:['Escritório','Regresso às aulas'],
      img:'img/mochila-we-power.jpg',imgs:['img/mochila-we-power.jpg','img/mochila-we-power-aberta.jpg'],
      desc:'Mochila para portátil, com compartimento principal amplo e bolsos laterais.',
      features:['Compartimento principal amplo','Bolsos laterais','Pega superior e alças almofadadas'],colors:['Preto','Azul'],from:null,to:null,
      en:{name:'We Power executive backpack',cat:'Backpacks',desc:'Laptop backpack with a roomy main compartment and side pockets.'}},
    {id:'coluna-hopestar-a80',name:'Coluna Bluetooth Hopestar A80',cat:'Electrónicos',stock:false,occasions:['Lazer'],
      img:'img/coluna-hopestar-a80.jpg',imgs:[],
      desc:'Coluna portátil com alça de mão e de ombro, para levar a música para onde for.',
      features:['Alça de mão e de ombro','Luzes LED no topo'],colors:[],from:null,to:null,
      en:{name:'Hopestar A80 Bluetooth speaker',cat:'Electronics',desc:'Portable speaker with hand and shoulder strap, to take your music anywhere.'}},
    {id:'mochila-escolar',name:'Mochila escolar',cat:'Mochilas',stock:false,occasions:['Regresso às aulas'],
      img:'img/mochila-escolar-azul.jpg',imgs:[],
      desc:'Mochila leve com bolso frontal, para a escola e o dia-a-dia.',
      features:['Bolso frontal com fecho','Bolsos laterais','Pega superior'],colors:['Azul'],from:null,to:null,
      en:{name:'School backpack',cat:'Backpacks',desc:'Light backpack with a front pocket, for school and everyday life.'}}
  ],
  categories:[
    {name:'Electrónicos',img:U('photo-1498049794561-7780e7231661'),credit:['Christopher Gower','cgower'],en:{name:'Electronics'}},
    {name:'Electrodomésticos',img:U('photo-1570222094114-d054a817e56b'),credit:['Daniel Norris','danielnorris'],en:{name:'Home appliances'}},
    {name:'Ferramentas',img:U('photo-1738918935719-398c6cc3c51a'),credit:['Frantisek Duris','modry_dinosaurus'],en:{name:'Tools'}},
    {name:'Vestuário',img:U('photo-1540221652346-e5dd6b50f3e7'),credit:['Fujiphilm','fujiphilm'],en:{name:'Clothing'}},
    {name:'Peças',img:U('photo-1556448851-9359658faa54'),credit:['Richard Biros','richardbiros'],en:{name:'Parts'}},
    {name:'Acessórios',img:'img/mochila-we-power-aberta.jpg',en:{name:'Accessories'}}
  ],
  shipImg:{src:U('photo-1678182451047-196f22a4143e',900),credit:['Ali Mkumbwa','mkumbwajr']},
  testimonials:[],
  faq:[
    {q:'Como faço um pedido?',a:'Preencha o formulário com o produto, a quantidade e os detalhes que tiver (nome, foto ou link). A nossa equipa analisa o pedido e envia o orçamento pelo canal que escolher.',
      en:{q:'How do I place a request?',a:'Fill in the form with the product, quantity and any details you have (name, photo or link). Our team reviews it and sends the quote through the channel you choose.'}},
    {q:'Que produtos posso pedir?',a:'Electrónicos, electrodomésticos, acessórios, ferramentas, vestuário, peças e muito mais. Se não estiver no catálogo, envie-nos o nome, uma foto ou um link do produto.',
      en:{q:'Which products can I request?',a:'Electronics, home appliances, accessories, tools, clothing, parts and much more. If it is not in the catalogue, send us the name, a photo or a link.'}},
    {q:'Têm produtos com entrega imediata?',a:'Sim. Os produtos marcados com "Entrega imediata" já estão disponíveis. Os outros são importados por encomenda.',
      en:{q:'Do you have products available right away?',a:'Yes. Products marked "Immediate delivery" are already available. The others are imported to order.'}},
    {q:'Enviam por via aérea ou marítima?',a:'Os dois. Na cotação indicamos o prazo e as condições da opção que escolher.',
      en:{q:'Do you ship by air or by sea?',a:'Both. The quote gives you the lead time and terms of the option you choose.'}},
    {q:'Quanto custa?',a:'O preço depende do produto, do modelo, da quantidade e do envio. Indicamos o valor, o prazo e as condições no orçamento, sem compromisso.',
      en:{q:'How much does it cost?',a:'The price depends on the product, model, quantity and shipping. We give the price, lead time and terms in the quote, with no commitment.'}},
    {q:'Quanto tempo demora a chegar?',a:'',en:{q:'How long does it take to arrive?',a:''}},
    {q:'Como e quando pago?',a:'',en:{q:'How and when do I pay?',a:''}},
    {q:'Onde e como recebo a encomenda?',a:'',en:{q:'Where and how do I receive the order?',a:''}},
    {q:'A alfândega está incluída no preço?',a:'',en:{q:'Are customs costs included in the price?',a:''}},
    {q:'E se o produto chegar com defeito?',a:'',en:{q:'What if the product arrives damaged?',a:''}},
    {q:'Há um pedido mínimo?',a:'',en:{q:'Is there a minimum order?',a:''}},
    {q:'Passam factura para empresas?',a:'',en:{q:'Do you issue invoices to companies?',a:''}},
    {q:'Como acompanho o meu pedido?',a:'Ao enviar o pedido recebe um código (GLS-XXXXXX). Na secção "Onde está o seu pedido?", introduza esse código e os 4 últimos dígitos do seu telefone.',
      en:{q:'How do I track my order?',a:'When you send the request you get a code (GLS-XXXXXX). In the "Where is your order?" section, enter that code and the last 4 digits of your phone.'}},
    {q:'O que fazem com os meus dados?',a:'Os dados fornecidos são usados exclusivamente para responder ao seu pedido.',
      en:{q:'What do you do with my data?',a:'The data you provide is used only to answer your request.'}}
  ]
};
