/**
 * Las tres demostraciones de producto de 2027 y cómo se identifica cada sector. Es el único lugar donde se cambian.
 *
 * DEMOS es la dirección pública de cada demo, o `null` mientras no esté aprobada para publicarse:
 *   - con `null`, el botón principal de la página dice «Pedir la demostración» y abre WhatsApp con la palabra de origen;
 *   - con la dirección (https, sin parámetros), el botón la abre en otra pestaña con `?origen=<ORIGEN>&idioma=<es|en>`.
 * Las demos llevan `noindex`: no van en el mapa del sitio ni en llms.txt.
 */
export const DEMOS = { clinicas: null, hoteles: null, inmobiliarias: null }

/**
 * Los nombres con que viaja cada sector: en WhatsApp, en la agenda, en /api/lead, en la medición y dentro de la demo.
 * Son los mismos que usa la base común de las demos (`Sector` en ocean-productos/base/nucleo/tipos.ts). Si cambian allá, cambian aquí.
 */
export const IDENTIDAD = {
  clinicas: { sector: 'estetica', producto: 'beauty', origen: 'AGENDA' },
  hoteles: { sector: 'hoteleria', producto: 'hospitality', origen: 'HOTEL' },
  inmobiliarias: { sector: 'inmobiliario', producto: 'real-estate', origen: 'PROYECTO' },
}

/**
 * Los cinco pasos que se miden, del primer vistazo a la reunión (docs/v21/MEDICION.md). Quien reserva en el hotel ficticio está probando
 * la demo: `demo_complete` nunca es una solicitud. Solicitud es `generate_lead`, y solo sale cuando el formulario se entregó.
 */
export const EMBUDO = {
  visita: 'page_view', // la web, al abrir la página
  demo: 'demo_open', // la web, al abrir la demo
  completada: 'demo_complete', // la demo, cuando se conecte
  solicitud: 'generate_lead', // la web, con el formulario entregado
  reunion: 'meeting_confirmed', // el calendario o el CRM, cuando la reunión queda confirmada
}

/** lo que dice cada botón y cada mensaje: [con la demo publicada, el mensaje para pedirla, el mensaje para hablar, el asunto del correo] */
export const TEXTOS = {
  clinicas: {
    es: ['Ver demo de agenda', 'Hola OCEAN, tengo una clínica estética y quiero ver la demostración de la agenda.', 'Hola OCEAN, tengo una clínica estética y quiero hablar de la agenda y el asistente de WhatsApp.', 'agenda para mi clínica'],
    en: ['See the calendar demo', 'Hi OCEAN, I run an aesthetic clinic and I’d like to see the calendar demo.', 'Hi OCEAN, I run an aesthetic clinic and I’d like to talk about booking and the AI assistant.', 'booking for my clinic'],
  },
  hoteles: {
    es: ['Probar la reserva', 'Hola OCEAN, tengo un hotel y quiero ver la demostración de reservas.', 'Hola OCEAN, tengo un hotel y quiero hablar del sitio de reservas y el panel de recepción.', 'reservas para mi hotel'],
    en: ['Try the booking', 'Hi OCEAN, I run a hotel and I’d like to see the booking demo.', 'Hi OCEAN, I run a hotel and I’d like to talk about a booking site and front desk panel.', 'a booking site for my hotel'],
  },
  inmobiliarias: {
    es: ['Explorar el proyecto', 'Hola OCEAN, vendo inmuebles y quiero ver la demostración del catálogo.', 'Hola OCEAN, vendo inmuebles y quiero hablar del catálogo de unidades y las visitas.', 'catálogo para mi proyecto'],
    en: ['Explore the project', 'Hi OCEAN, I sell real estate and I’d like to see the unit catalog demo.', 'Hi OCEAN, I sell real estate and I’d like to talk about a unit catalog and tours.', 'a unit catalog for my project'],
  },
}
export const PEDIR = { es: 'Pedir la demostración', en: 'Request the demo' }
export const HABLAR = { es: 'Hablar con OCEAN', en: 'Talk to OCEAN' }
