/**
 * La plantilla de las páginas internas: soluciones, ciudades, proyectos, la guía y la empresa. El contenido vive en
 * content/paginas/ (un archivo por tema, español e inglés); aquí se decide cómo se ve y en qué orden: una portada con
 * imagen real, los datos de un vistazo, lo que incluye, para qué se usa, cómo se trabaja, qué cambia el precio, los
 * trabajos, las demostraciones, las preguntas y el formulario corto. Los bloques nuevos están en ./bloques.mjs.
 */
import { sello } from '../v19/sello.mjs'
import { E } from '../v17/entidad.mjs'
import { demostracion, fuentes, imagenesDeProducto, problema, recorrido, vistaDeProducto } from '../v21/bloques.mjs'
import { enlacesDe } from '../v21/enlaces.mjs'
import { clipHtml } from '../../src/pilotos/c/build/obras.ts'
import { casa, casos, ciudades, datos, elegir, fundador, guia, llamada, migas, perfiles, precio, saber, sectores, tabla, tarjetas, TX } from './bloques.mjs'
import { barra, cabeza, deLaCasa, dock, enlace, esc, fechaLarga, ICONO, pie, U, wa } from './cascara.mjs'

const T = {
  es: {
    demoH: 'Pruébalo <em>ahora.</em>', demoP: 'Son nuestras herramientas con datos de ejemplo. Se usan aquí mismo, sin registrarte.', demoK: 'Demostración · datos de ejemplo',
    faqH: 'Preguntas <em>frecuentes.</em>', relH: 'Soluciones <em>relacionadas.</em>', relAbout: 'Nuestras <em>soluciones.</em>', relNegocio: 'Para otros <em>negocios.</em>', visitar: 'Visitar', todosProy: 'Ver los proyectos en detalle',
    chH: 'Cuéntanos <em>tu caso.</em>', chP: 'Dinos qué necesitas y te respondemos por el canal que nos dejes.', directo: 'O escríbenos directo',
    problema: '¿Qué quieres resolver?', empresa: 'Empresa', contacto: 'WhatsApp o correo', contactoPh: '300 000 0000 o ana@empresa.com', empresaPh: 'Nombre de tu empresa', ayuda: 'Por aquí te respondemos.',
    enviar: 'Enviar', priv: 'Usamos estas respuestas para atender tu solicitud.', privA: 'Política de privacidad', trampa: 'Deja este campo vacío',
    listo: 'Recibido.', listoP: 'Revisamos lo que necesitas y te respondemos por el canal que nos dejaste.', agenda: 'Agendar una llamada', portada: 'Portada de ', captura: 'Captura de la demostración: ',
  },
  en: {
    demoH: 'Try it <em>now.</em>', demoP: 'These are our own tools with sample data. Use them right here, no sign-up.', demoK: 'Demo · sample data',
    faqH: 'Common <em>questions.</em>', relH: 'Related <em>solutions.</em>', relAbout: 'Our <em>solutions.</em>', relNegocio: 'For other <em>businesses.</em>', visitar: 'Visit', todosProy: 'See the projects in detail',
    chH: 'Tell us <em>your case.</em>', chP: 'Tell us what you need and we’ll reply on the channel you leave us.', directo: 'Or reach us directly',
    problema: 'What do you want to solve?', empresa: 'Company', contacto: 'Phone, WhatsApp or email', contactoPh: '305 555 0100 or ana@mail.com', empresaPh: 'Your company name', ayuda: 'This is where we’ll reply.',
    enviar: 'Send', priv: 'We use these answers to handle your request.', privA: 'Privacy policy', trampa: 'Leave this field empty',
    listo: 'Received.', listoP: 'We’ll review what you need and reply on the channel you left us.', agenda: 'Book a call', portada: 'Home page of ', captura: 'Screenshot of the demo: ',
  },
}

/** qué problema se sugiere en el formulario, qué solución queda marcada en el CRM y el mensaje de WhatsApp de cada página */
const TEMA = {
  voice: { servicio: 'ai', ej: { es: 'Ej.: de noche nadie contesta las reservas', en: 'E.g., nobody answers bookings at night' }, wa: { es: 'Hola OCEAN, vi la página de agentes de IA y quiero conversar.', en: 'Hi OCEAN, I saw the AI agents page and I would like to talk.' } },
  operations: { servicio: 'software', ej: { es: 'Ej.: el inventario vive en tres hojas de cálculo', en: 'E.g., our inventory lives in three spreadsheets' }, wa: { es: 'PROCESO. Hola OCEAN, vi la página de software empresarial y quiero conversar.', en: 'Hi OCEAN, I saw the business software page and I would like to talk.' } },
  web: { servicio: 'web', ej: { es: 'Ej.: quiero vender en línea y recibir pedidos por WhatsApp', en: 'E.g., I want to sell online and get orders on WhatsApp' }, wa: { es: 'Hola OCEAN, vi la página de desarrollo web y quiero conversar.', en: 'Hi OCEAN, I saw the web development page and I would like to talk.' } },
  growth: { servicio: 'growth', ej: { es: 'Ej.: tenemos anuncios, pero no sabemos qué ventas traen', en: 'E.g., we run ads but don’t know which sales they bring' }, wa: { es: 'Hola OCEAN, vi la página de marketing y quiero conversar.', en: 'Hi OCEAN, I saw the marketing page and I would like to talk.' } },
  company: { servicio: 'explore', ej: { es: 'Ej.: de noche nadie contesta las reservas', en: 'E.g., nobody answers bookings at night' }, wa: { es: 'Hola OCEAN, conocí la empresa en la web y quiero conversar.', en: 'Hi OCEAN, I read about the company and I would like to talk.' } },
  miami: { servicio: 'explore', ej: { es: 'Ej.: perdemos llamadas mientras el equipo está en la calle', en: 'E.g., we miss calls while the crew is out on jobs' }, wa: { es: 'Hola OCEAN, vi su página de Miami y quiero conversar.', en: 'Hi OCEAN, I saw your Miami page and I would like to talk.' } },
  cartagena: { servicio: 'explore', ej: { es: 'Ej.: de noche nadie contesta las reservas', en: 'E.g., nobody answers bookings at night' }, wa: { es: 'Hola OCEAN, vi su página de Cartagena y quiero conversar.', en: 'Hi OCEAN, I saw your Cartagena page and I would like to talk.' } },
  cali: { servicio: 'explore', ej: { es: 'Ej.: los pedidos llegan por WhatsApp y nadie los registra', en: '' }, wa: { es: 'Hola OCEAN, vi su página de Cali y quiero conversar.', en: '' } },
  index: { servicio: 'explore', ej: { es: 'Ej.: el inventario vive en tres hojas de cálculo', en: 'E.g., our inventory lives in three spreadsheets' }, wa: { es: 'Hola OCEAN, vi sus soluciones y quiero contarles mi caso.', en: 'Hi OCEAN, I saw your solutions and I would like to tell you my case.' } },
  projects: { servicio: 'explore', ej: { es: 'Ej.: quiero una tienda como la de Naidikó para mi negocio', en: 'E.g., I want a store like Naidikó’s for my business' }, wa: { es: 'Hola OCEAN, vi sus proyectos y quiero algo así.', en: 'Hi OCEAN, I saw your projects and I would like something similar.' } },
  guide: { servicio: 'ai', ej: { es: 'Ej.: nuestro agente se inventa los precios', en: 'E.g., our agent makes up prices' }, wa: { es: 'Hola OCEAN, leí la guía de pruebas y quiero que revisen mi agente.', en: 'Hi OCEAN, I read the checklist and I would like you to review my agent.' } },
}
// por tipo de negocio: el mensaje empieza por la palabra con que el equipo reconoce el caso. Los de clínicas, hoteles e inmobiliarias están
// en content/paginas/demos.mjs, junto a su demo
Object.assign(TEMA, {
  clinicas: { servicio: 'ai', ej: { es: 'Ej.: nos escriben de noche y nadie alcanza a dar la cita', en: 'E.g., people write at night and nobody books them' } },
  contratistas: { servicio: 'web', ej: { es: 'Ej.: mi web no trae llamadas', en: 'E.g., my website does not bring calls' }, wa: { es: 'LOCAL. Hola OCEAN, soy contratista y quiero que revisen mi web.', en: 'LOCAL. Hi OCEAN, I am a contractor and I would like a website review.' } },
  cotizaciones: { servicio: 'automation', ej: { es: 'Ej.: enviamos cotizaciones y nadie les hace seguimiento', en: 'E.g., we send quotes and nobody follows up' }, wa: { es: 'SEGUIMIENTO. Hola OCEAN, queremos ordenar el seguimiento de nuestras cotizaciones.', en: 'Hi OCEAN, we would like to organize our quote follow-up.' } },
})
Object.assign(TEMA, {
  empresas: { servicio: 'software', ej: { es: 'Ej.: cada sede lleva su propio inventario y los números no cuadran', en: 'E.g., each location keeps its own stock sheet and the numbers never match' }, wa: { es: 'PROCESO. Hola OCEAN, tenemos una empresa con varias áreas y queremos revisar un proceso.', en: 'PROCESS. Hi OCEAN, we run a company with several teams and want to review a process.' } },
  proceso: { servicio: 'explore', ej: { es: 'Ej.: necesitamos conectar ventas, bodega y contabilidad', en: 'E.g., we need to connect sales, warehouse and accounting' }, wa: { es: 'Hola OCEAN, leí cómo trabajan y quiero hablar de un proyecto.', en: 'Hi OCEAN, I read how you work and I would like to discuss a project.' } },
})
TEMA['washington-dc'] = { servicio: 'explore', ej: TEMA.voice.ej, wa: { es: 'Hola OCEAN, quiero conversar.', en: 'Hi OCEAN, I would like to talk.' } }

/** las demostraciones del LAB: [nombre, qué se hace, el botón] y su ancla en la portada */
const DEMO = {
  es: {
    llamada: ['Recepción de voz', 'Escucha a Faro atender una llamada de ejemplo.', 'Escuchar la llamada'],
    wa: ['Agente de WhatsApp', 'Escríbele al asistente de un hotel ficticio y mira cómo responde.', 'Probar el chat'],
    crm: ['CRM', 'Pasa una tarjeta a «Ganado» y mira lo que se hace solo.', 'Probar el CRM'],
    quote: ['Cotizador', 'Cambia el trabajo y las medidas: el total se recalcula.', 'Probar el cotizador'],
    doc: ['Documentos', 'Escribe unos datos y la propuesta se arma sola.', 'Armar un documento'],
    flow: ['Automatización', 'Un pedido entra, se registra y se agenda paso a paso.', 'Ver el flujo'],
  },
  en: {
    llamada: ['Voice reception', 'Hear Faro handle a sample call.', 'Hear the call'],
    wa: ['WhatsApp agent', 'Message a fictional hotel’s assistant and see how it replies.', 'Try the chat'],
    crm: ['CRM', 'Move a card to “Won” and see what happens on its own.', 'Try the CRM'],
    quote: ['Quoter', 'Change the job and the measurements: the total recalculates.', 'Try the quoter'],
    doc: ['Documents', 'Type a few details and the proposal builds itself.', 'Build a document'],
    flow: ['Automation', 'A request arrives, is logged and gets scheduled step by step.', 'See the workflow'],
  },
}
// la llamada ya suena dentro de las páginas de agentes, Miami y Cartagena: allí las demostraciones son las otras
const DEMOS = { voice: ['wa', 'flow', 'crm'], operations: ['crm', 'quote', 'doc'], growth: ['crm', 'flow'], miami: ['quote', 'crm', 'flow'], cartagena: ['wa', 'flow', 'crm'], cali: ['wa', 'crm', 'quote'], contratistas: ['quote', 'crm', 'flow'], cotizaciones: ['quote', 'crm', 'flow'], empresas: ['crm', 'flow', 'doc'], index: ['llamada', 'wa', 'quote'], projects: ['wa', 'quote', 'doc'] }
const ancla = (d) => (d === 'llamada' ? '#llamada' : `#demo-${d}`)

const FOTO = {
  telefono: { es: 'Un teléfono a media agua muestra una llamada que Faro está contestando.', en: 'A phone standing in water shows a call that Faro is answering.' },
  portatil: { es: 'Un portátil sobre el agua muestra Business OS con clientes, ventas e inventario de ejemplo.', en: 'A laptop on the water shows Business OS with sample clients, sales and inventory.' },
}
/** las pantallas de ejemplo por tipo de negocio (tools/v19/sectores): lo que muestra cada una */
const SECTOR = {
  contratista: { es: 'Web de ejemplo de una empresa de aire acondicionado, con el botón de llamar y el número de licencia a la vista.', en: 'Sample website for an air conditioning company, with the call button and the license number in sight.' },
  'contratista-reporte': { es: 'Reporte de ejemplo: de dónde llegaron las llamadas y solicitudes del mes.', en: 'Sample report: where the month’s calls and requests came from.' },
  cotizaciones: { es: 'Tablero de ejemplo con las cotizaciones abiertas, su responsable y el próximo paso. Una lleva nueve días sin respuesta.', en: 'Sample board with open quotes, their owner and the next step. One has gone nine days without a reply.' },
  empresa: { es: 'Tablero de ejemplo de una empresa con cuatro sedes: ventas, pedidos, inventario y tres asuntos que necesitan una decisión.', en: 'Sample dashboard for a company with four locations: sales, orders, stock and three items that need a decision.' },
  'empresa-aprobacion': { es: 'Compra de ejemplo que espera la aprobación de gerencia, con el motivo y lo que revisó la IA.', en: 'Sample purchase waiting for management’s approval, with the reason and what the AI checked.' },
  'cotizaciones-aviso': { es: 'Aviso de ejemplo para el vendedor, con el resumen de lo que ya se habló.', en: 'Sample alert for the rep, with a summary of the conversation so far.' },
}
/** la imagen de la portada de cada página: una base y una pieza real por encima */
const VISTA = {
  voice: [['foto', 'telefono'], ['lab', 'wa']],
  operations: [['foto', 'portatil'], ['lab', 'doc']],
  web: [['obra', 'arango'], ['obra', 'sasha']],
  growth: [['obra', 'arroyo'], ['obra', 'naidiko']],
  miami: [['lab', 'llamada', 'en'], ['lab', 'quote']],
  cartagena: [['foto', 'telefono'], ['lab', 'wa']],
  cali: [['foto', 'portatil'], ['obra', 'naidiko']],
  contratistas: [['sector', 'contratista'], ['sector', 'contratista-reporte']],
  cotizaciones: [['sector', 'cotizaciones'], ['sector', 'cotizaciones-aviso']],
  empresas: [['sector', 'empresa'], ['sector', 'empresa-aprobacion']],
  proceso: [['lab', 'doc'], ['sector', 'empresa-aprobacion']],
  index: [['lab', 'crm'], ['lab', 'wa']],
  guide: [['lab', 'wa'], ['lab', 'llamada']],
}

function img({ src, chico, menor, medio, w, h, wChico, sizes, alt, primera }) {
  const de = ([ruta, ancho]) => `${sello(ruta)} ${ancho}w`
  return `<img src="${sello(src)}" srcset="${[menor, [chico, wChico], medio, [src, w]].filter(Boolean).map(de).join(', ')}" sizes="${sizes}" width="${w}" height="${h}" alt="${esc(alt)}" ${primera ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" />`
}
const imgLab = (id, l, sizes, alt, primera) => img({ src: `/v17/lab/${id}-${l}.webp`, chico: `/v17/lab/${id}-${l}-640.webp`, w: 1200, h: 750, wChico: 640, sizes, alt, primera })
const imgSector = (id, l, sizes, primera) => img({ src: `/v17/sectores/${id}-${l}.webp`, chico: `/v17/sectores/${id}-${l}-640.webp`, w: 1200, h: 750, wChico: 640, sizes, alt: SECTOR[id][l], primera })
const imgObra = (id, sizes, alt, primera) => img({ src: `/v17/trabajo/${id}.webp`, chico: `/v17/trabajo/${id}-640.webp`, medio: [`/v17/trabajo/${id}-900.webp`, 900], w: 1200, h: 750, wChico: 640, sizes, alt, primera })

export const temaDe = (r) => TEMA[r.market] || TEMA.company

/** «de IA» no se parte entre dos líneas de un titular */
const junto = (h) => h.replace(/ (IA|AI)\b/g, '\u00a0$1')

/** los archivos de la imagen principal de cada página (también van al mapa del sitio) */
export function imagenesDe(r, obra) {
  if (r.about) return ['/v17/equipo/juan-cuero-orbe-720.webp']
  if (r.problema) return imagenesDeProducto(r.market, r.lang)
  if (r.proyectos) return r.casos.map((c) => `/v17/trabajo/${obra(c.id).img}.webp`)
  return (VISTA[r.market] || []).map(([tipo, id, forzar]) => (tipo === 'foto' ? `/v17/fotos/${id}-3d-${r.lang}-1600.webp` : tipo === 'lab' ? `/v17/lab/${id}-${forzar || r.lang}.webp` : tipo === 'sector' ? `/v17/sectores/${id}-${r.lang}.webp` : `/v17/trabajo/${obra(id).img}.webp`))
}

/**
 * @param {any} r una página de content/paginas
 * @param {{ obra: (id: string) => any, productos: any[], ruta: [string, string][], ld: object, alternates: string, langNav: string,
 *   topics: [string, string][], nombre: (slug: string) => string, actualizado: string, demos?: Record<string, string|null> }} ctx
 */
export function pagina(r, ctx) {
  const l = r.lang, t = T[l], u = U[l], tema = temaDe(r), path = `/${r.slug}`
  const inicio = l === 'es' ? '/?lang=es' : '/en'
  // clínicas, hoteles e inmobiliarias: su demo y su palabra de origen van en cada enlace (tools/v21/enlaces.mjs)
  const x = enlacesDe(r.market, l, ctx.demos)
  const mensaje = x ? x.mensaje : tema.wa[l]
  const canal = { tel: `tel:${E.phoneUSHref}`, cal: x ? x.reserva : E.booking, wa: wa(mensaje), home: u.home, hablar: x?.hablar.href }
  const nombreDemo = (d) => DEMO[l][d][0]

  const una = ([tipo, id, forzar], sizes, primera) => {
    if (tipo === 'foto') return img({ src: `/v17/fotos/${id}-3d-${l}-1600.webp`, chico: `/v17/fotos/${id}-3d-${l}-900.webp`, menor: [`/v17/fotos/${id}-3d-${l}-680.webp`, 680], w: 1600, h: 1200, wChico: 900, sizes, alt: FOTO[id][l], primera })
    if (tipo === 'sector') return imgSector(id, l, sizes, primera)
    if (tipo === 'lab') return imgLab(id, forzar || l, sizes, t.captura + nombreDemo(id), primera)
    return imgObra(ctx.obra(id).img, sizes, t.portada + ctx.obra(id).nombre, primera)
  }
  const v = VISTA[r.market]
  const vista = r.about
    ? `<figure class="ln-vis ln-vis--retrato"><img src="/v17/equipo/juan-cuero-orbe-720.webp" srcset="/v17/equipo/juan-cuero-orbe-440.webp 440w, /v17/equipo/juan-cuero-orbe-720.webp 720w" sizes="(max-width: 900px) 70vw, 32vw" width="720" height="887" fetchpriority="high" decoding="async" alt="${l === 'es' ? 'Juan Manuel Cuero Bravo, fundador de OCEAN.' : 'Juan Manuel Cuero Bravo, founder of OCEAN.'}" /></figure>`
    : r.problema
      ? vistaDeProducto(r.market, l)
    : v
      ? `<figure class="ln-vis${v[0][0] === 'foto' ? '' : ' ln-vis--pantalla'}"><span class="ln-vis__base">${una(v[0], '(max-width: 900px) 92vw, 46vw', true)}</span><span class="ln-vis__sobre">${una(v[1], '(max-width: 900px) 56vw, 26vw')}</span></figure>`
      : ''

  const obras = r.works.map((id) => ctx.obra(id))
  const demos = DEMOS[r.market] || []
  /** una sección con su lista: [nombre, qué es, enlace?] */
  const lista = (id, h, items, clase, etiqueta = 'ul', extra = '') =>
    `      <section class="ln-sec ${clase}" id="${id}" aria-labelledby="h-${id}">
        <h2 id="h-${id}">${h}</h2>
        <${etiqueta} class="ln-grid${extra}">${items.map(([n, d, href]) => `<li><h3>${href ? `<a href="${href}">${esc(n)}</a><i aria-hidden="true">${ICONO.flecha}</i>` : esc(n)}</h3><p>${esc(d)}</p></li>`).join('')}</${etiqueta}>
      </section>
`
  const accion = ([k, txt = x?.[k]?.texto], clase) => (k === 'demo' ? botonDemo(x) : `<a class="${clase}" href="${esc(canal[k])}"${/^https:/.test(canal[k]) ? ' target="_blank" rel="noopener"' : ''}>${txt}${clase === 'btn' ? ` <i aria-hidden="true">${ICONO.flecha}</i>` : ''}</a>`)
  /** para las tarjetas del índice: la imagen principal de cada solución */
  const tarjeta = (slug) => {
    const m = { 'agentes-ia': 'voice', 'ai-agents': 'voice', 'software-empresarial': 'operations', 'business-software': 'operations', 'desarrollo-web': 'web', 'web-development': 'web', 'marketing-crecimiento': 'growth', 'growth-marketing': 'growth' }[slug]
    return { nombre: ctx.nombre(slug), ver: TX[l].verSol, img: una(VISTA[m][0], '(max-width: 760px) 92vw, 46vw') }
  }

  const portada = `      <div class="ln-hero${vista ? '' : ' ln-hero--solo'}">
        <div class="ln-hero__txt">
          ${migas(ctx.ruta, l)}
          <h1>${junto(r.h1)}</h1>
          <p class="ln-lede">${esc(r.lede)}</p>
          ${r.guia_ ? `<p class="ln-firma"><a href="${l === 'es' ? '/sobre-ocean' : '/about-ocean'}">${TX[l].guiaDe}</a> · ${TX[l].actualizada} <time datetime="${ctx.actualizado}">${fechaLarga(ctx.actualizado, l)}</time></p>` : ''}
          <div class="ln-act">
            ${accion(r.primary, 'btn')}
            ${r.noindex ? '' : accion(r.secondary, 'link')}
          </div>
        </div>
        ${vista}
      </div>
`
  const trabajos = obras.length
    ? `      <section class="ln-sec" id="trabajos" aria-labelledby="h-work">
        <div class="ln-sec__cab"><h2 id="h-work">${r.worksH}</h2><p><a class="link" href="${u.barra[4][0]}">${t.todosProy}</a></p></div>
        <ul class="ln-works ln-works--${obras.length}">${obras
          .map((o) => `<li class="ln-work"><figure><span class="ln-ventana" aria-hidden="true"><i></i><i></i><i></i><b>${esc(o.dominio)}</b></span>${imgObra(o.img, obras.length === 3 ? '(max-width: 620px) 92vw, (max-width: 1000px) 46vw, 30vw' : '(max-width: 620px) 92vw, 46vw', t.portada + o.nombre)}</figure><h3>${esc(o.nombre)}</h3><p class="k">${esc([o.tipo, o.lugar].filter(Boolean).join(' · '))}</p><p>${esc(o.linea)}</p><a href="${esc(o.url)}" target="_blank" rel="noopener"><span class="sub">${t.visitar} ${esc(o.dominio)}</span> <span aria-hidden="true">↗</span></a></li>`)
          .join('')}</ul>
      </section>
`
    : ''
  const pruebas = demos.length
    ? `      <section class="ln-sec" id="demos" aria-labelledby="h-demo">
        <div class="ln-sec__cab"><h2 id="h-demo">${t.demoH}</h2><p>${t.demoP}</p></div>
        <ul class="ln-works ln-works--${demos.length}">${demos
          .map((d) => {
            const [n, que, cta] = DEMO[l][d]
            return `<li class="ln-work ln-work--demo"><figure>${imgLab(d, l, '(max-width: 760px) 92vw, 30vw', t.captura + n)}</figure><h3>${esc(n)}</h3><p class="k">${t.demoK}</p><p>${esc(que)}</p><a href="${inicio}${ancla(d)}"><span class="sub">${cta}</span>&nbsp;<span aria-hidden="true">→</span></a></li>`
          })
          .join('')}</ul>
      </section>
`
    : ''
  const preguntas = `      <section class="ln-sec ln-faq" id="preguntas" aria-labelledby="h-faq">
        <h2 id="h-faq">${t.faqH}</h2>
        <div>
        ${r.faq.map(([q, a], i) => `<details${i ? '' : ' open'}><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('\n        ')}
        </div>
      </section>
`
  const relacionadas =
    !r.noindex && ctx.topics.length
      ? `      <section class="ln-sec ln-rel" aria-labelledby="h-related"><h2 id="h-related">${r.problema ? t.relNegocio : r.topic && !r.about && !r.proyectos ? t.relH : t.relAbout}</h2><ul class="ln-related">${ctx.topics.map(([x, n]) => `<li><a href="${x}">${esc(n)} <span aria-hidden="true">→</span></a></li>`).join('')}</ul></section>
`
      : ''
  const pasos = r.steps ? lista('pasos', r.stepsH || r.pasosH, r.steps, 'ln-pasos', 'ol', ' ln-steps') : ''

  const cuerpo = r.indice
    ? elegir(r) + sectores(r) + tarjetas(r, tarjeta) + pruebas + ciudades(r)
    : r.proyectos
      ? casos(r, l, ctx.obra, (o, sizes, primera) => imgObra(o.img, sizes, t.portada + o.nombre, primera) + clipHtml(o.clip)) + casa(r, ctx.productos) + pruebas
      : r.guia_
        ? guia(r, l) + pasos
        : r.problema
          ? // clínicas, hoteles e inmobiliarias: del problema a la demostración, qué se recibe y qué va aparte
            datos(r.datos) + problema(r.problema) + recorrido(r.recorrido, r.market, l) + demostracion(r.demo, x, botonDemo(x)) +
            lista('incluye', r.servicesH, r.services, 'ln-lista') + lista('limites', r.limitesH, r.limites, 'ln-lista') + pasos + tabla(r.tabla, l) + precio(r) + fuentes(r, l)
          : datos(r.datos) +
          lista('incluye', r.servicesH, r.services, 'ln-lista') +
          (r.fundador ? fundador(r.fundador) : '') +
          (r.uses ? lista('usos', r.usesH, r.uses, 'ln-usos') : '') +
          llamada(r.ejemplo, l) +
          pasos +
          tabla(r.tabla, l) +
          precio(r) +
          saber(r, l) +
          trabajos +
          pruebas +
          perfiles(r)

  return (
    cabeza({ lang: l, path, title: r.title, description: r.description, robots: r.noindex ? 'noindex, follow' : undefined, alternates: r.noindex ? '' : ctx.alternates, og: r.noindex ? undefined : r.slug, ld: ctx.ld, grupo: r.about || r.proceso ? 'empresa' : r.proyectos ? 'proyectos' : r.guia_ ? 'guia' : r.indice ? 'indice' : r.sector ? 'sector' : r.topic ? 'solucion' : 'ciudad', identidad: x }) +
    `  <body class="in">
${barra({ lang: l, path, langNav: ctx.langNav, contacto: !r.noindex, reserva: x?.reserva })}    <main id="main" tabindex="-1">
` +
    portada +
    cuerpo +
    preguntas +
    (r.noindex ? '' : contacto(l, tema, mensaje, x)) +
    relacionadas +
    `    </main>
${r.noindex ? '' : dock(l, mensaje, x?.reserva)}${pie({ lang: l, langNav: ctx.langNav, mensaje, actualizado: r.noindex || r.guia_ ? '' : ctx.actualizado, correo: x?.correo })}  </body>
</html>
`
  )
}

/** abre la demo en otra pestaña o, mientras no esté publicada, la pide por WhatsApp. Son dos cosas distintas y se miden aparte */
export const botonDemo = (x) => `<a class="btn btn--llana" href="${esc(x.demo.href)}" target="_blank" rel="${x.demo.publicada ? 'noopener nofollow" data-demo' : 'noopener" data-motivo="demo"'}>${esc(x.demo.texto)}</a>`

/** el formulario corto: tres respuestas, a /api/lead con la solución de la página ya marcada */
function contacto(l, tema, mensaje, x) {
  const t = T[l], u = U[l]
  return `      <section class="ln-sec ln-contacto" id="contacto" aria-labelledby="h-ch">
        <div class="ln-contacto__txt">
          <h2 id="h-ch">${t.chH}</h2>
          <p>${t.chP}</p>
          <p class="ln-contacto__h" id="h-directo">${t.directo}</p>
          <ul class="ln-ch" aria-labelledby="h-directo">
            ${deLaCasa(l, `<li>${enlace(wa(mensaje), `<b>WhatsApp</b><span>${E.whatsappText}</span>`, ' data-lead-wa')}</li>`, `<li>${enlace(`tel:${E.phoneUSHref}`, `<b>${u.llamada}</b><span>${E.phoneUSText}</span>`)}</li>`)}
            <li>${enlace(x?.correo || `mailto:${E.email}`, `<b>${u.correo}</b><span>${E.email}</span>`)}</li>
          </ul>
        </div>
        <form class="ln-form" data-lead data-lead-corto data-servicio="${tema.servicio}" method="get" action="${E.booking}" target="_blank" aria-labelledby="h-ch" aria-describedby="f-priv">
          ${x ? `<input type="hidden" name="notes" value="${esc(mensaje)}" />\n          ` : ''}<div class="ln-form__campos" data-campos>
            <label class="ln-f"><span>${t.problema}</span><textarea name="problema" required minlength="10" maxlength="1000" rows="4" placeholder="${esc(tema.ej[l])}"></textarea></label>
            <label class="ln-f"><span>${t.empresa}</span><input name="empresa" autocomplete="organization" required minlength="2" maxlength="120" placeholder="${t.empresaPh}" /></label>
            <label class="ln-f" data-lead-contact hidden><span>${t.contacto}</span><input name="contacto" type="text" inputmode="email" autocomplete="email" maxlength="160" disabled placeholder="${esc(t.contactoPh)}" /><small>${t.ayuda}</small></label>
            <label class="ln-trampa" aria-hidden="true">${t.trampa}<input name="sitio" tabindex="-1" autocomplete="off" /></label>
            <p class="ln-form__err" data-lead-err role="alert"></p>
            <button class="btn" type="submit">${t.enviar} <i aria-hidden="true">${ICONO.flecha}</i></button>
            <p class="ln-form__priv" id="f-priv">${t.priv} <a href="${u.privacidad}">${t.privA}</a></p>
          </div>
          <div class="ln-form__listo" data-listo hidden>
            <p class="ln-form__h" tabindex="-1">${t.listo}</p>
            <p>${t.listoP}</p>
            <p class="ln-form__ref" data-lead-ref hidden></p>
            <a class="btn" href="${esc(x?.reserva || E.booking)}" target="_blank" rel="noopener">${t.agenda} <i aria-hidden="true">${ICONO.flecha}</i></a>
          </div>
        </form>
      </section>
`
}
