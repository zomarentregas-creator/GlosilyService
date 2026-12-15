// EDITE AQUI o conteúdo do site. Tudo o que ficar vazio simplesmente não aparece.
// - products: catálogo. "img" = caminho da foto (ex.: "img/urbana.jpg"); "from"/"to" = preço unitário (activa a estimativa no formulário); "colors"/"features" opcionais.
// - testimonials: só use opiniões reais, com autorização do cliente. Formato: {name:"Nome", role:"Cidade/Empresa", text:"..."}
// - "en" = tradução para inglês (opcional).
// - business: dados do negócio. Aparecem no bloco "Como funciona e quanto custa", junto ao formulário,
//   no rodapé e no ecrã de confirmação. O WhatsApp e o e-mail vêm das Configurações da área da equipa.
// - faq: uma pergunta com resposta vazia (a:'') não aparece. Preencha a resposta para a mostrar.
window.GLOSILY_CONTENT={
  currency:'MT',
  business:{
    phone:'',          // telefone fixo ou alternativo, ex.: '+258 84 123 4567'
    city:'',           // ex.: 'Maputo'
    area:'',           // zona de entrega, ex.: 'Maputo e Matola; resto do país por transportadora'
    hours:'',          // ex.: 'Segunda a sexta, 8h às 17h'
    responseTime:'',   // ex.: '24 horas' (aparece no ecrã depois de enviar o pedido)
    leadTime:'',       // prazo típico de chegada, ex.: '3 a 5 semanas depois de confirmar'
    payment:'',        // ex.: 'Sinal de 50% por M-Pesa ou transferência; o resto na entrega'
    delivery:'',       // ex.: 'Levantamento em ... ou entrega ao domicílio com custo'
    customs:'',        // ex.: 'O preço da cotação já inclui alfândega e transporte'
    returns:'',        // ex.: 'Se chegar com defeito, trocamos ou devolvemos o valor'
    en:{area:'',hours:'',responseTime:'',leadTime:'',payment:'',delivery:'',customs:'',returns:''}
  },
  products:[
    {id:'urbana',name:'Mochila urbana',cat:'Mochilas',art:'',desc:'Design versátil para o dia-a-dia, trabalho ou universidade.',features:[],colors:[],img:null,from:null,to:null,
      en:{name:'Urban backpack',cat:'Backpacks',desc:'Versatile design for everyday life, work or university.'}},
    {id:'executiva',name:'Mochila executiva',cat:'Mochilas',art:'orange',desc:'Compartimentos funcionais para portátil e documentos.',features:[],colors:[],img:null,from:null,to:null,
      en:{name:'Executive backpack',cat:'Backpacks',desc:'Functional compartments for laptop and documents.'}},
    {id:'pastas',name:'Pastas e acessórios',cat:'Pastas e acessórios',art:'blue',desc:'Alternativas práticas para organizar e transportar os seus itens.',features:[],colors:[],img:null,from:null,to:null,
      en:{name:'Folders and accessories',cat:'Folders and accessories',desc:'Practical ways to organise and carry your items.'}}
  ],
  testimonials:[],
  faq:[
    {q:'Como faço um pedido?',a:'Preencha o formulário de cotação com o produto, a quantidade e os detalhes que tiver. A nossa equipa analisa o pedido e entra em contacto pelo canal que escolher.',
      en:{q:'How do I place a request?',a:'Fill in the quote form with the product, quantity and any details you have. Our team reviews it and contacts you through the channel you choose.'}},
    {q:'Quanto custa?',a:'O preço depende do produto, do modelo e da quantidade. Indicamos o valor estimado, o prazo e as condições na cotação, sem compromisso.',
      en:{q:'How much does it cost?',a:'The price depends on the product, model and quantity. We give the estimated price, lead time and terms in the quote, with no commitment.'}},
    {q:'Que produtos posso pedir?',a:'Mochilas, pastas e acessórios. Também aceitamos pedidos personalizados: indique o modelo ou envie uma referência.',
      en:{q:'Which products can I request?',a:'Backpacks, folders and accessories. We also accept custom requests: tell us the model or send a reference.'}},
    {q:'Quanto tempo demora a chegar?',a:'',
      en:{q:'How long does it take to arrive?',a:''}},
    {q:'Como e quando pago?',a:'',
      en:{q:'How and when do I pay?',a:''}},
    {q:'Onde e como recebo a encomenda?',a:'',
      en:{q:'Where and how do I receive the order?',a:''}},
    {q:'A alfândega está incluída no preço?',a:'',
      en:{q:'Are customs costs included in the price?',a:''}},
    {q:'E se o produto chegar com defeito?',a:'',
      en:{q:'What if the product arrives damaged?',a:''}},
    {q:'Há um pedido mínimo?',a:'',
      en:{q:'Is there a minimum order?',a:''}},
    {q:'Passam factura para empresas?',a:'',
      en:{q:'Do you issue invoices to companies?',a:''}},
    {q:'Como acompanho o meu pedido?',a:'Ao enviar o pedido recebe um código (GLS-XXXXXX). Na secção "Onde está o seu pedido?", introduza esse código e os 4 últimos dígitos do seu telefone.',
      en:{q:'How do I track my order?',a:'When you send the request you get a code (GLS-XXXXXX). In the "Where is your order?" section, enter that code and the last 4 digits of your phone.'}},
    {q:'Como falo com a equipa?',a:'Escolha WhatsApp ou e-mail no formulário, ou use o botão de WhatsApp do site.',
      en:{q:'How do I talk to the team?',a:'Choose WhatsApp or e-mail in the form, or use the site\'s WhatsApp button.'}},
    {q:'O que fazem com os meus dados?',a:'Os dados fornecidos são usados exclusivamente para responder ao seu pedido.',
      en:{q:'What do you do with my data?',a:'The data you provide is used only to answer your request.'}}
  ]
};
