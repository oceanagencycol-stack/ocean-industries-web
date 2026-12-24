/**
 * La plantilla de las páginas de solución, ciudad y empresa (v18). El contenido (títulos, servicios, usos, pasos,
 * preguntas, trabajos aprobados) sigue viniendo de tools/v17/seo.mjs y content/v17/soluciones.mjs; aquí se decide cómo
 * se ve: una portada con imagen real, listas que se leen, las demostraciones con capturas del LAB y el formulario corto.
 */
import { E } from '../v17/entidad.mjs'
import { barra, cabeza, dock, enlace, esc, ICONO, pie, U, wa } from './cascara.mjs'

const T = {
  es: {
    demoH: 'Pruébalo <em>ahora.</em>', demoP: 'Son nuestras herramientas con datos de ejemplo. Se usan aquí mismo, sin registrarte.', demoK: 'Demostración · datos de ejemplo',
    faqH: 'Preguntas', relH: 'Soluciones relacionadas', relAbout: 'Soluciones', visitar: 'Visitar',
    chH: 'Cuéntanos <em>tu caso.</em>', chP: 'Dinos qué necesitas y te respondemos por el canal que nos dejes.', directo: 'O escríbenos directo',
    problema: '¿Qué quieres resolver?', empresa: 'Empresa', contacto: 'WhatsApp o correo', contactoPh: '300 000 0000 o ana@empresa.com', empresaPh: 'Nombre de tu empresa', ayuda: 'Por aquí te respondemos.',
    enviar: 'Enviar', priv: 'Usamos estas respuestas para atender tu solicitud.', privA: 'Política de privacidad', trampa: 'Deja este campo vacío',
    listo: 'Recibido.', listoP: 'Revisamos lo que necesitas y te respondemos por el canal que nos dejaste.', agenda: 'Agendar una llamada', portada: 'Portada de ', captura: 'Captura de la demostración: ',
  },
  en: {
    demoH: 'Try it <em>now.</em>', demoP: 'These are our own tools with sample data. Use them right here, no sign-up.', demoK: 'Demo · sample data',
    faqH: 'Questions', relH: 'Related solutions', relAbout: 'Solutions', visitar: 'Visit',
    chH: 'Tell us <em>your case.</em>', chP: 'Tell us what you need and we’ll reply on the channel you leave us.', directo: 'Or reach us directly',
    problema: 'What do you want to solve?', empresa: 'Company', contacto: 'Phone, WhatsApp or email', contactoPh: '305 555 0100 or ana@company.com', empresaPh: 'Your company name', ayuda: 'This is where we’ll reply.',
    enviar: 'Send', priv: 'We use these answers to handle your request.', privA: 'Privacy policy', trampa: 'Leave this field empty',
    listo: 'Received.', listoP: 'We’ll review what you need and reply on the channel you left us.', agenda: 'Book a call', portada: 'Home page of ', captura: 'Screenshot of the demo: ',
  },
}

/** qué problema se sugiere en el formulario, qué solución queda marcada en el CRM y el mensaje de WhatsApp de cada página */
const TEMA = {
  voice: { servicio: 'ai', ej: { es: 'Ej.: de noche nadie contesta las reservas', en: 'E.g., nobody answers bookings at night' }, wa: { es: 'Hola OCEAN, vi la página de agentes de IA y quiero conversar.', en: 'Hi OCEAN, I saw the AI agents page and I would like to talk.' } },
  operations: { servicio: 'software', ej: { es: 'Ej.: el inventario vive en tres hojas de cálculo', en: 'E.g., our inventory lives in three spreadsheets' }, wa: { es: 'Hola OCEAN, vi la página de software empresarial y quiero conversar.', en: 'Hi OCEAN, I saw the business software page and I would like to talk.' } },
  web: { servicio: 'web', ej: { es: 'Ej.: quiero vender en línea y recibir pedidos por WhatsApp', en: 'E.g., I want to sell online and get orders on WhatsApp' }, wa: { es: 'Hola OCEAN, vi la página de desarrollo web y quiero conversar.', en: 'Hi OCEAN, I saw the web development page and I would like to talk.' } },
  growth: { servicio: 'growth', ej: { es: 'Ej.: tenemos anuncios, pero no sabemos qué ventas traen', en: 'E.g., we run ads but don’t know which sales they bring' }, wa: { es: 'Hola OCEAN, vi la página de marketing y quiero conversar.', en: 'Hi OCEAN, I saw the marketing page and I would like to talk.' } },
  company: { servicio: 'explore', ej: { es: 'Ej.: de noche nadie contesta las reservas', en: 'E.g., nobody answers bookings at night' }, wa: { es: 'Hola OCEAN, conocí la empresa en la web y quiero conversar.', en: 'Hi OCEAN, I read about the company and I would like to talk.' } },
  miami: { servicio: 'explore', ej: { es: 'Ej.: perdemos llamadas mientras el equipo está en la calle', en: 'E.g., we miss calls while the crew is out on jobs' }, wa: { es: 'Hola OCEAN, vi su página de Miami y quiero conversar.', en: 'Hi OCEAN, I saw your Miami page and I would like to talk.' } },
  cartagena: { servicio: 'explore', ej: { es: 'Ej.: de noche nadie contesta las reservas', en: 'E.g., nobody answers bookings at night' }, wa: { es: 'Hola OCEAN, vi su página de Cartagena y quiero conversar.', en: 'Hi OCEAN, I saw your Cartagena page and I would like to talk.' } },
}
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
const DEMOS = { voice: ['llamada', 'wa', 'flow'], operations: ['crm', 'quote', 'doc'], growth: ['crm', 'flow'], miami: ['llamada', 'quote', 'crm'], cartagena: ['llamada', 'wa', 'flow'] }
const ancla = (d) => (d === 'llamada' ? '#llamada' : `#demo-${d}`)

const FOTO = {
  telefono: { es: 'Un teléfono en la recepción de un hotel muestra una llamada entrante.', en: 'A phone on a hotel reception desk shows an incoming call.' },
  laptop: { es: 'Un computador portátil muestra el tablero de operación de una empresa.', en: 'A laptop shows a company’s operations dashboard.' },
}
/** la imagen de la portada de cada página: una base y una pieza real por encima */
const VISTA = {
  voice: [['foto', 'telefono'], ['lab', 'wa']],
  operations: [['foto', 'laptop'], ['lab', 'crm']],
  web: [['obra', 'naidiko'], ['obra', 'fathom']],
  growth: [['obra', 'arroyo'], ['obra', 'naidiko']],
  miami: [['lab', 'llamada', 'en'], ['lab', 'quote']],
  cartagena: [['foto', 'telefono'], ['lab', 'wa']],
}

function img({ src, chico, w, h, wChico, sizes, alt, primera }) {
  return `<img src="${src}" srcset="${chico} ${wChico}w, ${src} ${w}w" sizes="${sizes}" width="${w}" height="${h}" alt="${esc(alt)}" ${primera ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" />`
}
const imgLab = (id, l, sizes, alt, primera) => img({ src: `/v17/lab/${id}-${l}.webp`, chico: `/v17/lab/${id}-${l}-640.webp`, w: 1200, h: 750, wChico: 640, sizes, alt, primera })
const imgObra = (id, sizes, alt, primera) => img({ src: `/v17/trabajo/${id}.webp`, chico: `/v17/trabajo/${id}-640.webp`, w: 1200, h: 750, wChico: 640, sizes, alt, primera })

export const temaDe = (r) => TEMA[r.market] || TEMA.company

/** @param {any} r una entrada de REG · ctx: { obra(id), ld, alternates, langNav, topics } */
export function pagina(r, ctx) {
  const l = r.lang, t = T[l], u = U[l], tema = temaDe(r), path = `/${r.slug}`
  const inicio = l === 'es' ? '/?lang=es' : '/en'
  const mensaje = tema.wa[l]
  const canal = { tel: `tel:${E.phoneUSHref}`, cal: E.booking, wa: wa(mensaje), home: u.home }
  const nombreDemo = (d) => DEMO[l][d][0]

  const una = ([tipo, id, forzar], sizes, primera) => {
    if (tipo === 'foto') return img({ src: `/v17/fotos/${id}-1600.webp`, chico: `/v17/fotos/${id}-900.webp`, w: 1600, h: 900, wChico: 900, sizes, alt: FOTO[id][l], primera })
    if (tipo === 'lab') return imgLab(id, forzar || l, sizes, t.captura + nombreDemo(id), primera)
    return imgObra(ctx.obra(id).img, sizes, t.portada + ctx.obra(id).nombre, primera)
  }
  const v = VISTA[r.market]
  const vista = r.about
    ? `<figure class="ln-vis ln-vis--retrato"><img src="/v17/equipo/juan-cuero-orbe-720.webp" srcset="/v17/equipo/juan-cuero-orbe-440.webp 440w, /v17/equipo/juan-cuero-orbe-720.webp 720w" sizes="(max-width: 900px) 70vw, 32vw" width="720" height="887" fetchpriority="high" decoding="async" alt="${l === 'es' ? 'Juan Manuel Cuero Bravo, fundador de OCEAN.' : 'Juan Manuel Cuero Bravo, founder of OCEAN.'}" /></figure>`
    : v
      ? `<figure class="ln-vis${v[0][0] === 'foto' ? '' : ' ln-vis--pantalla'}"><span class="ln-vis__base">${una(v[0], '(max-width: 900px) 92vw, 46vw', true)}</span><span class="ln-vis__sobre">${una(v[1], '(max-width: 900px) 56vw, 26vw')}</span></figure>`
      : ''

  const obras = r.works.filter((w) => !w.demo).map((w) => ctx.obra(w.id))
  const demos = DEMOS[r.market] || []
  const lista = (id, h, items, clase, etiqueta = 'ul', extra = '') =>
    `      <section class="ln-sec ${clase}" aria-labelledby="${id}">
        <h2 id="${id}">${h}</h2>
        <${etiqueta} class="ln-grid${extra}">${items.map(([n, d]) => `<li><h3>${esc(n)}</h3><p>${esc(d)}</p></li>`).join('')}</${etiqueta}>
      </section>
`
  const accion = ([k, txt], clase) => `<a class="${clase}" href="${esc(canal[k])}"${/^https:/.test(canal[k]) ? ' target="_blank" rel="noopener"' : ''}>${txt}${clase === 'btn' ? ` <i aria-hidden="true">${ICONO.flecha}</i>` : ''}</a>`

  return (
    cabeza({ lang: l, path, title: r.title, description: r.description, robots: r.noindex ? 'noindex, follow' : undefined, alternates: r.noindex ? '' : ctx.alternates, og: r.noindex ? undefined : r.slug, ld: ctx.ld, grupo: r.about ? 'empresa' : r.topic ? 'solucion' : 'ciudad' }) +
    `  <body class="in">
${barra({ lang: l, path, langNav: ctx.langNav, contacto: !r.noindex })}    <main id="main" tabindex="-1">
      <div class="ln-hero${vista ? '' : ' ln-hero--solo'}">
        <div class="ln-hero__txt">
          <p class="ln-kick">${r.kick}</p>
          <h1>${r.h1}</h1>
          <p class="ln-lede">${esc(r.lede)}</p>
          <div class="ln-act">
            ${accion(r.primary, 'btn')}
            ${r.noindex ? '' : accion(r.secondary, 'link')}
          </div>
        </div>
        ${vista}
      </div>
` +
    lista('h-svc', r.servicesH, r.services, 'ln-lista') +
    (r.uses ? lista('h-uses', r.usesH, r.uses, 'ln-usos') : '') +
    (r.steps ? lista('h-steps', r.stepsH, r.steps, 'ln-pasos', 'ol', ' ln-steps') : '') +
    (obras.length
      ? `      <section class="ln-sec" aria-labelledby="h-work">
        <h2 id="h-work">${r.worksH}</h2>
        <ul class="ln-works ln-works--${obras.length}">${obras
          .map((o) => `<li class="ln-work"><figure><span class="ln-ventana" aria-hidden="true"><i></i><i></i><i></i><b>${esc(o.dominio)}</b></span>${imgObra(o.img, '(max-width: 760px) 92vw, 46vw', t.portada + o.nombre)}</figure><h3>${esc(o.nombre)}</h3><p class="k">${esc([o.tipo, o.lugar].filter(Boolean).join(' · '))}</p><p>${esc(o.linea)}</p><a href="${esc(o.url)}" target="_blank" rel="noopener">${t.visitar} ${esc(o.dominio)} <span aria-hidden="true">↗</span></a></li>`)
          .join('')}</ul>
      </section>
`
      : '') +
    (demos.length
      ? `      <section class="ln-sec" aria-labelledby="h-demo">
        <div class="ln-sec__cab"><h2 id="h-demo">${t.demoH}</h2><p>${t.demoP}</p></div>
        <ul class="ln-works ln-works--${demos.length}">${demos
          .map((d) => {
            const [n, que, cta] = DEMO[l][d]
            return `<li class="ln-work ln-work--demo"><figure>${imgLab(d, d === 'llamada' && r.market === 'miami' ? 'en' : l, '(max-width: 760px) 92vw, 30vw', t.captura + n)}</figure><h3>${esc(n)}</h3><p class="k">${t.demoK}</p><p>${esc(que)}</p><a href="${inicio}${ancla(d)}">${cta} <span aria-hidden="true">→</span></a></li>`
          })
          .join('')}</ul>
      </section>
`
      : '') +
    `      <section class="ln-sec ln-faq" aria-labelledby="h-faq">
        <h2 id="h-faq">${t.faqH}</h2>
        <div>
        ${r.faq.map(([q, a], i) => `<details${i ? '' : ' open'}><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('\n        ')}
        </div>
      </section>
` +
    (r.noindex ? '' : contacto(l, tema, mensaje)) +
    (!r.noindex && ctx.topics.length
      ? `      <section class="ln-sec ln-rel" aria-labelledby="h-related"><h2 id="h-related">${r.about ? t.relAbout : t.relH}</h2><ul class="ln-related">${ctx.topics.map(([x, n]) => `<li><a href="${x}">${esc(n)} <span aria-hidden="true">→</span></a></li>`).join('')}</ul></section>
`
      : '') +
    `    </main>
${r.noindex ? '' : dock(l, mensaje)}${pie({ lang: l, langNav: ctx.langNav, mensaje })}  </body>
</html>
`
  )
}

/** el formulario corto: tres respuestas, a /api/lead con la solución de la página ya marcada */
function contacto(l, tema, mensaje) {
  const t = T[l], u = U[l]
  return `      <section class="ln-sec ln-contacto" id="contacto" aria-labelledby="h-ch">
        <div class="ln-contacto__txt">
          <h2 id="h-ch">${t.chH}</h2>
          <p>${t.chP}</p>
          <p class="ln-contacto__h" id="h-directo">${t.directo}</p>
          <ul class="ln-ch" aria-labelledby="h-directo">
            <li>${enlace(wa(mensaje), `<b>WhatsApp</b><span>${E.whatsappText}</span>`, ' data-lead-wa')}</li>
            <li>${enlace(`tel:${E.phoneUSHref}`, `<b>${u.llamada}</b><span>${E.phoneUSText}</span>`)}</li>
            <li>${enlace(`mailto:${E.email}`, `<b>${u.correo}</b><span>${E.email}</span>`)}</li>
          </ul>
        </div>
        <form class="ln-form" data-lead data-lead-corto data-servicio="${tema.servicio}" method="get" action="${E.booking}" target="_blank" aria-labelledby="h-ch" aria-describedby="f-priv">
          <div class="ln-form__campos" data-campos>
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
            <a class="btn" href="${E.booking}" target="_blank" rel="noopener">${t.agenda} <i aria-hidden="true">${ICONO.flecha}</i></a>
          </div>
        </form>
      </section>
`
}
