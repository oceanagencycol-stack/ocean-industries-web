#!/usr/bin/env node
/**
 * v17 · SEO y SEO para IA (fase 3). Corre antes de cada build (package.json → prebuild), después de idiomas.mjs:
 *   node tools/v17/seo.mjs
 * Escribe:
 *   - miami.html (/miami, EN), washington-dc.html (/washington-dc, EN) y cartagena.html (/cartagena, ES): páginas
 *     cortas y útiles por región, con el trabajo real que corresponde, el canal que encaja y sus preguntas (FAQPage);
 *   - public/sitemap.xml (con hreflang de la home), public/robots.txt (asistentes de IA bienvenidos),
 *     public/llms.txt y public/llms-full.txt (la entidad, servicios, regiones, trabajo, fundador, canales, idiomas).
 * Todo sale de content/v17/entidad.json y content/v17/obras.json: el mismo nombre, teléfonos y correo en todas partes.
 * No se editan a mano los archivos generados.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { E, grafo, ldScript, ORG_ID } from './entidad.mjs'
import { ampliar, EMPRESA } from '../../content/v17/soluciones.mjs'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const O = JSON.parse(readFileSync(resolve(ROOT, 'content/v17/obras.json'), 'utf8'))
const T = JSON.parse(readFileSync(resolve(ROOT, 'content/v17/i18n/obras.json'), 'utf8'))
const out = (rel, text) => {
  const p = resolve(ROOT, rel)
  mkdirSync(dirname(p), { recursive: true })
  writeFileSync(p, text)
  console.log('[seo] ' + rel)
}
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const isla = (id, lang) => {
  const o = O.islas.find((x) => x.id === id)
  if (!o) throw new Error(`[seo] obra ${id} no existe`)
  return lang === 'es' ? o : { ...o, ...(T[lang]?.[id] || {}) }
}
const WA = (txt) => `${E.whatsappHref}?text=${encodeURIComponent(txt)}`

// ---------------------------------------------------------------- las regiones
const REG = [
  {
    "slug": "miami",
    "market": "miami",
    "lang": "en",
    "title": "AI agents & custom software in Miami | Ocean Industries",
    "description": "Custom AI agents, voice receptionists, CRM and business automation for Miami and South Florida. Explore bilingual demos and implementation options.",
    "kick": "Miami / South Florida · Software & AI engineering",
    "h1": "AI and custom software for <em>Miami businesses.</em>",
    "lede": "Ocean Industries is a software and AI engineering company based in Cali, Colombia. We serve Miami and South Florida remotely in English and Spanish, with on-site meetings by arrangement. Our focus is software that connects customer calls, quotes, schedules and business operations. We also offer strategic marketing and audiovisual production to support customer acquisition, communication and growth, connected to commercial workflows.",
    "servicesH": "Solutions by <em>industry.</em>",
    "services": [
      [
        "AI receptionists for HVAC and garage doors",
        "Faro can qualify incoming calls, collect job details and schedule service when connected to your approved calendar. Configure escalation to your team."
      ],
      [
        "Custom CRM and field service software",
        "Track customers, estimates, dispatch, work orders and follow-up. Integrations depend on your existing systems and approved access."
      ],
      [
        "Construction operations and inventory",
        "Build workflows for materials, purchase receipts, job costs and project reporting, with roles and audit history."
      ],
      [
        "Bilingual websites and customer portals",
        "Build a fast website or self-service portal connected to your business systems, with accessible content in English and Spanish."
      ],
      [
        "Strategic marketing and audiovisual production",
        "Content, campaigns and production to strengthen the brand and generate opportunities, connected to measurement and sales follow-up."
      ]
    ],
    "faq": [
      [
        "Is Ocean Industries an AI company in Miami?",
        "Ocean serves Miami and South Florida remotely from Colombia. It does not claim a physical Miami office. Project meetings can be arranged."
      ],
      [
        "Can an AI receptionist handle after-hours service requests?",
        "Yes, when the configured phone, availability and escalation rules support the use case. The website includes a fictional HVAC call to demonstrate the workflow."
      ],
      [
        "Do you integrate with my existing CRM?",
        "We assess the API, permissions and workflow before quoting; integration availability is confirmed in the scope."
      ],
      [
        "How much does custom software cost?",
        "Pricing depends on scope, integrations, security and support. We provide a written proposal after a discovery call."
      ],
      [
        "Do you work in Spanish?",
        "Yes. Discovery, software interfaces and configured voice agents can be delivered in English and Spanish."
      ],
      [
        "Does Ocean also offer marketing?",
        "Yes. Strategic marketing, content, campaigns and audiovisual production complement our core software, AI and automation work. Commercial outcomes are not guaranteed."
      ]
    ],
    "worksH": "Try the software.",
    "works": [
      {
        "demo": true,
        "name": "After-hours HVAC call",
        "kind": "Demo · sample data",
        "line": "Hear how a fictional service business handles a call and schedules a visit.",
        "href": "/en#llamada",
        "cta": "Hear the call",
        "img": null
      },
      {
        "demo": true,
        "name": "Interactive estimate",
        "kind": "Demo · sample data",
        "line": "Change sample inputs and see the estimate recalculate.",
        "href": "/en#demo-quote",
        "cta": "Try the LAB",
        "img": null
      }
    ],
    "primary": [
      "tel",
      "Call +1 (202) 828-5095"
    ],
    "secondary": [
      "cal",
      "Book a call"
    ]
  },
  {
    "slug": "miami-es",
    "market": "miami",
    "lang": "es",
    "title": "Agentes de IA y software en Miami | Ocean Industries",
    "description": "Software a la medida, agentes de voz bilingües, CRM y automatización para empresas de Miami y el sur de Florida. Conoce las demos de Ocean.",
    "kick": "Miami / sur de Florida · Ingeniería de software e IA",
    "h1": "Software e inteligencia artificial para <em>empresas de Miami.</em>",
    "lede": "Ocean Industries desarrolla software empresarial desde Cali, Colombia, con atención remota en español e inglés para Miami y el sur de Florida. Las reuniones presenciales se coordinan según el proyecto. Diseñamos sistemas que conectan las llamadas, cotizaciones, citas y operaciones. También ofrecemos marketing estratégico y producción audiovisual para apoyar la captación, la comunicación y el crecimiento, integrados con los procesos comerciales.",
    "servicesH": "Soluciones por <em>industria.</em>",
    "services": [
      [
        "Recepción con IA para servicios del hogar",
        "Faro puede clasificar solicitudes de HVAC, puertas de garaje y mantenimiento y agendar visitas según las reglas de tu negocio."
      ],
      [
        "CRM y gestión de servicios",
        "Centraliza clientes, cotizaciones, órdenes de trabajo y seguimiento. Evaluamos las integraciones antes de acordar el alcance."
      ],
      [
        "Software para construcción",
        "Inventario, recibos de compra, costos por proyecto y permisos de acceso, según las necesidades de cada operación."
      ],
      [
        "Webs y portales bilingües",
        "Experiencias digitales conectadas al CRM y al proceso comercial, con contenido accesible en español e inglés."
      ],
      [
        "Marketing estratégico y producción audiovisual",
        "Contenido, campañas y producción para fortalecer la marca y generar oportunidades, conectados a métricas y seguimiento comercial."
      ]
    ],
    "faq": [
      [
        "¿Ocean tiene oficina en Miami?",
        "No afirmamos tener una oficina física en Miami. Atendemos desde Colombia y coordinamos reuniones según el proyecto."
      ],
      [
        "¿Pueden atender llamadas en inglés y español?",
        "Sí, mediante agentes configurados para esos idiomas, con reglas de atención y escalamiento."
      ],
      [
        "¿Cuánto cuesta un sistema?",
        "El alcance, las integraciones y el soporte se cotizan por escrito después de un diagnóstico."
      ],
      [
        "¿Ocean también ofrece marketing?",
        "Sí. Ofrecemos marketing estratégico, contenido, campañas y producción audiovisual como complemento de nuestro núcleo de software, IA y automatización. No garantizamos resultados comerciales."
      ]
    ],
    "worksH": "Prueba el software.",
    "works": [
      {
        "demo": true,
        "name": "Cotizador interactivo",
        "kind": "Demo · datos ficticios",
        "line": "Cambia las variables de ejemplo y comprueba el cálculo.",
        "href": "/#demo-quote",
        "cta": "Probar LAB",
        "img": null
      },
      {
        "demo": true,
        "name": "Recepción de voz",
        "kind": "Demo · audio en inglés",
        "line": "Escucha una llamada de ejemplo de HVAC en Miami.",
        "href": "/en#llamada",
        "cta": "Escuchar demo",
        "img": null
      }
    ],
    "primary": [
      "wa",
      "Escríbenos por WhatsApp"
    ],
    "secondary": [
      "cal",
      "Reservar cita"
    ]
  },
  {
    "slug": "cartagena",
    "market": "cartagena",
    "lang": "es",
    "title": "Software e IA para Cartagena | Ocean Industries",
    "description": "Ingeniería de software, agentes de IA para hoteles, CRM, WhatsApp y automatización en Cartagena. Explora demos de Ocean y solicita un diagnóstico.",
    "kick": "Cartagena de Indias / Colombia · Ingeniería de software e IA",
    "h1": "Software a la medida e IA para <em>Cartagena.</em>",
    "lede": "Ocean Industries desarrolla software y agentes de inteligencia artificial para empresas de Cartagena de Indias. Trabajamos desde Cali, con atención remota y reuniones presenciales coordinadas. Nos enfocamos en hotelería, turismo, restaurantes, distribución y operaciones empresariales. También ofrecemos marketing estratégico y producción audiovisual para apoyar la captación, la comunicación y el crecimiento, integrados con los procesos comerciales.",
    "servicesH": "Soluciones por <em>industria.</em>",
    "services": [
      [
        "Recepción con IA para hoteles",
        "Faro puede recibir consultas de reservas, traslados y servicios, conectar agendas autorizadas y escalar a recepción. La demo utiliza un hotel ficticio."
      ],
      [
        "WhatsApp y CRM para turismo",
        "Organiza solicitudes, registra oportunidades y automatiza respuestas aprobadas en español e inglés."
      ],
      [
        "Software para inventario y construcción",
        "Control de compras, documentos, existencias, proyectos y permisos en un sistema adaptado a tu empresa."
      ],
      [
        "Experiencias digitales para restaurantes",
        "Menús web, accesos QR o NFC y portales conectados a las herramientas existentes, según alcance."
      ],
      [
        "Marketing estratégico y producción audiovisual",
        "Contenido, campañas y producción para fortalecer la marca y generar oportunidades, conectados a métricas y seguimiento comercial."
      ]
    ],
    "faq": [
      [
        "¿Ocean desarrolla software en Cartagena?",
        "Sí, atendemos empresas de Cartagena de forma remota desde Colombia y coordinamos reuniones presenciales cuando el proyecto lo requiere. No afirmamos tener una oficina local."
      ],
      [
        "¿Qué hace Faro para un hotel?",
        "Puede contestar y clasificar consultas, gestionar citas o solicitudes si las integraciones lo permiten, y pasar la atención a una persona."
      ],
      [
        "¿Se puede conectar a WhatsApp o a un CRM?",
        "Sí, previa revisión de las APIs, permisos y requisitos de protección de datos."
      ],
      [
        "¿Cuánto cuesta implementar inteligencia artificial?",
        "Depende de los procesos, integraciones y soporte. Ocean entrega un alcance y una cotización por escrito después del diagnóstico."
      ],
      [
        "¿Atienden a huéspedes extranjeros?",
        "Podemos configurar agentes y experiencias en español e inglés."
      ],
      [
        "¿Ocean también ofrece marketing?",
        "Sí. Ofrecemos marketing estratégico, contenido, campañas y producción audiovisual como complemento de nuestro núcleo de software, IA y automatización. No garantizamos resultados comerciales."
      ]
    ],
    "worksH": "Prueba el software.",
    "works": [
      {
        "demo": true,
        "name": "Recepción de hotel",
        "kind": "Demo · datos ficticios",
        "line": "Una huésped llama de noche y solicita apoyo con su llegada.",
        "href": "/?lang=es#llamada",
        "cta": "Escuchar demo",
        "img": null
      },
      {
        "demo": true,
        "name": "Agente de WhatsApp",
        "kind": "Demo · datos ficticios",
        "line": "Prueba respuestas de un hotel ficticio en el laboratorio.",
        "href": "/?lang=es#lab",
        "cta": "Probar LAB",
        "img": null
      }
    ],
    "primary": [
      "wa",
      "Escríbenos por WhatsApp"
    ],
    "secondary": [
      "cal",
      "Reservar cita"
    ]
  },
  {
    "slug": "cartagena-en",
    "market": "cartagena",
    "lang": "en",
    "title": "AI software for Cartagena hotels | Ocean Industries",
    "description": "Custom software, bilingual AI receptionists, WhatsApp and CRM integration for Cartagena hotels, tour operators and local businesses.",
    "kick": "Cartagena de Indias / Colombia · Software & AI engineering",
    "h1": "Bilingual AI and software for <em>Cartagena businesses.</em>",
    "lede": "Ocean Industries works with businesses in Cartagena de Indias from its base in Cali, Colombia. We build custom systems for hotels, tourism, restaurants and operations teams; on-site meetings can be arranged as needed. We also offer strategic marketing and audiovisual production to support customer acquisition, communication and growth, connected to commercial workflows.",
    "servicesH": "Solutions by <em>industry.</em>",
    "services": [
      [
        "AI hotel reception",
        "Configure voice reception for booking inquiries, arrivals and service requests, with human escalation and authorized integrations."
      ],
      [
        "WhatsApp and guest workflows",
        "Connect approved guest communications to CRM and team workflows, in English and Spanish."
      ],
      [
        "Inventory and operations software",
        "Manage stock, purchases, projects and documents with access controls."
      ],
      [
        "Digital guest experiences",
        "Build multilingual web portals, QR and NFC entry points and integrations for hospitality."
      ],
      [
        "Strategic marketing and audiovisual production",
        "Content, campaigns and production to strengthen the brand and generate opportunities, connected to measurement and sales follow-up."
      ]
    ],
    "faq": [
      [
        "Do you have a Cartagena office?",
        "We serve Cartagena remotely from Colombia, with in-person meetings by arrangement. We do not claim a local office."
      ],
      [
        "Can the assistant serve international guests?",
        "It can be configured in Spanish and English, subject to the agreed workflow and integrations."
      ],
      [
        "What does implementation cost?",
        "We provide a written scope and quote after discovery."
      ],
      [
        "Does Ocean also offer marketing?",
        "Yes. Strategic marketing, content, campaigns and audiovisual production complement our core software, AI and automation work. Commercial outcomes are not guaranteed."
      ]
    ],
    "worksH": "Try the software.",
    "works": [
      {
        "demo": true,
        "name": "Cartagena hotel voice example",
        "kind": "Demo · Spanish audio",
        "line": "Hear a fictional hotel call; this example is in Spanish.",
        "href": "/?lang=es#llamada",
        "cta": "Hear the example",
        "img": null
      },
      {
        "demo": true,
        "name": "Customer workflow",
        "kind": "Demo · sample data",
        "line": "Explore example business workflows in the LAB.",
        "href": "/en#lab",
        "cta": "Explore LAB",
        "img": null
      }
    ],
    "primary": [
      "tel",
      "Call +1 (202) 828-5095"
    ],
    "secondary": [
      "cal",
      "Book a call"
    ]
  },
  {
    "slug": "washington-dc",
    "market": "washington-dc",
    "lang": "en",
    "title": "Washington, D.C. availability | Ocean Industries",
    "description": "Information about Ocean Industries and project availability in the Washington, D.C. metropolitan area. Local commercial availability is not confirmed.",
    "kick": "Washington, D.C. / DMV · Availability information",
    "h1": "Washington, D.C. <em>project availability.</em>",
    "lede": "Ocean Industries is a software and AI engineering company based in Colombia. Commercial availability for new direct projects in Washington, D.C., Maryland and Virginia is subject to review. No local office or direct local service availability is represented here.",
    "servicesH": "Solutions by <em>industry.</em>",
    "services": [
      [
        "Software engineering capabilities",
        "See Ocean’s general software engineering and AI demonstrations on the main website. Availability for the DMV area is not confirmed."
      ]
    ],
    "faq": [
      [
        "Does Ocean have a Washington, D.C. office?",
        "No local office is claimed."
      ],
      [
        "Are new direct projects available in Washington, D.C.?",
        "Availability is subject to review. This page does not constitute a local offer."
      ]
    ],
    "worksH": "Try the software.",
    "works": [],
    "primary": [
      "home",
      "Explore Ocean"
    ],
    "secondary": [
      "home",
      "Company website"
    ],
    "noindex": true
  }
]

REG.push(...[
  {
    "slug": "agentes-ia",
    "market": "voice",
    "topic": true,
    "lang": "es",
    "title": "Agentes de IA y recepción de voz | Ocean Industries",
    "description": "Agentes de inteligencia artificial para atender llamadas y mensajes, clasificar solicitudes y conectar agenda y CRM con supervisión humana.",
    "kick": "Ocean Industries · Soluciones",
    "h1": "Agentes de IA que <em>conectan la atención.</em>",
    "lede": "Un agente útil no se limita a responder preguntas. Debe comprender solicitudes, consultar datos autorizados, ejecutar acciones permitidas y derivar a una persona cuando corresponda. En Ocean diseñamos ese recorrido alrededor de Faro y las herramientas existentes de cada empresa.",
    "servicesH": "Cómo lo <em>implementamos.</em>",
    "services": [
      [
        "Atención entrante",
        "Define horarios, idiomas, preguntas, respuestas verificadas y criterios de escalamiento."
      ],
      [
        "Agenda y CRM",
        "Consulta disponibilidad autorizada, registra oportunidades y confirma acciones según las reglas acordadas."
      ],
      [
        "Control y calidad",
        "Prueba escenarios reales, revisa errores y costos por conversación y mide las derivaciones."
      ],
      [
        "Implementación",
        "Diagnóstico, configuración, prueba de aceptación y activación gradual con un responsable humano."
      ]
    ],
    "faq": [
      [
        "¿Puede atender en inglés y español?",
        "Sí, la configuración depende de los idiomas y recursos acordados. Las demos muestran ejemplos ficticios."
      ],
      [
        "¿Puede hacer reservas o enviar documentos?",
        "Solo cuando estén conectadas las herramientas necesarias y existan permisos y reglas de confirmación."
      ],
      [
        "¿Cómo se mide el resultado?",
        "Medimos atención, derivaciones, citas confirmadas, errores y costo por interacción. No garantizamos una tasa de conversión."
      ]
    ],
    "worksH": "Explora la solución.",
    "works": [
      {
        "demo": true,
        "name": "Escuchar ejemplo",
        "kind": "Ejemplo / capacidades",
        "line": "Conoce las demostraciones y capacidades disponibles en la web de Ocean.",
        "href": "/#llamada",
        "cta": "Escuchar ejemplo"
      }
    ],
    "primary": [
      "wa",
      "Solicitar diagnóstico"
    ],
    "secondary": [
      "cal",
      "Reservar cita"
    ]
  },
  {
    "slug": "ai-agents",
    "market": "voice",
    "topic": true,
    "lang": "en",
    "title": "AI agents & voice reception | Ocean Industries",
    "description": "Custom AI voice and messaging agents for customer intake, CRM, scheduling and authorized workflows with human escalation.",
    "kick": "Ocean Industries · Solutions",
    "h1": "AI agents that <em>connect customer service.</em>",
    "lede": "A useful agent does more than answer questions. It understands requests, consults authorized data, performs permitted actions and hands off to people when needed. Ocean designs that workflow around Faro and each company's existing tools.",
    "servicesH": "How we <em>implement it.</em>",
    "services": [
      [
        "Inbound service",
        "Define hours, languages, verified answers and escalation rules."
      ],
      [
        "Scheduling and CRM",
        "Consult authorized availability, record opportunities and confirm actions under agreed rules."
      ],
      [
        "Quality and oversight",
        "Test real scenarios and review errors, conversation costs and escalation."
      ],
      [
        "Implementation",
        "Discovery, configuration, acceptance testing and gradual rollout with a human owner."
      ]
    ],
    "faq": [
      [
        "Can it speak English and Spanish?",
        "Yes, subject to configuration and agreed resources. Demos use fictional businesses."
      ],
      [
        "Can it book or send documents?",
        "Only with the required integrations, permissions and confirmation rules."
      ],
      [
        "How is performance measured?",
        "Track answered requests, escalation, confirmed bookings, errors and interaction costs. Conversion is not guaranteed."
      ]
    ],
    "worksH": "Explore the solution.",
    "works": [
      {
        "demo": true,
        "name": "Hear an example",
        "kind": "Example / capabilities",
        "line": "Explore the demos and capabilities on the Ocean website.",
        "href": "/en#llamada",
        "cta": "Hear an example"
      }
    ],
    "primary": [
      "cal",
      "Book discovery"
    ],
    "secondary": [
      "tel",
      "Call Ocean"
    ]
  },
  {
    "slug": "software-empresarial",
    "market": "operations",
    "topic": true,
    "lang": "es",
    "title": "Software empresarial a medida | Ocean Industries",
    "description": "CRM, inventario, proyectos, documentos y automatización empresarial a medida. Sistematiza tu operación con Business OS e integraciones.",
    "kick": "Ocean Industries · Soluciones",
    "h1": "Software para <em>organizar tu empresa.</em>",
    "lede": "Business OS es nuestro enfoque modular de ingeniería de operaciones. Diseñamos sistemas a medida para conectar datos y personas, reducir tareas repetitivas y dar visibilidad a los responsables, sin obligar a reemplazar todas las herramientas existentes.",
    "servicesH": "Cómo lo <em>implementamos.</em>",
    "services": [
      [
        "Inventario y compras",
        "Registra movimientos, documentos y responsables; incorpora OCR con revisión de datos cuando corresponda."
      ],
      [
        "CRM y proyectos",
        "Centraliza oportunidades, tareas, cotizaciones y estados en módulos ajustados al negocio."
      ],
      [
        "Integración y permisos",
        "Evalúa APIs, roles, auditoría, migración y aislamiento de datos antes de implementar."
      ],
      [
        "Entrega por etapas",
        "Define una línea base, prioriza un flujo completo, prueba con usuarios y entrega documentación."
      ]
    ],
    "faq": [
      [
        "¿Debo cambiar mi software actual?",
        "No necesariamente. Primero revisamos qué conservar e integrar."
      ],
      [
        "¿Se vende como un producto terminado?",
        "Business OS es una solución configurable y a medida; los módulos y plazos se acuerdan por escrito."
      ],
      [
        "¿Cuánto cuesta?",
        "Depende de flujos, usuarios, integraciones, seguridad y soporte. Se cotiza después de un diagnóstico."
      ]
    ],
    "worksH": "Explora la solución.",
    "works": [
      {
        "demo": true,
        "name": "Probar el laboratorio",
        "kind": "Ejemplo / capacidades",
        "line": "Conoce las demostraciones y capacidades disponibles en la web de Ocean.",
        "href": "/#lab",
        "cta": "Probar el laboratorio"
      }
    ],
    "primary": [
      "wa",
      "Solicitar diagnóstico"
    ],
    "secondary": [
      "cal",
      "Reservar cita"
    ]
  },
  {
    "slug": "business-software",
    "market": "operations",
    "topic": true,
    "lang": "en",
    "title": "Custom business software | Ocean Industries",
    "description": "Custom operations software for inventory, CRM, projects, documents and workflow automation. Business OS and system integrations.",
    "kick": "Ocean Industries · Solutions",
    "h1": "Software to <em>organize your business.</em>",
    "lede": "Business OS is Ocean's modular approach to operations engineering. We design custom systems that connect data and teams, reduce repetitive work and give managers visibility without requiring a wholesale replacement of existing tools.",
    "servicesH": "How we <em>implement it.</em>",
    "services": [
      [
        "Inventory and purchasing",
        "Track stock movements, documents and owners; add OCR with review where appropriate."
      ],
      [
        "CRM and projects",
        "Connect opportunities, tasks, estimates and statuses in business-specific modules."
      ],
      [
        "Integration and permissions",
        "Assess APIs, roles, audit trails, migration and data isolation before implementation."
      ],
      [
        "Phased delivery",
        "Set a baseline, prioritize a complete workflow, test with users and provide documentation."
      ]
    ],
    "faq": [
      [
        "Must we replace existing software?",
        "Not necessarily. We assess what to keep and integrate first."
      ],
      [
        "Is this an off-the-shelf product?",
        "Business OS is a configurable custom solution; modules and timelines are scoped in writing."
      ],
      [
        "What does it cost?",
        "Scope depends on workflows, users, integrations, security and support. We quote after discovery."
      ]
    ],
    "worksH": "Explore the solution.",
    "works": [
      {
        "demo": true,
        "name": "Explore the LAB",
        "kind": "Example / capabilities",
        "line": "Explore the demos and capabilities on the Ocean website.",
        "href": "/en#lab",
        "cta": "Explore the LAB"
      }
    ],
    "primary": [
      "cal",
      "Book discovery"
    ],
    "secondary": [
      "tel",
      "Call Ocean"
    ]
  },
  {
    "slug": "marketing-crecimiento",
    "market": "growth",
    "topic": true,
    "lang": "es",
    "title": "Marketing estratégico y crecimiento | Ocean Industries",
    "description": "Marketing estratégico, contenido, producción y campañas conectados con CRM, seguimiento comercial y automatización para empresas.",
    "kick": "Ocean Industries · Soluciones",
    "h1": "Crecimiento comercial <em>conectado a tu operación.</em>",
    "lede": "Ocean combina marketing estratégico y producción audiovisual con sistemas de captación, seguimiento y atención. El objetivo es que el esfuerzo comercial sea medible y que cada oportunidad tenga un proceso detrás. La ingeniería y la IA siguen siendo el núcleo de Ocean.",
    "servicesH": "Cómo lo <em>implementamos.</em>",
    "services": [
      [
        "Estrategia y captación",
        "Define públicos, ofertas, canales y objetivos de negocio antes de invertir en pauta."
      ],
      [
        "Producción y contenido",
        "Desarrolla piezas audiovisuales, diseño y experiencias digitales según el alcance aprobado."
      ],
      [
        "Conversión y CRM",
        "Conecta formularios, llamadas y oportunidades al seguimiento comercial con permisos adecuados."
      ],
      [
        "Medición",
        "Distingue gasto publicitario, leads cualificados, citas, ventas atribuidas y rentabilidad."
      ]
    ],
    "faq": [
      [
        "¿También gestionan publicidad y redes?",
        "Sí, según el alcance contratado. La inversión publicitaria y los resultados se acuerdan y evalúan por separado."
      ],
      [
        "¿Garantizan ventas?",
        "No. Establecemos objetivos medibles y revisamos calidad, atribución y rendimiento."
      ],
      [
        "¿Puedo contratar solo marketing?",
        "Sí, sujeto a disponibilidad y alcance; no es obligatorio contratar un desarrollo de software."
      ]
    ],
    "worksH": "Explora la solución.",
    "works": [
      {
        "demo": true,
        "name": "Conocer las soluciones",
        "kind": "Ejemplo / capacidades",
        "line": "Conoce las demostraciones y capacidades disponibles en la web de Ocean.",
        "href": "/#productos",
        "cta": "Conocer las soluciones"
      }
    ],
    "primary": [
      "wa",
      "Solicitar diagnóstico"
    ],
    "secondary": [
      "cal",
      "Reservar cita"
    ]
  },
  {
    "slug": "growth-marketing",
    "market": "growth",
    "topic": true,
    "lang": "en",
    "title": "Strategic marketing & growth | Ocean Industries",
    "description": "Strategic marketing, content and campaigns connected to CRM, customer acquisition, sales follow-up and business automation.",
    "kick": "Ocean Industries · Solutions",
    "h1": "Commercial growth <em>connected to operations.</em>",
    "lede": "Ocean combines strategic marketing and audiovisual production with acquisition, follow-up and customer service systems. The objective is measurable commercial work with a process behind each opportunity. Engineering and AI remain Ocean's core.",
    "servicesH": "How we <em>implement it.</em>",
    "services": [
      [
        "Strategy and acquisition",
        "Define audiences, offers, channels and business goals before buying advertising."
      ],
      [
        "Production and content",
        "Create audiovisual assets, design and digital experiences within the approved scope."
      ],
      [
        "Conversion and CRM",
        "Connect forms, calls and opportunities to authorized sales workflows."
      ],
      [
        "Measurement",
        "Distinguish ad spend, qualified leads, appointments, attributed sales and profitability."
      ]
    ],
    "faq": [
      [
        "Do you manage ads and social media?",
        "Yes, within the contracted scope. Ad budgets and results are evaluated separately."
      ],
      [
        "Do you guarantee sales?",
        "No. We set measurable goals and review quality, attribution and performance."
      ],
      [
        "Can we hire marketing alone?",
        "Yes, subject to availability and scope; a software project is not required."
      ]
    ],
    "worksH": "Explore the solution.",
    "works": [
      {
        "demo": true,
        "name": "Explore our solutions",
        "kind": "Example / capabilities",
        "line": "Explore the demos and capabilities on the Ocean website.",
        "href": "/en#productos",
        "cta": "Explore our solutions"
      }
    ],
    "primary": [
      "cal",
      "Book discovery"
    ],
    "secondary": [
      "tel",
      "Call Ocean"
    ]
  }
])

// Desarrollo web: equivalente de la antigua /servicios/desarrollo-web, que Google ya mostraba (vercel.json la redirige aquí)
REG.push(...[{
  "slug": "desarrollo-web",
  "market": "web",
  "topic": true,
  "lang": "es",
  "title": "Desarrollo web y tiendas en línea | Ocean Industries",
  "description": "Sitios web, tiendas en línea y plataformas rápidas, en varios idiomas, conectadas a WhatsApp, pagos, agenda y CRM, con SEO técnico y para IA.",
  "kick": "Ocean Industries · Soluciones",
  "h1": "Desarrollo web <em>conectado a tu negocio.</em>",
  "lede": "Ocean diseña y desarrolla sitios web, tiendas en línea y plataformas a la medida. Una web útil explica lo que vendes, carga rápido en el celular y lleva cada consulta a un canal que tu equipo sí atiende: WhatsApp, agenda, pagos o CRM. Trabajamos desde Cali, Colombia, en español e inglés.",
  "servicesH": "Qué <em>construimos.</em>",
  "services": [
    [
      "Sitios web de empresa",
      "Páginas claras y rápidas, con un camino directo a la conversación: WhatsApp, agenda o formulario."
    ],
    [
      "Tiendas en línea",
      "Catálogo, pedidos y pagos en línea, o pedido por WhatsApp cuando así vende el negocio. La pasarela se define en el alcance."
    ],
    [
      "Plataformas y portales",
      "Membresías, donaciones, paneles editoriales y portales de clientes, con usuarios y permisos."
    ],
    [
      "SEO técnico y para IA",
      "Estructura, datos estructurados, idiomas y velocidad para que los buscadores y los asistentes de IA entiendan tu sitio."
    ]
  ],
  "faq": [
    [
      "¿Cuánto cuesta una página web?",
      "Depende del número de páginas, los idiomas, la tienda y las integraciones. Entregamos el alcance y la cotización por escrito después de un diagnóstico."
    ],
    [
      "¿Pueden rehacer mi web actual sin perder lo que ya tengo en Google?",
      "Sí. Revisamos las páginas que ya aparecen en buscadores y redirigimos cada dirección antigua a su equivalente. No garantizamos posiciones."
    ],
    [
      "¿Se puede conectar con WhatsApp, pagos o mi CRM?",
      "Sí, previa revisión de las APIs, los permisos y la protección de datos."
    ],
    [
      "¿Incluye SEO?",
      "Incluye la base técnica. El contenido continuo y las campañas se acuerdan aparte."
    ]
  ],
  "worksH": "Trabajos <em>en línea.</em>",
  "works": [
    {
      "id": "naidiko"
    },
    {
      "id": "ethnos"
    },
    {
      "id": "renace"
    }
  ],
  "primary": [
    "wa",
    "Solicitar diagnóstico"
  ],
  "secondary": [
    "cal",
    "Reservar cita"
  ]
},
{
  "slug": "web-development",
  "market": "web",
  "topic": true,
  "lang": "en",
  "title": "Web development & online stores | Ocean Industries",
  "description": "Fast, multilingual websites, online stores and platforms connected to WhatsApp, payments, booking and CRM, with technical and AI-search SEO.",
  "kick": "Ocean Industries · Solutions",
  "h1": "Web development <em>connected to your business.</em>",
  "lede": "Ocean designs and builds custom websites, online stores and platforms. A useful site explains what you sell, loads fast on a phone and sends every inquiry to a channel your team actually answers: WhatsApp, booking, payments or CRM. We work from Cali, Colombia, in English and Spanish.",
  "servicesH": "What we <em>build.</em>",
  "services": [
    [
      "Business websites",
      "Clear, fast pages with a direct path to a conversation: WhatsApp, booking or a form."
    ],
    [
      "Online stores",
      "Catalog, orders and online payments, or ordering on WhatsApp when that is how the business sells. The payment gateway is defined in the scope."
    ],
    [
      "Platforms and portals",
      "Memberships, donations, editorial panels and customer portals, with users and permissions."
    ],
    [
      "Technical and AI-search SEO",
      "Structure, structured data, languages and speed so search engines and AI assistants understand your site."
    ]
  ],
  "faq": [
    [
      "How much does a website cost?",
      "It depends on the number of pages, languages, store features and integrations. We provide a written scope and quote after discovery."
    ],
    [
      "Can you rebuild my site without losing what already ranks?",
      "Yes. We review the pages search engines already show and redirect each old address to its equivalent. Rankings are not guaranteed."
    ],
    [
      "Can it connect to WhatsApp, payments or my CRM?",
      "Yes, after reviewing APIs, permissions and data protection."
    ],
    [
      "Is SEO included?",
      "The technical foundation is included. Ongoing content and campaigns are agreed separately."
    ]
  ],
  "worksH": "Work <em>online.</em>",
  "works": [
    {
      "id": "naidiko"
    },
    {
      "id": "ethnos"
    },
    {
      "id": "renace"
    }
  ],
  "primary": [
    "cal",
    "Book discovery"
  ],
  "secondary": [
    "tel",
    "Call Ocean"
  ]
}])
// casos de uso, forma de trabajo, más preguntas y trabajos de cada solución, y la página de la empresa
REG.splice(0, REG.length, ...ampliar(REG), ...EMPRESA)
const UI = {
  es: { langs: 'Idioma', home: 'Inicio', visit: 'Visitar', channels: 'Hablemos.', other: 'Otros canales', faqH: 'Preguntas', call: 'Llamada o SMS (EE. UU.)', mail: 'Correo', priv: 'Privacidad', sea: 'De lo más alto <em>a lo más profundo.</em>', ai: 'Las capturas son de sitios en línea; las demostraciones usan negocios ficticios y voces generadas con IA.', also: 'OCEAN también en', book: 'Reservar cita', skip: 'Ir al contenido', waMsg: 'Hola OCEAN, vi su página de Cartagena y quiero conversar.' },
  en: { langs: 'Language', home: 'Home', visit: 'Visit', channels: 'Let’s talk.', other: 'Other channels', faqH: 'Questions', call: 'Call or text (US)', mail: 'Email', priv: 'Privacy', sea: 'From the highest <em>to the deepest.</em>', ai: 'Screenshots are of live sites; demos use fictitious businesses and AI-generated voices.', also: 'OCEAN also in', book: 'Book a call', skip: 'Skip to content', waMsg: 'Hi OCEAN, I saw your page and I would like to talk.' },
}
const HOME = { es: '/', en: '/en' }
const REGION_NAME = { miami: 'Miami', 'miami-es': 'Miami', 'washington-dc': 'Washington, D.C.', cartagena: 'Cartagena', 'cartagena-en': 'Cartagena' }
Object.assign(REGION_NAME,{"agentes-ia":"Agentes de IA y recepción de voz","ai-agents":"AI agents & voice reception","software-empresarial":"Software empresarial a medida","business-software":"Custom business software","marketing-crecimiento":"Marketing estratégico y crecimiento","growth-marketing":"Strategic marketing & growth","desarrollo-web":"Desarrollo web y tiendas en línea","web-development":"Web development & online stores"})
for (const r of EMPRESA) REGION_NAME[r.slug] = r.name
const variants=r=>REG.filter(x=>x.market===r.market)
const alternates=r=>variants(r).map(x=>`<link rel="alternate" hreflang="${x.lang}" href="${E.site}/${x.slug}" />`).join('\n    ')

function chHref(kind, lang) {
  return { home: HOME[lang], tel: `tel:${E.phoneUSHref}`, sms: `sms:${E.phoneUSHref}`, cal: E.booking, wa: WA(UI[lang].waMsg), mail: `mailto:${E.email}` }[kind]
}
const ext = (k) => (k === 'cal' || k === 'wa' ? ' target="_blank" rel="noopener"' : '')

function regionPage(r) {
  const u = UI[r.lang]
  const path = `/${r.slug}`
  const works = r.works.map((w) => {
    if (w.demo) return { ...w }
    const o = isla(w.id, r.lang)
    return { name: o.nombre, kind: [o.tipo, o.lugar].filter(Boolean).join(' · '), line: o.linea, href: o.url, cta: `${u.visit} ${o.dominio} ↗`, img: o.img, ext: true }
  })
  const faqLd = { '@type': 'FAQPage', '@id': `${E.site}${path}#faq`, mainEntity: r.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }
  const svcLd = {
    '@type': 'Service',
    '@id': `${E.site}${path}#service`,
    name: r.title.replace(/ \| (?:OCEAN|Ocean Industries)$/, ''),
    provider: { '@id': ORG_ID },
    areaServed: r.topic ? E.areaServed : E.areaServed.filter(x=>r.market==='miami'?['Miami','Florida'].includes(x.name):['Cartagena','Colombia'].includes(x.name)),
    serviceType: r.services.map(([n]) => n),
  }
  const crumbs = { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'OCEAN', item: `${E.site}${HOME[r.lang] === '/' ? '/' : HOME[r.lang]}` }, { '@type': 'ListItem', position: 2, name: REGION_NAME[r.slug], item: `${E.site}${path}` }] }
  const ld = grafo({ lang: r.lang, path, title: r.title, description: r.description, extra: r.noindex ? [crumbs] : r.about ? [faqLd, crumbs] : [svcLd, faqLd, crumbs], type: r.about ? 'AboutPage' : 'WebPage' })
  const others = REG.filter(x=>x.market!==r.market&&!x.noindex&&!x.topic&&x.lang===r.lang).map(x=>`<a href="/${x.slug}">${REGION_NAME[x.slug]}</a>`).join(' · ')
  const topics=REG.filter(x=>x.topic&&!x.about&&!x.noindex&&x.lang===r.lang&&x.market!==r.market).map(x=>`<li><a href="/${x.slug}">${esc(REGION_NAME[x.slug])}</a></li>`).join('')
  const langNav=(r.noindex?`<a href="/?lang=es" hreflang="es" lang="es" data-lang="es">ES</a>`:``)+variants(r).map(x=>`<a href="/${x.slug}" hreflang="${x.lang}" lang="${x.lang}" data-lang="${x.lang}"${x.lang===r.lang?' aria-current="true"':''}>${x.lang.toUpperCase()}</a>`).join('')+`<a href="/zh" hreflang="zh-Hans" lang="zh-Hans" data-lang="zh">中文</a>`
  const chans = [
    ['wa', 'WhatsApp', E.whatsappText],
    ['tel', u.call, E.phoneUSText],
    ['mail', u.mail, E.email],
  ].sort((a, b) => (a[0] === r.primary[0] ? -1 : b[0] === r.primary[0] ? 1 : 0))
  const html = `<!doctype html>
<!-- generado por tools/v17/seo.mjs: no editar a mano -->
<html lang="${r.lang}">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
    <title>${esc(r.title)}</title>
    <meta name="description" content="${esc(r.description)}" />
    <meta name="robots" content="${r.noindex?'noindex, follow':'index, follow, max-image-preview:large, max-snippet:-1'}" />
    <link rel="canonical" href="__SITE_URL__${path}" />
    ${r.noindex?'':alternates(r)}
    <meta name="theme-color" content="#F4F2EC" />
    <meta name="color-scheme" content="light" />
    <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
    <link rel="icon" href="/favicon-32.png" sizes="32x32" type="image/png" />
    <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="OCEAN" />
    <meta property="og:url" content="__SITE_URL__${path}" />
    <meta property="og:title" content="${esc(r.title)}" />
    <meta property="og:description" content="${esc(r.description)}" />
    <meta property="og:image" content="__SITE_URL__/og.jpg" />
    <meta property="og:locale" content="${r.lang === 'en' ? 'en_US' : 'es_CO'}" />
    <meta name="twitter:card" content="summary_large_image" />
    ${ldScript(ld)}
    <script type="module" src="/src/v17/lite.ts"></script>
  </head>
  <body>
    <a class="skip" href="#main">${u.skip}</a>
    <header class="ln-nav">
      <a class="ln-nav__logo" href="${r.lang==='es'?'/?lang=es':HOME[r.lang]}" aria-label="OCEAN, ${u.home}"><!--LOGO:ln-nav__svg--></a>
      <div class="ln-nav__end">
        <nav class="ln-langs" aria-label="${u.langs}">${langNav}</nav>
        <a class="ln-nav__cta" href="${chHref(r.secondary[0], r.lang)}"${ext(r.secondary[0])}>${r.secondary[1]}</a>
      </div>
    </header>
    <main id="main">
      <div class="ln-hero">
        <p class="ln-kick">${r.kick}</p>
        <h1>${r.h1}</h1>
        <p class="ln-lede">${esc(r.lede)}</p>
        <div class="ln-act">
          <a class="btn" href="${chHref(r.primary[0], r.lang)}"${ext(r.primary[0])}>${r.primary[1]} <i aria-hidden="true">→</i></a>
          <a class="link" href="${chHref(r.secondary[0], r.lang)}"${ext(r.secondary[0])}>${r.secondary[1]}</a>
        </div>
      </div>
      <section aria-labelledby="h-svc">
        <h2 id="h-svc">${r.servicesH}</h2>
        <ul class="ln-grid">${r.services.map(([n, d]) => `<li><h3>${esc(n)}</h3><p>${esc(d)}</p></li>`).join('')}</ul>
      </section>
      ${r.uses ? `<section aria-labelledby="h-uses">
        <h2 id="h-uses">${r.usesH}</h2>
        <ul class="ln-grid">${r.uses.map(([n, d]) => `<li><h3>${esc(n)}</h3><p>${esc(d)}</p></li>`).join('')}</ul>
      </section>
      ` : ''}${r.steps ? `<section aria-labelledby="h-steps">
        <h2 id="h-steps">${r.stepsH}</h2>
        <ol class="ln-grid ln-steps">${r.steps.map(([n, d]) => `<li><h3>${esc(n)}</h3><p>${esc(d)}</p></li>`).join('')}</ol>
      </section>
      ` : ''}${works.length?`<section aria-labelledby="h-work">
        <h2 id="h-work">${r.worksH}</h2>
        <ul class="ln-works">${works
          .map(
            (w) =>
              `<li class="ln-work">${w.demo ? `<figure class="ln-fig--demo" aria-hidden="true"><svg viewBox="0 0 320 200"><path d="M24 120H296" stroke="currentColor" stroke-width="1.2" opacity=".35"/><path d="M40 120c8-30 14 22 22 0s12-38 20 0 10 26 18 0 14-44 22 0 10 18 18 0" fill="none" stroke="#1951fc" stroke-width="1.6" stroke-linecap="round"/><path d="M150 120c8-20 12 16 20 0s12-30 20 0 10 20 18 0" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><circle cx="276" cy="120" r="4" fill="#1951fc"/></svg><span>${r.lang === 'en' ? 'Interactive example' : 'Ejemplo interactivo'}</span></figure>` : ''}${w.img ? `<figure><img src="/v17/trabajo/${w.img}-640.webp" srcset="/v17/trabajo/${w.img}-640.webp 640w, /v17/trabajo/${w.img}.webp 1200w" sizes="(max-width: 760px) 92vw, 30vw" width="1200" height="750" alt="${esc((r.lang === 'en' ? 'Home page of ' : 'Portada de ') + w.name)}" loading="lazy" decoding="async" /></figure>` : ''}` +
              `<h3>${esc(w.name)}</h3><p class="k">${esc(w.kind)}</p><p>${esc(w.line)}</p><a href="${esc(w.href)}"${w.ext ? ' target="_blank" rel="noopener"' : ''}>${esc(w.cta)}</a></li>`,
          )
          .join('')}</ul>
      </section>
      `:''}
      ${!r.noindex&&topics?`<section aria-labelledby="h-related"><h2 id="h-related">${r.about?(r.lang==='es'?'Soluciones':'Solutions'):r.lang==='es'?'Soluciones relacionadas':'Related solutions'}</h2><ul class="ln-related">${topics}</ul></section>`:''}
      <section class="ln-faq" aria-labelledby="h-faq">
        <h2 id="h-faq">${u.faqH}</h2>
        ${r.faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('\n        ')}
      </section>
      ${r.noindex?'':`<section aria-labelledby="h-ch">
        <h2 id="h-ch">${u.channels}</h2>
        <ul class="ln-ch">${chans.map(([k, b, s]) => `<li><a href="${chHref(k, r.lang)}"${ext(k)}><b>${b}</b><span>${s}</span></a></li>`).join('')}<li><a href="${E.booking}" target="_blank" rel="noopener"><b>${u.book}</b><span>Cal.com</span></a></li></ul>
      </section>
      `}
    </main>
    <footer class="ln-foot">
      <p class="ln-sea" aria-hidden="true">${u.sea}</p>
      <p>© 2026 ${E.legalName}</p>
      <p>${r.lang==='es'?'Fundada en':'Founded in'} ${E.founded} · ${E.base.city}, Colombia</p>
      ${others?`<p>${u.also} ${others}</p>`:'' }
      ${r.about ? '' : `<p><a href="${r.lang === 'es' ? '/sobre-ocean' : '/about-ocean'}">${r.lang === 'es' ? 'Qué es OCEAN' : 'About OCEAN'}</a></p>`}
      <p><a href="${r.lang==='es'?'/?lang=es':'/en'}#founder-credentials-h">${r.lang==='es'?'Conoce nuestra trayectoria':'Explore our leadership'}</a></p>
      <p><a href="/privacidad">${u.priv}</a></p>
      <p>${u.ai}</p>
      <nav class="ln-langs" aria-label="${u.langs}">${langNav}</nav>
    </footer>
  </body>
</html>
`
  if (r.title.length > 60) throw new Error(`[seo] título largo (${r.title.length}): ${r.title}`)
  if (r.description.length > 165) throw new Error(`[seo] descripción larga (${r.description.length}): ${r.slug}`)
  out(`${r.slug}.html`, html)
}
REG.forEach(regionPage)

// ---------------------------------------------------------------- sitemap y robots
const S = E.site
const alt = ['es', '/'], altEn = ['en', '/en'], altZh = ['zh-Hans', '/zh']
const home = (loc) =>
  `  <url><loc>${S}${loc}</loc><lastmod>${E.updated}</lastmod>` +
  [alt, altEn, altZh, ['x-default', '/']].map(([hl, p]) => `<xhtml:link rel="alternate" hreflang="${hl}" href="${S}${p}"/>`).join('') +
  '</url>'
const plain = (loc) => `  <url><loc>${S}${loc}</loc><lastmod>${E.updated}</lastmod></url>`
out(
  'public/sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${['/', '/en', '/zh'].map(home).join('\n')}
${REG.filter(r=>!r.noindex).map(r=>`  <url><loc>${S}/${r.slug}</loc><lastmod>${E.updated}</lastmod>${variants(r).map(x=>`<xhtml:link rel="alternate" hreflang="${x.lang}" href="${S}/${x.slug}"/>`).join('')}</url>`).join('\n')}
${plain('/privacidad')}
</urlset>
`,
)
out(
  'public/robots.txt',
  `# OCEAN · oceanindustries.com.co
# Buscadores y asistentes de IA son bienvenidos: el resumen para IA está en /llms.txt y el texto completo en /llms-full.txt.
User-agent: *
Allow: /
Disallow: /api/

User-agent: GPTBot
User-agent: OAI-SearchBot
User-agent: ChatGPT-User
User-agent: ClaudeBot
User-agent: Claude-User
User-agent: Claude-SearchBot
User-agent: PerplexityBot
User-agent: Perplexity-User
User-agent: Google-Extended
User-agent: Applebot-Extended
User-agent: Meta-ExternalAgent
User-agent: Amazonbot
User-agent: DuckAssistBot
User-agent: Bingbot
Allow: /
Disallow: /api/

Sitemap: ${S}/sitemap.xml
`,
)

// Public entity facts only; demos are labelled and unapproved work is never exported.
const works=O.islas.filter(o=>o.aprobado==='si'&&o.vivo&&o.url)
const channels=`- WhatsApp: ${E.whatsappHref}\n- US phone: ${E.phoneUSText}\n- Email: ${E.email}\n- Booking: ${E.booking}`
const regions=REG.filter(r=>!r.noindex).map(r=>`- [${r.title}](${S}/${r.slug}): ${r.description}`).join('\n')
const summary=`# Ocean Industries\n\n> ${E.def.en}\n\n> ${E.def.es}\n\n## Company facts\n- Legal name: ${E.legalName} · Brand: ${E.name}\n- Founded: ${E.founded} · Fundada en ${E.founded}\n- Base: ${E.base.city}, Colombia\n- Languages: Spanish and English\n- Disambiguation: ${E.disambiguation.en}\n- Para no confundirla: ${E.disambiguation.es}\n\n## Regional pages and solution guides\n${regions}\n\n## Products and services\n${E.services.en.map(([n,d])=>'- '+n+': '+d).join('\n')}\n\n## Founder and leadership\n- ${E.founder} (Juan Cuero), founder and CEO. [Executive profile in English](${S}/en#founder-credentials-h) · [Trayectoria en español](${S}/#founder-credentials-h) · [中文](${S}/zh#founder-credentials-h).\n\n## Demonstrations\n- [Faro voice demo](${S}/en#llamada) — fictional business and sample data.\n- [Ocean LAB](${S}/en#lab) — interactive examples.\n- [Ocean Gadget](${S}/en#innovacion) — prototype, not a shipping hardware offer.\n\n## Contact\n${channels}\n- [Consultation and quote request](${S}/en#contacto) — choose a service, request a scoped proposal or book a demo. Pricing is not automatically quoted.\n\n## Further information\n- [Full company profile](${S}/llms-full.txt)\n`
out('public/llms.txt',summary)
out('public/llms-full.txt',summary+`\n## Spanish services\n${E.services.es.map(([n,d])=>'- '+n+': '+d).join('\n')}\n\n## Questions by market and solution\n${REG.filter(r=>!r.noindex).map(r=>'### '+r.title+'\n'+r.faq.map(([q,a])=>q+'\n'+a).join('\n\n')).join('\n\n')}\n\n## Published portfolio examples\n${works.map(o=>'- ['+o.nombre+']('+o.url+'): '+o.tipo+'. '+o.linea+' '+o.ficha).join('\n')}\n\nThese are approved project descriptions, not independently verified commercial outcomes.\n\n## Scope\nNo physical office is claimed in Miami or Cartagena. Prices and integration availability are confirmed in writing. Demos are not client testimonials or measured outcomes.\n`)
