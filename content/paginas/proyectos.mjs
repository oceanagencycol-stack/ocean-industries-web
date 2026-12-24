/**
 * Los proyectos en detalle: /proyectos y /projects. Solo trabajos aprobados y en línea (content/v17/obras.json).
 * Cada punto describe algo que cualquiera puede comprobar abriendo el sitio (revisados el 24-dic-2026). Nada de resultados
 * de negocio ni cifras de los clientes: cambian, y no son nuestras para contarlas.
 */
const base = { market: 'projects', topic: true, proyectos: true, works: [] }

export const PROYECTOS = [
  {
    ...base,
    slug: 'proyectos',
    lang: 'es',
    name: 'Proyectos',
    title: 'Proyectos de software y web en línea | Ocean Industries',
    description: 'Cuatro sitios y plataformas de OCEAN que puedes abrir ahora: una tienda, un club por membresía, una plataforma de donaciones y un sitio personal.',
    h1: 'Proyectos que puedes <em>abrir ahora mismo.</em>',
    lede: 'Estos son cuatro sitios y plataformas desarrollados por OCEAN que están en línea. De cada uno contamos qué había que resolver, qué se construyó y qué puedes comprobar tú al abrirlo.',
    casos: [
      {
        id: 'naidiko',
        solucion: ['/desarrollo-web', 'Desarrollo web'],
        reto: 'Vender pulpa de naidí, el açaí del Pacífico colombiano, a personas y a negocios, con un pedido que termina en una conversación.',
        hecho: [
          'Catálogo con presentaciones y precios, y un pedido que se arma en la página.',
          'El pedido sale escrito a WhatsApp y se confirma antes de pagar.',
          'Una hoja de pedido aparte para cafeterías, restaurantes y distribuidores.',
          'Páginas sobre el fruto, la compra al por mayor y las recetas.',
        ],
        comprobar: 'Agrega un producto y mira cómo se arma el pedido.',
      },
      {
        id: 'renace',
        solucion: ['/software-empresarial', 'Software a la medida'],
        reto: 'Recibir donaciones para reconstruir casas en Buenaventura después del sismo de agosto de 2026, y que cualquiera pueda seguir el dinero.',
        hecho: [
          'Registro público de aportes con número y fecha, que se descarga en CSV.',
          'Metas de obra y de recursos a la vista, con novedades fechadas.',
          'Un mapa por niveles, desde la región hasta las viviendas.',
          'Sitio en español e inglés.',
        ],
        comprobar: 'Descarga el registro o acerca el mapa hasta los barrios.',
        nota: 'OCEAN hace parte de la alianza y aporta el desarrollo sin cobrarlo.',
      },
      {
        id: 'fathom',
        solucion: ['/software-empresarial', 'Software a la medida'],
        reto: 'Un club al que se entra por solicitud, con una membresía mensual y un envío físico que el miembro no elige.',
        hecho: [
          'Solicitud de ingreso con revisión y lista de espera.',
          'Suscripción mensual con pagos locales.',
          'Contenido reservado para los miembros.',
          'Sitio en español e inglés, con una estética propia que nace del desierto de la Tatacoa.',
        ],
        comprobar: 'Recorre los tres pasos de ingreso y cambia el idioma.',
      },
      {
        id: 'arroyo',
        solucion: ['/marketing-crecimiento', 'Marketing estratégico'],
        reto: 'Reunir en un solo lugar la trayectoria, la agenda y las columnas de un empresario del Pacífico.',
        hecho: [
          'Una trayectoria en la que cada hito enlaza a su fuente.',
          'Agenda con fecha, ciudad y estado de cada encuentro.',
          'Archivo de artículos y de columnas publicadas en medios.',
          'Una estrategia de contenido que mantiene vivo el sitio.',
        ],
        comprobar: 'Abre un hito de la trayectoria y sigue el enlace a su fuente.',
      },
    ],
    casaH: 'Hecho <em>en casa.</em>',
    casaP: 'Lo que OCEAN usa todos los días, convertido en producto. Varias piezas se pueden probar en el laboratorio con datos de ejemplo.',
    faq: [
      ['¿Estos proyectos son reales?', 'Sí. Son sitios en línea y puedes abrirlos. Las demostraciones del laboratorio, en cambio, usan negocios ficticios y datos de ejemplo.'],
      ['¿Pueden hacer algo parecido para mi empresa?', 'Sí. El alcance, las conexiones y el costo se definen por escrito después de un diagnóstico.'],
    ],
    primary: ['wa', 'Quiero algo así'],
    secondary: ['cal', 'Reservar cita'],
  },
  {
    ...base,
    slug: 'projects',
    lang: 'en',
    name: 'Projects',
    title: 'Live software & web projects | Ocean Industries',
    description: 'Four OCEAN sites and platforms you can open now: an online store, a membership club, a donation platform and a personal site. What was built and how to check it.',
    h1: 'Projects you can <em>open right now.</em>',
    lede: 'These are four sites and platforms built by OCEAN that are live. For each one we explain what had to be solved, what was built and what you can check yourself when you open it.',
    casos: [
      {
        id: 'naidiko',
        solucion: ['/web-development', 'Web development'],
        reto: 'Sell naidí pulp, the açaí of Colombia’s Pacific coast, to people and businesses, with an order that ends in a conversation.',
        hecho: [
          'A catalog with sizes and prices, and an order you put together on the page.',
          'The order goes to WhatsApp already written and is confirmed before paying.',
          'A separate order sheet for cafés, restaurants and distributors.',
          'Pages about the fruit, wholesale and recipes.',
        ],
        comprobar: 'Add a product and watch the order build itself.',
      },
      {
        id: 'renace',
        solucion: ['/business-software', 'Custom software'],
        reto: 'Receive donations to rebuild homes in Buenaventura after the August 2026 earthquake, and let anyone follow the money.',
        hecho: [
          'A public record of contributions with number and date, available as a CSV download.',
          'Construction and funding goals in plain sight, with dated updates.',
          'A map in levels, from the region down to the homes.',
          'A site in Spanish and English.',
        ],
        comprobar: 'Download the record or zoom the map down to the neighborhoods.',
        nota: 'OCEAN is part of the alliance and contributes the development free of charge.',
      },
      {
        id: 'fathom',
        solucion: ['/business-software', 'Custom software'],
        reto: 'A club you join by application, with a monthly membership and a physical delivery the member does not choose.',
        hecho: [
          'An application with review and a waiting list.',
          'A monthly subscription with local payments.',
          'Content reserved for members.',
          'A site in Spanish and English, with its own look inspired by the Tatacoa desert.',
        ],
        comprobar: 'Walk through the three steps to join and switch the language.',
      },
      {
        id: 'arroyo',
        solucion: ['/growth-marketing', 'Strategic marketing'],
        reto: 'Bring together the career, the calendar and the columns of a businessman from Colombia’s Pacific coast.',
        hecho: [
          'A career timeline where every milestone links to its source.',
          'A calendar with the date, city and status of each event.',
          'An archive of articles and columns published in the media.',
          'A content strategy that keeps the site alive.',
        ],
        comprobar: 'Open a milestone and follow the link to its source.',
      },
    ],
    casaH: 'Made <em>in-house.</em>',
    casaP: 'What OCEAN uses every day, turned into products. You can try several pieces in the lab with sample data.',
    faq: [
      ['Are these projects real?', 'Yes. They are live sites and you can open them. The lab demos, on the other hand, use fictional businesses and sample data.'],
      ['Can you build something similar for my company?', 'Yes. The scope, the connections and the cost are defined in writing after a discovery call.'],
    ],
    primary: ['cal', 'Book discovery'],
    secondary: ['tel', 'Call Ocean'],
  },
]
