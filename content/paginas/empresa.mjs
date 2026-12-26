/** Qué es OCEAN: /sobre-ocean y /about-ocean, la página que responde «quiénes son» a personas, buscadores y asistentes de IA. */
const base = { market: 'company', topic: true, about: true, works: ['fathom', 'arroyo', 'naidiko'] }

const PERFILES = [
  ['Instagram', '@oceanind.co', 'https://www.instagram.com/oceanind.co/'],
  ['TikTok', '@oceanind.co', 'https://www.tiktok.com/@oceanind.co'],
  ['Google', 'Ocean Industries Global', 'https://share.google/Vqaeb84X8b2NTu0QD'],
]

export const EMPRESA = [
  {
    ...base,
    slug: 'sobre-ocean',
    lang: 'es',
    name: 'Qué es OCEAN',
    title: 'Qué es OCEAN (Ocean Industries), Cali, Colombia',
    description: 'OCEAN (Ocean Industries) es una empresa de software, inteligencia artificial y automatización fundada en 2020 en Cali, Colombia. Datos, fundador y perfiles.',
    h1: 'Qué es <em>OCEAN.</em>',
    lede: 'OCEAN es una empresa colombiana de ingeniería de software, inteligencia artificial y automatización. Ayuda a las empresas a ordenar y automatizar su operación con software a la medida, agentes de IA que atienden llamadas y mensajes, e integraciones entre sistemas. Su nombre legal es Ocean Industries.',
    servicesH: 'Datos de <em>la empresa.</em>',
    services: [
      ['Nombre', 'OCEAN es la marca. Ocean Industries es el nombre legal. En Google aparece como Ocean Industries Global.'],
      ['Fundación', 'Fundada en 2020 por Juan Manuel Cuero Bravo, que hoy es su director general.'],
      ['Base', 'Cali, Colombia. Trabaja de forma remota y coordina reuniones presenciales por acuerdo.'],
      ['Mercados', 'Cartagena, Cali y toda Colombia; Miami y el sur de Florida.'],
      ['Idiomas', 'Atención en español e inglés.'],
      ['Qué hace', 'Software a la medida, agentes de IA, automatización e integraciones. El desarrollo web, el marketing y la producción audiovisual complementan ese núcleo.'],
      ['Productos', 'Faro, la recepción con IA. Business OS, el software de operación a la medida. Ocean Gadget, un dispositivo en etapa de prototipo.'],
    ],
    fundador: {
      h: 'Quién <em>la dirige.</em>',
      nombre: 'Juan Manuel Cuero Bravo',
      cargo: 'Fundador y CEO',
      p: [
        'Antes de fundar OCEAN dirigió estrategias de crecimiento empresarial en el sector privado, lideró equipos de marketing y participó en proyectos de comunicación pública e institucional.',
        'Creó FUN Industries, dirigió el marketing de Towers Group / Hurricane Garage Doors y dio una charla TEDx en Tbilisi, Georgia.',
      ],
      hechos: [
        ['Más de 8 años', 'de experiencia en crecimiento, tecnología y comunicación.'],
        ['6 países', 'de experiencia de vida internacional.'],
        ['50+ clientes', 'atendidos durante su etapa al frente de FUN Industries, según su trayectoria profesional.'],
      ],
      enlace: ['/?lang=es#equipo', 'Conoce al equipo'],
    },
    perfilesH: 'Perfiles <em>oficiales.</em>',
    perfiles: PERFILES,
    faq: [
      ['¿OCEAN fabrica equipos industriales?', 'No. OCEAN desarrolla software e inteligencia artificial. Hay otras empresas con nombres parecidos que fabrican maquinaria o equipos; el sitio oficial de OCEAN es oceanindustries.com.co.'],
      ['¿Tiene oficina en Miami o en Cartagena?', 'No. La base está en Cali. Los proyectos de esas ciudades se trabajan de forma remota, con reuniones presenciales cuando se acuerdan.'],
      ['¿Con qué tipo de empresas trabaja?', 'Con empresas de construcción, distribución, hotelería, salud, inmobiliarias, gastronomía y servicios, y con organizaciones y medios que necesitan su propia plataforma.'],
      ['¿Cómo empieza un proyecto?', 'Con un diagnóstico del proceso que más tiempo quita. Después se entrega una propuesta con alcance, entregas y costo por escrito.'],
    ],
    worksH: 'Algunos <em>trabajos.</em>',
    primary: ['wa', 'Hablar por WhatsApp'],
    secondary: ['cal', 'Reservar cita'],
  },
  {
    ...base,
    slug: 'about-ocean',
    lang: 'en',
    name: 'About OCEAN',
    title: 'About OCEAN (Ocean Industries), Cali, Colombia',
    description: 'OCEAN (Ocean Industries) is a software, artificial intelligence and automation company founded in 2020 in Cali, Colombia. Facts, founder and profiles.',
    h1: 'About <em>OCEAN.</em>',
    lede: 'OCEAN is a Colombian software engineering, artificial intelligence and automation company. It helps businesses organize and automate their operations with custom software, AI agents that handle calls and messages, and integrations between systems. Its legal name is Ocean Industries.',
    servicesH: 'Company <em>facts.</em>',
    services: [
      ['Name', 'OCEAN is the brand. Ocean Industries is the legal name. On Google it is listed as Ocean Industries Global.'],
      ['Founded', 'Founded in 2020 by Juan Manuel Cuero Bravo, who leads it today as CEO.'],
      ['Base', 'Cali, Colombia. The team works remotely and arranges on-site meetings by agreement.'],
      ['Markets', 'Miami and South Florida; Cartagena, Cali and the rest of Colombia.'],
      ['Languages', 'Service in English and Spanish.'],
      ['What it does', 'Custom software, AI agents, automation and integrations. Web development, marketing and audiovisual production complement that core.'],
      ['Products', 'Faro, the AI receptionist. Business OS, the custom operations software. Ocean Gadget, a device at the prototype stage.'],
    ],
    fundador: {
      h: 'Who <em>leads it.</em>',
      nombre: 'Juan Manuel Cuero Bravo',
      cargo: 'Founder and CEO',
      p: [
        'Before founding OCEAN he led private-sector growth strategies, managed marketing teams and worked on public and institutional communications.',
        'He founded FUN Industries, led marketing at Towers Group / Hurricane Garage Doors and gave a TEDx talk in Tbilisi, Georgia.',
      ],
      hechos: [
        ['8+ years', 'of experience in growth, technology and communications.'],
        ['6 countries', 'of international living experience.'],
        ['50+ clients', 'served during his tenure leading FUN Industries, as reported in his professional record.'],
      ],
      enlace: ['/en#equipo', 'Meet the team'],
    },
    perfilesH: 'Official <em>profiles.</em>',
    perfiles: PERFILES,
    faq: [
      ['Does OCEAN make industrial equipment?', 'No. OCEAN develops software and artificial intelligence. Other companies with similar names make machinery or equipment; the official OCEAN website is oceanindustries.com.co.'],
      ['Does it have an office in Miami or Cartagena?', 'No. The base is in Cali. Projects in those cities are delivered remotely, with on-site meetings when arranged.'],
      ['What kind of companies does it work with?', 'Construction, distribution, hospitality, health, real estate, food and service companies, plus organizations and media that need their own platform.'],
      ['How does a project start?', 'With a review of the process that takes the most time. A written proposal with scope, deliveries and cost follows.'],
    ],
    worksH: 'Selected <em>work.</em>',
    primary: ['cal', 'Book discovery'],
    secondary: ['tel', 'Call Ocean'],
  },
]
