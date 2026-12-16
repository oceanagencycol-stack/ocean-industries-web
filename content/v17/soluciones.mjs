/**
 * Contenido que amplía las páginas de solución (tools/v17/seo.mjs) y la página de la empresa (/sobre-ocean, /about-ocean).
 * Reglas: sin precios, plazos ni resultados prometidos; los casos por sector son ejemplos de uso, no clientes; los
 * trabajos (`works`) solo salen si están aprobados en obras.json. Cada página tiene sus propias palabras: no se copian
 * párrafos entre páginas.
 */
const STEPS_H = { es: 'Cómo <em>trabajamos.</em>', en: 'How we <em>work.</em>' }
// «Cómo lo implementamos» y «Cómo trabajamos» juntas dicen lo mismo: la primera pasa a decir qué incluye
const INCLUYE_H = { es: 'Qué <em>incluye.</em>', en: 'What it <em>includes.</em>' }
const USES_H = { es: 'Para qué <em>se usa.</em>', en: 'Where it <em>helps.</em>' }

/** slug → { uses: [[sector, uso]], steps: [[paso, qué pasa]], faq: preguntas que se suman, works: trabajos aprobados } */
export const EXTRA = {
  'agentes-ia': {
    uses: [
      ['Hoteles y turismo', 'Responder disponibilidad, horarios y traslados a cualquier hora, y pasar las solicitudes de grupo a la persona encargada.'],
      ['Clínicas y consultorios', 'Agendar, confirmar y reprogramar citas. El agente no diagnostica ni da indicaciones médicas.'],
      ['Inmobiliarias', 'Preguntar zona, presupuesto y tipo de inmueble, y proponer la visita con el asesor que corresponde.'],
      ['Servicios del hogar', 'Tomar los datos de la visita mientras el equipo está en la calle: dirección, problema y urgencia.'],
    ],
    steps: [
      ['Diagnóstico', 'Revisamos las llamadas y los mensajes que recibes, los que se quedan sin respuesta y qué debe pasar en cada caso.'],
      ['Guion y reglas', 'Escribimos contigo las respuestas, los límites y los momentos en que debe entrar una persona.'],
      ['Conexión y pruebas', 'Lo unimos a tu agenda y a tu CRM, y lo probamos con casos reales antes de abrirlo al público.'],
      ['Activación gradual', 'Empieza en un horario o un canal, se revisan las conversaciones y se amplía cuando funciona bien.'],
    ],
    faq: [
      ['¿Cuánto cuesta un agente de IA?', 'Depende de los canales (llamadas, WhatsApp, web), el volumen de conversaciones, los idiomas y las integraciones. Se cotizan por separado la implementación y la operación mensual, por escrito, después de un diagnóstico.'],
      ['¿Qué pasa si el agente no sabe la respuesta?', 'Se configura para no improvisar: toma los datos, avisa que una persona dará respuesta y deja el caso registrado para tu equipo. Por eso probamos casos reales antes de activarlo.'],
      ['¿La gente sabe que habla con una IA?', 'Sí. Recomendamos que el agente se presente como asistente virtual y que siempre exista la opción de hablar con una persona.'],
    ],
  },
  'ai-agents': {
    uses: [
      ['Home services', 'Take the job details while the crew is on site: address, problem and urgency, then offer a visit.'],
      ['Clinics and practices', 'Book, confirm and reschedule appointments. The agent does not diagnose or give medical advice.'],
      ['Real estate', 'Ask about area, budget and property type, and suggest a showing with the right agent.'],
      ['Hotels and hospitality', 'Answer questions on availability, hours and transfers at any time, and route group requests to a person.'],
    ],
    steps: [
      ['Discovery', 'We review the calls and messages you receive, the ones nobody answers and what should happen in each case.'],
      ['Script and rules', 'We write the answers, the limits and the moments when a person must step in, together with you.'],
      ['Connection and testing', 'We link it to your calendar and CRM, and test it on real scenarios before opening it to the public.'],
      ['Gradual rollout', 'It starts with one schedule or channel. We review conversations and expand once it works well.'],
    ],
    faq: [
      ['How much does an AI receptionist cost?', 'It depends on the channels (phone, WhatsApp, web), conversation volume, languages and integrations. Setup and monthly operation are quoted separately, in writing, after discovery.'],
      ['What happens when the agent does not know the answer?', 'It is set up not to improvise: it takes the details, says a person will follow up and logs the case for your team. That is why we test real scenarios before launch.'],
      ['Do callers know they are talking to an AI?', 'Yes. We recommend that the agent introduces itself as a virtual assistant and that a person is always an option.'],
    ],
  },
  'software-empresarial': {
    uses: [
      ['Constructoras y contratistas', 'Cotizaciones, avance de obra, materiales, recibos y documentos de cada proyecto en un mismo lugar.'],
      ['Distribuidoras y comercio', 'Existencias por bodega, pedidos, compras y alertas cuando un producto está por agotarse.'],
      ['Empresas de servicios', 'Solicitudes, visitas, responsables y seguimiento al cliente, desde el primer contacto hasta la factura.'],
      ['Organizaciones y medios', 'Paneles para publicar, recibir aportes o administrar miembros, con permisos para cada persona.'],
    ],
    steps: [
      ['Diagnóstico', 'Seguimos un proceso completo con quienes lo hacen: qué datos entran, quién decide y dónde se repite el trabajo.'],
      ['Alcance por escrito', 'Definimos módulos, usuarios, datos que se migran, entregas y criterios para aceptarlas.'],
      ['Desarrollo por etapas', 'Construimos primero el flujo más urgente y tu equipo lo usa antes de seguir con el siguiente.'],
      ['Puesta en marcha y soporte', 'Capacitamos, documentamos y acordamos el mantenimiento y los cambios futuros.'],
    ],
    faq: [
      ['¿Cuánto tarda un software a la medida?', 'Depende del alcance. Trabajamos por etapas para que el primer flujo se use cuanto antes, y cada fecha queda en la propuesta.'],
      ['¿De quién son los datos y el sistema?', 'Los datos son de tu empresa. La propiedad del código y las licencias se definen por escrito en el contrato, antes de empezar.'],
      ['¿Conviene un software a la medida o uno ya hecho?', 'Si una herramienta existente resuelve bien el proceso, lo decimos y la integramos. Lo hecho a la medida tiene sentido cuando tu forma de operar no cabe en ella o cuando pagas varias que no se hablan.'],
    ],
    works: ['ethnos', 'fathom'],
    worksH: 'Plataformas <em>en línea.</em>',
  },
  'business-software': {
    uses: [
      ['Builders and contractors', 'Estimates, job progress, materials, receipts and documents for every project in one place.'],
      ['Distributors and retail', 'Stock by warehouse, orders, purchasing and alerts when an item is running low.'],
      ['Service companies', 'Requests, visits, owners and customer follow-up, from first contact to invoice.'],
      ['Organizations and media', 'Panels to publish, receive contributions or manage members, with permissions for each person.'],
    ],
    steps: [
      ['Discovery', 'We follow one full process with the people who run it: what data comes in, who decides and where work is repeated.'],
      ['Written scope', 'We define modules, users, data to migrate, deliveries and the criteria to accept them.'],
      ['Staged development', 'We build the most urgent workflow first, and your team uses it before we move to the next one.'],
      ['Launch and support', 'We train, document and agree on maintenance and future changes.'],
    ],
    faq: [
      ['How long does custom software take?', 'It depends on scope. We work in stages so the first workflow is in use as early as possible, and every date is written in the proposal.'],
      ['Who owns the data and the system?', 'The data belongs to your company. Code ownership and licenses are defined in writing in the contract, before work starts.'],
      ['Should I buy existing software or build my own?', 'If an existing tool handles the process well, we say so and integrate it. Custom software makes sense when the way you operate does not fit it, or when you pay for several tools that do not talk to each other.'],
    ],
    works: ['ethnos', 'fathom'],
    worksH: 'Platforms <em>online.</em>',
  },
  'marketing-crecimiento': {
    uses: [
      ['Lanzar un producto o una sede', 'Mensaje, piezas y campaña, con una página que recibe las consultas y las registra.'],
      ['Ordenar la captación', 'Saber de qué canal llega cada contacto, quién lo atiende y en qué quedó.'],
      ['Posicionar a un directivo', 'Sitio personal, columnas, video y agenda con una misma línea editorial.'],
      ['Producir con constancia', 'Jornadas de grabación planeadas para sacar varias piezas en español e inglés.'],
    ],
    steps: [
      ['Punto de partida', 'Revisamos qué vendes, a quién, por dónde llegan hoy los clientes y qué se mide.'],
      ['Estrategia', 'Elegimos públicos, mensajes, canales y los indicadores que vamos a seguir.'],
      ['Producción', 'Guion, grabación, diseño y edición, con aprobación tuya antes de publicar.'],
      ['Campaña y ajuste', 'Publicamos, revisamos la calidad de los contactos y corregimos con datos.'],
    ],
    faq: [
      ['¿La inversión en pauta está incluida?', 'No. El presupuesto de publicidad se acuerda aparte de nuestros honorarios y queda detallado en la propuesta.'],
      ['¿Dónde graban?', 'En Cali, Colombia. En otras ciudades la grabación se acuerda según el proyecto.'],
    ],
    works: ['arroyo', 'naidiko'],
    worksH: 'Trabajos <em>en línea.</em>',
  },
  'growth-marketing': {
    uses: [
      ['Launching a product or location', 'Message, creative and campaign, with a page that receives and records every inquiry.'],
      ['Putting lead intake in order', 'Know which channel each contact came from, who handles it and where it stands.'],
      ['Building an executive profile', 'Personal site, columns, video and calendar under one editorial line.'],
      ['Producing consistently', 'Planned recording days that yield several pieces in English and Spanish.'],
    ],
    steps: [
      ['Starting point', 'We review what you sell, to whom, how customers arrive today and what is measured.'],
      ['Strategy', 'We choose audiences, messages, channels and the indicators to track.'],
      ['Production', 'Script, recording, design and editing, with your approval before anything is published.'],
      ['Campaign and adjustment', 'We publish, review the quality of the contacts and correct course with data.'],
    ],
    faq: [
      ['Is ad spend included?', 'No. The advertising budget is agreed separately from our fees and detailed in the proposal.'],
      ['Where do you record?', 'In Cali, Colombia. Recording in other cities is arranged per project.'],
    ],
    works: ['arroyo', 'naidiko'],
    worksH: 'Work <em>online.</em>',
  },
  'desarrollo-web': {
    steps: [
      ['Contenido primero', 'Definimos qué debe entender quien llega, qué pregunta antes de comprar y cuál es el paso siguiente.'],
      ['Diseño propio', 'Diseñamos con la identidad de tu marca, empezando por la pantalla del celular.'],
      ['Desarrollo y conexión', 'Programamos, conectamos pagos, agenda o CRM y revisamos velocidad y accesibilidad.'],
      ['Publicación', 'Cuidamos las direcciones antiguas, avisamos a los buscadores y te enseñamos a administrar el sitio.'],
    ],
    faq: [['¿Puedo editar el contenido yo mismo?', 'Sí, cuando el alcance incluye un panel de edición. ETHNOS, por ejemplo, publica sus ediciones desde su propio panel.']],
  },
  'web-development': {
    steps: [
      ['Content first', 'We define what a visitor needs to understand, what they ask before buying and what the next step is.'],
      ['Original design', 'We design with your brand identity, starting from the phone screen.'],
      ['Build and connect', 'We develop, connect payments, booking or CRM, and check speed and accessibility.'],
      ['Launch', 'We take care of old addresses, notify search engines and show you how to manage the site.'],
    ],
    faq: [['Can I edit the content myself?', 'Yes, when the scope includes an editing panel. ETHNOS, for example, publishes its issues from its own panel.']],
  },
}

const empresa = (o) => ({ market: 'company', topic: true, about: true, works: [{ id: 'ethnos' }, { id: 'fathom' }, { id: 'arroyo' }], ...o })

/** Qué es OCEAN: la página que responde «quiénes son» para personas, buscadores y asistentes de IA */
export const EMPRESA = [
  empresa({
    slug: 'sobre-ocean',
    lang: 'es',
    name: 'Qué es OCEAN',
    title: 'Qué es OCEAN (Ocean Industries), Cali, Colombia',
    description: 'OCEAN (Ocean Industries) es una empresa de software, inteligencia artificial y automatización fundada en 2020 en Cali, Colombia.',
    kick: 'Ocean Industries · La empresa',
    h1: 'Qué es <em>OCEAN.</em>',
    lede: 'OCEAN es una empresa colombiana de ingeniería de software, inteligencia artificial y automatización. Ayuda a las empresas a ordenar y automatizar su operación con software a la medida, agentes de IA que atienden llamadas y mensajes, e integraciones entre sistemas. Su nombre legal es Ocean Industries.',
    servicesH: 'Datos de <em>la empresa.</em>',
    services: [
      ['Nombre', 'OCEAN es la marca. Ocean Industries es el nombre legal. En Google aparece como Ocean Industries Global.'],
      ['Fundación', 'Fundada en 2020 por Juan Manuel Cuero Bravo, que hoy es su director general.'],
      ['Base', 'Cali, Colombia. Trabaja de forma remota y coordina reuniones presenciales por acuerdo.'],
      ['Mercados', 'Cartagena y toda Colombia, Miami y el sur de la Florida.'],
      ['Idiomas', 'Atención en español e inglés.'],
      ['Qué hace', 'Software a la medida, agentes de IA, automatización e integraciones. El desarrollo web, el marketing y la producción audiovisual complementan ese núcleo.'],
    ],
    faq: [
      ['¿OCEAN fabrica equipos industriales?', 'No. OCEAN desarrolla software e inteligencia artificial. Hay otras empresas con nombres parecidos que fabrican maquinaria o equipos; el sitio oficial de OCEAN es oceanindustries.com.co.'],
      ['¿Tiene oficina en Miami o en Cartagena?', 'No. La base está en Cali. Los proyectos de esas ciudades se trabajan de forma remota, con reuniones presenciales cuando se acuerdan.'],
      ['¿Con qué tipo de empresas trabaja?', 'Con empresas de construcción, distribución, hotelería, salud, inmobiliarias, gastronomía y servicios, y con organizaciones y medios que necesitan su propia plataforma.'],
      ['¿Cómo empieza un proyecto?', 'Con un diagnóstico del proceso que más tiempo quita. Después se entrega una propuesta con alcance, entregas y costo por escrito.'],
    ],
    worksH: 'Algunos <em>trabajos.</em>',
    primary: ['wa', 'Hablar por WhatsApp'],
    secondary: ['cal', 'Reservar cita'],
  }),
  empresa({
    slug: 'about-ocean',
    lang: 'en',
    name: 'About OCEAN',
    title: 'About OCEAN (Ocean Industries), Cali, Colombia',
    description: 'OCEAN (Ocean Industries) is a software, artificial intelligence and automation company founded in 2020 in Cali, Colombia.',
    kick: 'Ocean Industries · The company',
    h1: 'About <em>OCEAN.</em>',
    lede: 'OCEAN is a Colombian software engineering, artificial intelligence and automation company. It helps businesses organize and automate their operations with custom software, AI agents that handle calls and messages, and integrations between systems. Its legal name is Ocean Industries.',
    servicesH: 'Company <em>facts.</em>',
    services: [
      ['Name', 'OCEAN is the brand. Ocean Industries is the legal name. On Google it is listed as Ocean Industries Global.'],
      ['Founded', 'Founded in 2020 by Juan Manuel Cuero Bravo, who leads it today as CEO.'],
      ['Base', 'Cali, Colombia. The team works remotely and arranges on-site meetings by agreement.'],
      ['Markets', 'Miami and South Florida, Cartagena and the rest of Colombia.'],
      ['Languages', 'Service in English and Spanish.'],
      ['What it does', 'Custom software, AI agents, automation and integrations. Web development, marketing and audiovisual production complement that core.'],
    ],
    faq: [
      ['Does OCEAN make industrial equipment?', 'No. OCEAN develops software and artificial intelligence. Other companies with similar names make machinery or equipment; the official OCEAN website is oceanindustries.com.co.'],
      ['Does it have an office in Miami or Cartagena?', 'No. The base is in Cali. Projects in those cities are delivered remotely, with on-site meetings when arranged.'],
      ['What kind of companies does it work with?', 'Construction, distribution, hospitality, health, real estate, food and service companies, plus organizations and media that need their own platform.'],
      ['How does a project start?', 'With a review of the process that takes the most time. A written proposal with scope, deliveries and cost follows.'],
    ],
    worksH: 'Selected <em>work.</em>',
    primary: ['cal', 'Book discovery'],
    secondary: ['tel', 'Call Ocean'],
  }),
]

/** suma lo de EXTRA a cada página de solución, sin repetir preguntas */
export function ampliar(paginas) {
  for (const slug of Object.keys(EXTRA)) if (!paginas.some((p) => p.slug === slug)) throw new Error(`[soluciones] no existe la página ${slug}`)
  return paginas.map((p) => {
    const x = EXTRA[p.slug]
    if (!x) return p
    const propias = p.faq.map(([q]) => q)
    for (const [q] of x.faq) if (propias.includes(q)) throw new Error(`[soluciones] pregunta repetida en ${p.slug}: ${q}`)
    return {
      ...p,
      servicesH: /implement/.test(p.servicesH) ? INCLUYE_H[p.lang] : p.servicesH,
      uses: x.uses,
      usesH: USES_H[p.lang],
      steps: x.steps,
      stepsH: STEPS_H[p.lang],
      faq: [...p.faq, ...x.faq],
      works: [...(x.works || []).map((id) => ({ id })), ...p.works],
      worksH: x.worksH || p.worksH,
    }
  })
}
