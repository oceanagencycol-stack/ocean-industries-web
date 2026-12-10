/**
 * OCEAN v17 · «Demo, no promesas» — constantes del sitio. UNA sola fuente para lo que cambia sin tocar el diseño.
 * Dueño: P0 (fundación). Plan: docs/v17/PLAN.md.
 *
 * Formato del contenido (todos los archivos de content/v17/):
 *   - Cada módulo exporta por defecto { es: {...}, en: {...} } (salvo este, que exporta constantes).
 *   - En los textos, *así* = acento en Instrument Serif itálica (<em class="ac">). Solo uno por titular.
 *   - Marcadores que reemplaza el build: {frontdesk} {businessos} {gadget} {gadgetModelo} {growth} {lab}
 *     {usTelTxt} {whatsappTxt} {año} {min}. Las claves que terminan en «Min» llevan {min} y solo se usan cuando
 *     AGENDA.minutos tiene valor (si es null, el build usa la clave sin «Min»).
 *   - Nadie reescribe el texto a mano en el HTML: se cambia aquí y el build lo pone en las páginas.
 */

export const SITE_URL = 'https://www.oceanindustries.com.co'
export const ACTUALIZADO = '2026-12-10'

/**
 * Nombres de producto. Cambiar un nombre aquí lo cambia en toda la web (barra, títulos, textos, datos estructurados).
 * El nombre del producto principal puede cambiar (PLAN §12): el diseño no depende de su largo ni de sus letras, y
 * las URL no lo llevan.
 */
export const PRODUCTO = {
  frontdesk: 'AI FrontDesk',
  businessos: 'Business OS',
  gadget: 'OCEAN Gadget',
  gadgetModelo: 'OG-001',
  growth: 'Growth Studio',
  lab: 'OCEAN LAB',
}

/** Contacto público (vigente en la web desde nov-2026). */
export const CONTACTO = {
  whatsapp: '573138721665',
  whatsappTxt: '+57 313 872 1665',
  usTel: '+12028285095',
  usTelTxt: '+1 (202) 828-5095',
  instagram: 'https://www.instagram.com/oceanind.co/',
  instagramTxt: '@oceanind.co',
  perfilGoogle: 'https://share.google/Vqaeb84X8b2NTu0QD',
  /** Juan decide si se publica un correo. Mientras sea null, la web no muestra correo. */
  correo: null,
}

/**
 * La agenda (Cal.com). Hoy apunta al evento vigente. Cuando Juan cree el evento de demostración de 15 minutos:
 * cambiar `url` y `enlace` por los del evento nuevo y poner `minutos: 15` (el texto pasa a decir «de 15 minutos»).
 * `campos`: identificadores de las preguntas del evento (Cal.com → Avanzado → Preguntas). Si existen, el formulario
 * de la web las precarga; si no existen, Cal.com las ignora y la reserva funciona igual (las respuestas van en notas).
 */
export const AGENDA = {
  url: 'https://cal.com/ocean-industries-2e5al7/agenda-demo-gratuita',
  enlace: 'ocean-industries-2e5al7/agenda-demo-gratuita',
  embedJs: 'https://app.cal.com/embed/embed.js',
  origen: 'https://app.cal.com',
  minutos: null,
  campos: { empresa: 'empresa', cargo: 'cargo', problema: 'problema', horizonte: 'horizonte' },
}

/**
 * Demo EN VIVO (paquete P6; agentes definidos en docs/v17/AGENTE.md).
 * - navegador: el visitante habla con el asistente de un negocio ficticio y la página enciende la clasificación, el
 *   registro, la cita y el resumen con herramientas de cliente (solo cambian la pantalla; no se confía en ellas).
 *   Autenticación: agentes privados; la página pide un token de conversación a GET /api/voz-token (función de Vercel con
 *   ELEVENLABS_API_KEY, límite por IP y tope diario). La llave nunca llega al frontend. Se enciende SOLO si el build tiene OCEAN_DEMO_VIVO=1 (variable de
 *   Vercel: en Preview sí; en Production cuando Juan lo apruebe, porque cada minuto gasta créditos) y el escenario
 *   tiene agente. Sin eso, la señal muestra solo la llamada grabada.
 * - telefono: cuando una línea de OCEAN atienda con el asistente de demostración, poner el número: aparece
 *   «Llama y pruébalo». Mientras sea null, no aparece.
 */
export const DEMO_EN_VIVO = {
  navegador: {
    // escenario → agent_id de ElevenLabs (los pone el despacho al crear los agentes)
    agentes: { 'cartagena-hotel': null, 'miami-hvac-en': null, 'miami-hvac-es': null },
    auth: 'token', // 'token' (producción) | 'publico' (agente con lista de dominios, solo para pruebas en vista previa)
    tokenEndpoint: '/api/voz-token',
    maxSegundos: 150,
    porNavegadorPorDia: 3,
    sdk: '@elevenlabs/client@1.27.0',
  },
  telefono: { tel: null, telTxt: null },
}

/**
 * Medios generados (docs/v17/MEDIOS.md). null = todavía no llega: la página usa su versión sin foto o sin video.
 * Las fotos son ilustrativas y lo dicen; los videos son bucles mudos que entran perezosos y solo en vista.
 */
export const MEDIOS = {
  fotos: {
    hotel: null, // F1 → '/v17/img/hotel-cartagena' (+ -640/-1280/-1920 .avif/.webp)
    van: null, // F2 → '/v17/img/van-miami'
    bodega: null, // F3 → '/v17/img/bodega'
  },
  bucles: {
    hotel: null, // L1 → '/v17/loop/hotel-cartagena-720.mp4' (póster: la foto F1)
    bodega: null, // L2 → '/v17/loop/bodega-720.mp4' (póster: la foto F3)
  },
}

/**
 * Captura de solicitudes en el CRM: la web hace POST a /api/lead; la función reenvía al webhook de LEAD_WEBHOOK_URL
 * (variable de entorno de Vercel que pone Juan). Sin la variable, la web funciona igual (agenda y WhatsApp).
 */
export const LEAD = { endpoint: '/api/lead' }

/** El fundador. Sin foto hasta que Juan entregue una real: nunca se genera su cara ni su voz. */
export const FUNDADOR = {
  nombre: 'Juan Cuero',
  cargo: 'Founder & CEO, OCEAN Industries',
  lema: 'Building business software, AI systems & intelligent devices.',
  /** ruta a la foto real cuando exista, p. ej. '/v17/juan/juan-cuero.avif' */
  foto: null,
  /** [{ red: 'LinkedIn', url: '...' }] cuando Juan confirme sus perfiles */
  enlaces: [],
}

/** Qué se muestra en «En el laboratorio». METIQ: pendiente de confirmación de Juan (PLAN §13). */
export const MOSTRAR = { metiq: true, growthLista: true }

export const METIQ_URL = 'https://www.metiq.co/'

/** Idiomas del sitio (el portugués sale en la v17). */
export const IDIOMAS = ['es', 'en']

/** Rutas por página e idioma. Las URL no llevan nombres de producto (pueden cambiar de nombre). */
export const RUTAS = {
  home: { es: '/', en: '/en' },
  frontdesk: { es: '/recepcionista-ia', en: '/en/ai-receptionist' },
  businessos: { es: '/software-a-la-medida', en: '/en/custom-software' },
  lab: { es: '/lab', en: '/en/lab' },
  pagos: { es: '/pagos', en: '/en/payments' },
  privacidad: { es: '/privacidad', en: '/privacidad' },
}

/** Escenario de la señal por página (ver content/v17/escenarios.mjs). El primero es el que suena por defecto. */
export const ESCENARIOS_POR_PAGINA = {
  'home:es': ['cartagena-hotel', 'miami-hvac-es'],
  'home:en': ['miami-hvac-en'],
  'frontdesk:es': ['cartagena-hotel', 'miami-hvac-es'],
  'frontdesk:en': ['miami-hvac-en'],
  'businessos:es': ['bos-cartagena'],
  'businessos:en': ['bos-miami'],
}

/** Atajos para enlaces de correo y anuncios: ?demo=<valor> elige el escenario al cargar (sin JS: el primero). */
export const DEMO_PARAM = { miami: 'miami-hvac-es', cartagena: 'cartagena-hotel' }

/**
 * Redirecciones (vercel.json). 301 para lo que sale para siempre; 302 para /trabajo, que puede volver cuando haya
 * casos autorizados (PLAN §5).
 */
export const REDIRECCIONES = [
  { de: '/servicios', a: '/', permanente: true },
  { de: '/servicios/agentes-de-ia', a: '/recepcionista-ia', permanente: true },
  { de: '/servicios/desarrollo-de-software-a-la-medida', a: '/software-a-la-medida', permanente: true },
  { de: '/servicios/automatizacion-de-procesos', a: '/software-a-la-medida', permanente: true },
  { de: '/servicios/desarrollo-web', a: '/', permanente: true },
  { de: '/servicios/contenido-y-pauta', a: '/', permanente: true },
  { de: '/trabajo', a: '/', permanente: false },
]

/** Medición: GA4 solo en el dominio real (ni vistas previas, ni local, ni ?qa). */
export const GA4 = 'G-X204J5B0PQ'
