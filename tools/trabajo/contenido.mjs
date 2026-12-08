/**
 * El archipiélago (/trabajo): el texto de cada isla en ES / EN / PT. Solo sistemas de OCEAN en producción,
 * comprobados en vivo el 7-dic-2026, y solo lo que Juan aprobó mostrar (7-dic-2026): de los clientes, los que ya
 * estaban en la web (Súper Machi, Sancho, Outstanding, Naidikó, Álvaro Arroyo); de los productos propios, METIQ y
 * Pleamar. Sin cifras que no estén aprobadas. Los estados de los clientes repiten los que ya estaban publicados.
 *
 * Después de cambiar algo: node tools/trabajo/build.mjs (escribe trabajo.html).
 */
export const UPDATED = '2026-12-07'

export const INTRO = {
  label: { es: 'Trabajo · Software en producción', en: 'Work · Software in production', pt: 'Trabalho · Software em produção' },
  title: { es: 'El archipiélago de luces', en: 'The archipelago of lights', pt: 'O arquipélago de luzes' },
  lead: {
    es: 'De noche, América es un archipiélago de luces. Cada luz que vas a visitar es un sistema que OCEAN diseñó y construyó, y que hoy está en producción. Nada de maquetas.',
    en: 'At night, the Americas are an archipelago of lights. Every light you are about to visit is a system OCEAN designed and built, and it is in production today. No mockups.',
    pt: 'À noite, a América é um arquipélago de luzes. Cada luz que você vai visitar é um sistema que a OCEAN projetou e construiu, e que hoje está em produção. Nada de maquetes.',
  },
  facts: [
    { n: '07', t: { es: 'sistemas en producción', en: 'systems in production', pt: 'sistemas em produção' } },
    { n: '02', t: { es: 'países: Colombia y Estados Unidos', en: 'countries: Colombia and the United States', pt: 'países: Colômbia e Estados Unidos' } },
    { n: '0', t: { es: 'maquetas', en: 'mockups', pt: 'maquetes' } },
  ],
  hint: { es: 'Baja para descender', en: 'Scroll to descend', pt: 'Role para descer' },
}

export const CROSS = {
  label: { es: 'El cruce', en: 'The crossing', pt: 'A travessia' },
  title: { es: 'Del Pacífico a Miami.', en: 'From the Pacific to Miami.', pt: 'Do Pacífico a Miami.' },
  text: {
    es: 'Más de 2.400 km sobre el Caribe. El mismo equipo y la misma ingeniería, en la otra costa.',
    en: 'Over 2,400 km across the Caribbean. Same team, same engineering, on the other coast.',
    pt: 'Mais de 2.400 km sobre o Caribe. A mesma equipe e a mesma engenharia, na outra costa.',
  },
}

export const END = {
  label: { es: 'Todo el archipiélago', en: 'The whole archipelago', pt: 'Todo o arquipélago' },
  title: { es: 'La próxima luz puede ser la tuya.', en: 'The next light could be yours.', pt: 'A próxima luz pode ser a sua.' },
  text: {
    es: 'Cuéntanos qué hace tu equipo a mano. En 48 horas te mostramos un prototipo funcionando.',
    en: "Tell us what your team does by hand. In 48 hours we'll show you a working prototype.",
    pt: 'Conte o que sua equipe faz à mão. Em 48 horas mostramos um protótipo funcionando.',
  },
  wa: { es: 'Escríbenos por WhatsApp', en: 'Message us on WhatsApp', pt: 'Fale conosco no WhatsApp' },
  cal: { es: 'Agendar una llamada', en: 'Book a call', pt: 'Agendar uma chamada' },
  svc: { es: 'Ver los servicios', en: 'See the services', pt: 'Ver os serviços' },
}

export const NOTE = {
  es: 'Las capturas se tomaron de los sitios en producción el 7 de diciembre de 2026. El mapa usa datos reales (luces nocturnas y relieve de la NASA, costas de Natural Earth) con el relieve exagerado; las ubicaciones son a nivel de ciudad.',
  en: 'The screenshots were taken from the live sites on December 7, 2026. The map uses real data (NASA night lights and relief, Natural Earth coastlines) with exaggerated relief; locations are city-level.',
  pt: 'As capturas foram feitas nos sites em produção em 7 de dezembro de 2026. O mapa usa dados reais (luzes noturnas e relevo da NASA, costas da Natural Earth) com o relevo exagerado; as localizações são no nível da cidade.',
}

/** En el orden del recorrido (el mismo de src/trabajo/isles.ts). */
export const ISLAS = [
  {
    id: 'metiq',
    name: 'METIQ',
    side: 'l',
    k: { es: 'Producto propio · Cali, Colombia', en: 'Our own product · Cali, Colombia', pt: 'Produto próprio · Cali, Colômbia' },
    lead: {
      es: 'Inteligencia de precios para oro, plata, platino y cobre: proyecciones con bandas de confianza, probabilidad de dirección y lectura del contexto con IA.',
      en: 'Price intelligence for gold, silver, platinum and copper: projections with confidence bands, directional probability and an AI reading of the context.',
      pt: 'Inteligência de preços para ouro, prata, platina e cobre: projeções com faixas de confiança, probabilidade de direção e leitura do contexto com IA.',
    },
    parts: [
      { es: 'Motor de proyección', en: 'Forecast engine', pt: 'Motor de projeção' },
      { es: 'Análisis con IA', en: 'AI analysis', pt: 'Análise com IA' },
      { es: 'Monitor geopolítico', en: 'Geopolitical monitor', pt: 'Monitor geopolítico' },
      { es: 'Planes y pagos en línea', en: 'Plans and online payments', pt: 'Planos e pagamentos online' },
    ],
    state: { es: 'En comercialización.', en: 'On the market.', pt: 'Em comercialização.' },
    url: 'https://www.metiq.co/',
    link: { es: 'metiq.co', en: 'metiq.co', pt: 'metiq.co' },
    alt: {
      es: 'METIQ en producción: la proyección del oro con su banda de confianza',
      en: 'METIQ in production: the gold projection with its confidence band',
      pt: 'METIQ em produção: a projeção do ouro com sua faixa de confiança',
    },
  },
  {
    id: 'naidiko',
    name: 'Naidikó',
    side: 'r',
    k: { es: 'Pacífico colombiano · Guapi → Cali', en: 'Colombian Pacific · Guapi → Cali', pt: 'Pacífico colombiano · Guapi → Cali' },
    lead: {
      es: 'La web propia del naidí, el açaí del Pacífico: catálogo, mayoreo e inversión en un mismo sitio, con los pedidos por WhatsApp.',
      en: "The brand's own site for naidí, the Pacific's açaí: catalog, wholesale and investment on one site, with orders through WhatsApp.",
      pt: 'O site próprio do naidí, o açaí do Pacífico: catálogo, atacado e investimento em um mesmo site, com os pedidos pelo WhatsApp.',
    },
    parts: [
      { es: 'Catálogo', en: 'Catalog', pt: 'Catálogo' },
      { es: 'Canal de mayoreo', en: 'Wholesale channel', pt: 'Canal de atacado' },
      { es: 'Formulario de inversión', en: 'Investment form', pt: 'Formulário de investimento' },
      { es: 'Pedidos por WhatsApp', en: 'WhatsApp orders', pt: 'Pedidos pelo WhatsApp' },
    ],
    state: {
      es: 'En producción: catálogo, mayoreo e inversión activos.',
      en: 'Live: catalog, wholesale and investment active.',
      pt: 'No ar: catálogo, atacado e investimento ativos.',
    },
    url: 'https://www.naidiko.co/',
    link: { es: 'naidiko.co', en: 'naidiko.co', pt: 'naidiko.co' },
    alt: {
      es: 'Naidikó en producción: «El açaí del Pacífico, tal como es»',
      en: 'Naidikó in production: “The Pacific’s açaí, as it is”',
      pt: 'Naidikó em produção: “O açaí do Pacífico, como ele é”',
    },
  },
  {
    id: 'arroyo',
    name: 'Álvaro Arroyo',
    side: 'l',
    k: { es: 'Buenaventura, Colombia', en: 'Buenaventura, Colombia', pt: 'Buenaventura, Colômbia' },
    lead: {
      es: 'Un sitio de autoridad de 20 páginas para un empresario del Pacífico, pensado para buscadores: su trayectoria, sus proyectos y sus artículos.',
      en: 'A 20-page authority site for a businessman from the Pacific, built for search engines: his track record, his projects and his articles.',
      pt: 'Um site de autoridade de 20 páginas para um empresário do Pacífico, pensado para buscadores: sua trajetória, seus projetos e seus artigos.',
    },
    parts: [
      { es: '20 páginas', en: '20 pages', pt: '20 páginas' },
      { es: 'Datos estructurados', en: 'Structured data', pt: 'Dados estruturados' },
      { es: 'Trayectoria con fuentes', en: 'Sourced track record', pt: 'Trajetória com fontes' },
      { es: 'Contacto directo', en: 'Direct contact', pt: 'Contato direto' },
    ],
    state: { es: 'Publicado, con 20 páginas indexadas.', en: 'Published, with 20 indexed pages.', pt: 'Publicado, com 20 páginas indexadas.' },
    url: 'https://www.alvaroarroyo.com/',
    link: { es: 'alvaroarroyo.com', en: 'alvaroarroyo.com', pt: 'alvaroarroyo.com' },
    alt: {
      es: 'El sitio de Álvaro Arroyo en producción: «Del territorio al mundo»',
      en: 'Álvaro Arroyo’s site in production: “From the territory to the world”',
      pt: 'O site de Álvaro Arroyo em produção: “Do território ao mundo”',
    },
  },
  {
    id: 'pleamar',
    name: 'Pleamar',
    side: 'r',
    k: { es: 'Producto propio · Negocios de barrio', en: 'Our own product · Neighborhood businesses', pt: 'Produto próprio · Negócios de bairro' },
    lead: {
      es: 'Clubes de clientes con la tarjeta de sellos en Apple Wallet y Google Wallet, sin descargar ninguna app. El equipo suma sellos con la cámara de cualquier celular.',
      en: 'Customer clubs with the stamp card in Apple Wallet and Google Wallet, with no app to download. Staff add stamps with any phone’s camera.',
      pt: 'Clubes de clientes com o cartão de selos no Apple Wallet e no Google Wallet, sem baixar nenhum app. A equipe soma selos com a câmera de qualquer celular.',
    },
    parts: [
      { es: 'Tarjetas en Wallet', en: 'Wallet cards', pt: 'Cartões no Wallet' },
      { es: 'Escáner en el celular', en: 'Phone scanner', pt: 'Scanner no celular' },
      { es: 'Premios por código', en: 'Code rewards', pt: 'Prêmios por código' },
      { es: 'Avisos por WhatsApp y correo', en: 'WhatsApp and email alerts', pt: 'Avisos por WhatsApp e e-mail' },
    ],
    state: { es: 'En producción.', en: 'In production.', pt: 'Em produção.' },
    url: 'https://pleamar-ochre.vercel.app/',
    link: { es: 'Ver Pleamar', en: 'See Pleamar', pt: 'Ver Pleamar' },
    alt: {
      es: 'Pleamar en producción: la tarjeta de sellos en el celular del cliente',
      en: 'Pleamar in production: the stamp card on the customer’s phone',
      pt: 'Pleamar em produção: o cartão de selos no celular do cliente',
    },
  },
  {
    id: 'supermachi',
    name: 'El Mesón de Súper Machi',
    side: 'l',
    k: { es: 'Miami, Florida', en: 'Miami, Florida', pt: 'Miami, Flórida' },
    lead: {
      es: 'Web nueva en español e inglés: la cocina en video, la cartelera con una página por show, el menú digital con buscador y reservas por WhatsApp.',
      en: 'A new site in Spanish and English: the kitchen on video, a show calendar with a page per night, a searchable digital menu and WhatsApp bookings.',
      pt: 'Site novo em espanhol e inglês: a cozinha em vídeo, a agenda com uma página por show, o cardápio digital com busca e reservas pelo WhatsApp.',
    },
    parts: [
      { es: 'Web bilingüe', en: 'Bilingual site', pt: 'Site bilíngue' },
      { es: 'Cartelera de shows', en: 'Show calendar', pt: 'Agenda de shows' },
      { es: 'Menú digital', en: 'Digital menu', pt: 'Cardápio digital' },
      { es: 'QR para las mesas', en: 'Table QR codes', pt: 'QR para as mesas' },
    ],
    state: {
      es: 'Web y menú digital publicados y en operación.',
      en: 'Website and digital menu published and running.',
      pt: 'Site e cardápio digital publicados e em operação.',
    },
    url: 'https://supermachirestaurante.com/',
    link: { es: 'supermachirestaurante.com', en: 'supermachirestaurante.com', pt: 'supermachirestaurante.com' },
    alt: {
      es: 'La web de El Mesón de Súper Machi: la cocina en video a pantalla completa, y su menú digital en el teléfono',
      en: 'The El Mesón de Súper Machi website: the kitchen on full-screen video, and its digital menu on the phone',
      pt: 'O site do El Mesón de Súper Machi: a cozinha em vídeo em tela cheia, e o cardápio digital no celular',
    },
  },
  {
    id: 'sancho',
    name: 'Sancho Restaurant',
    side: 'r',
    k: { es: 'Calle Ocho, Miami', en: 'Calle Ocho, Miami', pt: 'Calle Ocho, Miami' },
    lead: {
      es: 'Web nueva en español e inglés: un sol que muestra la promoción de hoy sobre el plato a pantalla completa, la semana en fotos, pedidos en línea y reservas por WhatsApp.',
      en: 'A new site in Spanish and English: a sun that shows today’s offer over a full-screen dish, the week in photos, online ordering and WhatsApp bookings.',
      pt: 'Site novo em espanhol e inglês: um sol que mostra a promoção de hoje sobre o prato em tela cheia, a semana em fotos, pedidos online e reservas pelo WhatsApp.',
    },
    parts: [
      { es: 'Promoción del día', en: 'Offer of the day', pt: 'Promoção do dia' },
      { es: 'La semana en fotos', en: 'The week in photos', pt: 'A semana em fotos' },
      { es: 'Pedidos en línea', en: 'Online ordering', pt: 'Pedidos online' },
      { es: 'Reservas por WhatsApp', en: 'WhatsApp bookings', pt: 'Reservas pelo WhatsApp' },
    ],
    state: {
      es: 'Publicada en su dominio y en operación.',
      en: 'Published on its domain and running.',
      pt: 'Publicado no domínio e em operação.',
    },
    url: 'https://sanchorestaurantemiami.com/',
    link: { es: 'sanchorestaurantemiami.com', en: 'sanchorestaurantemiami.com', pt: 'sanchorestaurantemiami.com' },
    alt: {
      es: 'La web de Sancho Restaurant: el sol de la semana con la promoción del día',
      en: 'The Sancho Restaurant website: the sun of the week with the day’s offer',
      pt: 'O site do Sancho Restaurant: o sol da semana com a promoção do dia',
    },
  },
  {
    id: 'outstanding',
    name: 'Outstanding Garage Doors',
    side: 'l',
    k: { es: 'Sur de la Florida', en: 'South Florida', pt: 'Sul da Flórida' },
    lead: {
      es: 'Su línea telefónica y su web conectadas a Olivia, un agente de IA que contesta y pasa a una persona cuando hace falta.',
      en: 'Their phone line and website connected to Olivia, an AI agent that answers and hands off to a person when needed.',
      pt: 'A linha telefônica e o site deles conectados à Olivia, um agente de IA que atende e passa para uma pessoa quando é preciso.',
    },
    parts: [
      { es: 'Agente de voz', en: 'Voice agent', pt: 'Agente de voz' },
      { es: 'Chat con Olivia', en: 'Chat with Olivia', pt: 'Chat com a Olivia' },
      { es: 'Cotización en línea', en: 'Online quote', pt: 'Orçamento online' },
      { es: 'Panel de operación', en: 'Operations panel', pt: 'Painel de operação' },
    ],
    state: {
      es: 'Agente de voz en operación y sitio publicado.',
      en: 'Voice agent in operation and site published.',
      pt: 'Agente de voz em operação e site publicado.',
    },
    url: 'https://www.outstandinggaragedoors.com/',
    link: { es: 'outstandinggaragedoors.com', en: 'outstandinggaragedoors.com', pt: 'outstandinggaragedoors.com' },
    alt: {
      es: 'La web de Outstanding Garage Doors con «Habla con Olivia, nuestra asistente de IA»',
      en: 'The Outstanding Garage Doors website with “Talk to Olivia, our AI assistant”',
      pt: 'O site da Outstanding Garage Doors com “Fale com a Olivia, nossa assistente de IA”',
    },
  },
]
