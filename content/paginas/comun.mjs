/**
 * Lo que comparten las páginas internas: las fuentes externas y los titulares que se repiten.
 *
 * Una cifra o una norma de afuera solo entra con su fuente y con la fecha en que se revisó (REVISADO). Al revisarlas de
 * nuevo se cambia la fecha aquí. Nada de esto es asesoría legal y la página lo dice.
 */
export const REVISADO = '2026-12-24'

export const FUENTE = {
  meta: ['Meta for Developers', 'https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing/non-template-messages'],
  techcrunch: ['TechCrunch', 'https://techcrunch.com/2025/10/18/whatssapp-changes-its-terms-to-bar-general-purpose-chatbots-from-its-platform'],
  sic: ['Superintendencia de Industria y Comercio', 'https://sedeelectronica.sic.gov.co/sites/default/files/normativa/Circular%20Externa%20No.%20002%20del%2021%20de%20agosto%20de%202024.pdf'],
  censo: ['US Census Bureau', 'https://www.census.gov/quickfacts/miamidadecountyflorida'],
  florida: ['Florida Senate, s. 934.03', 'https://www.flsenate.gov/Laws/Statutes/2026/934.03'],
  fcc: ['Federal Communications Commission', 'https://www.fcc.gov/document/fcc-makes-ai-generated-voices-robocalls-illegal'],
  universal: ['El Universal, con datos de Corpoturismo', 'https://www.eluniversal.com.co/economica/2026/03/16/los-cinco-paises-que-mas-turistas-le-generaron-a-cartagena-durante-2025/'],
  google: ['Google Search Central', 'https://developers.google.com/search/docs/fundamentals/ai-optimization-guide'],
  openai: ['OpenAI Developers', 'https://developers.openai.com/api/docs/bots'],
  ley1581: ['Ley 1581 de 2012, Función Pública', 'https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=49981'],
  ley2300: ['Ley 2300 de 2023, Función Pública', 'https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=213990'],
  permisoWA: ['Meta for Developers', 'https://developers.facebook.com/documentation/business-messaging/whatsapp/getting-opt-in'],
  licenciaFL: ['Florida Senate, s. 489.119', 'https://www.flsenate.gov/Laws/Statutes/2026/489.119'],
  saludFL: ['Florida Senate, s. 408.051', 'https://www.flsenate.gov/Laws/Statutes/2024/408.051'],
  llamadasFL: ['Florida Senate, s. 501.616', 'https://www.flsenate.gov/Laws/Statutes/2026/501.616'],
  perfilGoogle: ['Google Business Profile', 'https://support.google.com/business/answer/9157481'],
  g2: ['G2, 2026 Buyer Behavior Report', 'https://company.g2.com/news/buyer-behavior-2026'],
  irs: ['Internal Revenue Service', 'https://www.irs.gov/pub/irs-pdf/iw8.pdf'],
  ftc: ['Federal Trade Commission', 'https://www.ftc.gov/news-events/news/press-releases/2024/08/federal-trade-commission-announces-final-rule-banning-fake-reviews-testimonials'],
}

export const NOTA = {
  es: 'Información general, revisada el 24 de diciembre de 2026. No es asesoría legal.',
  en: 'General information, reviewed on December 24, 2026. It is not legal advice.',
}

/** las páginas por tipo de negocio se revisaron un día después (`revisado` en cada una) */
export const REVISADO_SECTORES = '2026-12-25'
export const NOTA_SECTORES = {
  es: 'Información general, revisada el 25 de diciembre de 2026. No es asesoría legal.',
  en: 'General information, reviewed on December 25, 2026. It is not legal advice.',
}

/** las de empresas medianas y grandes, y la de cómo trabajamos */
export const REVISADO_EMPRESAS = '2026-12-27'
export const NOTA_EMPRESAS = {
  es: 'Información general, revisada el 27 de diciembre de 2026. No es asesoría legal ni tributaria.',
  en: 'General information, reviewed on December 27, 2026. It is not legal or tax advice.',
}

/** titulares que se repiten: la segunda voz va en <em> */
export const H = {
  es: {
    incluye: 'Qué <em>incluye.</em>', usos: 'Para qué <em>se usa.</em>', pasos: 'Cómo <em>trabajamos.</em>',
    precio: 'Qué cambia <em>el precio.</em>', saber: 'Lo que conviene <em>saber.</em>', trabajos: 'Trabajos <em>en línea.</em>',
  },
  en: {
    incluye: 'What it <em>includes.</em>', usos: 'Where it <em>helps.</em>', pasos: 'How we <em>work.</em>',
    precio: 'What changes <em>the price.</em>', saber: 'What to <em>know.</em>', trabajos: 'Work <em>online.</em>',
  },
}

/** WhatsApp cobra las respuestas: se dice igual en todas las páginas que lo necesitan */
export const WHATSAPP_COBRA = {
  es: ['WhatsApp cobra las respuestas', 'Desde el 1 de octubre de 2026, Meta cobra cada mensaje de servicio que una empresa envía por la plataforma de WhatsApp Business, también cuando lo escribe una IA. La tarifa cambia según el país.', FUENTE.meta],
  en: ['WhatsApp charges for replies', 'Since October 1, 2026, Meta charges for every service message a company sends through the WhatsApp Business Platform, including the ones an AI writes. The rate changes by country.', FUENTE.meta],
}
export const DATOS_COLOMBIA = {
  es: ['La ley de datos también cubre a la IA', 'En Colombia, la Circular Externa 002 de 2024 de la SIC pide que el uso de datos personales en sistemas de IA sea idóneo, necesario, razonable y proporcional.', FUENTE.sic],
  en: ['Data law covers AI as well', 'In Colombia, External Circular 002 of 2024 requires the use of personal data in AI systems to be suitable, necessary, reasonable and proportionate.', FUENTE.sic],
}
export const GRABAR_FLORIDA = {
  es: ['Grabar exige el permiso de todos', 'En Florida es legal grabar una llamada cuando todas las partes lo han aceptado antes. El agente tiene que avisarlo al comenzar.', FUENTE.florida],
  en: ['Recording needs everyone’s consent', 'In Florida it is lawful to record a call when all parties have given prior consent. The agent has to say so at the start.', FUENTE.florida],
}
export const FCC_SALIENTES = {
  es: ['Llamar con voz de IA pide consentimiento', 'En Estados Unidos, la FCC trata las voces generadas con IA como voces artificiales: para llamar a alguien con una hace falta su permiso previo. La regla cubre las llamadas que haces, no las que contestas.', FUENTE.fcc],
  en: ['AI calls you place need consent', 'In the US, the FCC treats AI-generated voices as artificial voices, so calling someone with one requires their prior consent. The rule covers the calls you place, not the ones you answer.', FUENTE.fcc],
}
