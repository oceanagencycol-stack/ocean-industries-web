/**
 * La privacidad (español e inglés), el 404 y el contacto de seguridad. La privacidad dice solo lo que la web hace hoy:
 * si cambia el formulario, la medición o un proveedor, se cambia aquí (y la fecha). Los datos legales que faltan de la
 * empresa (razón social exacta, NIT y dirección para notificaciones) los pone Juan en `RESPONSABLE`.
 */
import { E, grafo } from '../v17/entidad.mjs'
import { VIVA } from '../v19/voz/viva.mjs'
import { barra, cabeza, ICONO, pie, U, wa } from './cascara.mjs'

/** con la voz en vivo encendida cambia lo que se dice del gadget: al encenderla, aquí va ese día */
const FECHA = VIVA ? { es: '29 de diciembre de 2026', en: 'December 29, 2026' } : { es: '27 de diciembre de 2026', en: 'December 27, 2026' }
/** PENDIENTE de Juan: razón social, NIT y dirección. Vacío = no se muestra; nunca se inventa. */
const RESPONSABLE = { razonSocial: '', nit: '', direccion: '' }

/** lo que pasa con la voz cuando la oye y la dice ElevenLabs */
const VOZ = {
  es: 'Cuando le hablas, el sonido va directo de tu navegador a ElevenLabs, que lo pasa a texto. Si tiene el sonido encendido, el texto de la respuesta pasa por nuestro servidor hacia ElevenLabs, que la dice en voz alta. Nuestro servidor no guarda ese texto y no recibe tu audio; ElevenLabs los trata según sus condiciones y puede conservarlos un tiempo. Si ese servicio no responde, te oye el de tu navegador. Si prefieres que nada de eso salga, escríbele con el sonido apagado.',
  en: 'When you talk to it, the sound goes straight from your browser to ElevenLabs, which turns it into text. If its sound is on, the text of the reply goes through our server to ElevenLabs, which says it out loud. Our server does not store that text and does not receive your audio; ElevenLabs handles both under its own terms and may keep them for a time. If that service does not answer, your browser’s own service listens instead. If you prefer none of this to leave your browser, type to it with the sound off.',
}

const mail = `<a href="mailto:${E.email}">${E.email}</a>`
const legal = {
  es: {
    path: '/privacidad', title: 'Política de privacidad | OCEAN', description: 'Qué datos recibe la web de OCEAN, para qué se usan, quién los procesa y cómo pedir que los corrijamos o los borremos.',
    kick: `Actualizada el ${FECHA.es}`, h1: 'Tus datos, <em>en pocas palabras.</em>',
    intro: `Esta web es de Ocean Industries, que opera la marca OCEAN desde Cali, Colombia. Aquí está todo lo que la web recibe cuando la usas. No vendemos datos ni los usamos para publicidad de terceros, y la web nunca te pide contraseñas ni datos de tarjetas.`,
    secciones: [
      ['Lo que nos llega', [
        ['Formularios', 'Lo que quieres resolver, el nombre de tu empresa y un WhatsApp, teléfono o correo para responderte. Si los agregas, también tu cargo, cuántas personas trabajan en la empresa y para cuándo lo necesitas. Con la solicitud se guardan la página desde la que escribes, la primera que abriste, el país aproximado y, si llegaste por una campaña o por otro sitio, cuál fue.'],
        ['Agenda', 'Las citas se reservan en Cal.com. Recibimos tu nombre, tu correo, el horario que elijas y las notas que lleves del formulario.'],
        ['WhatsApp, llamadas, SMS y correo', 'Si nos escribes o nos llamas, recibimos tu número o tu correo y lo que nos cuentes, como en cualquier conversación.'],
        ['Medición', 'En el dominio oficial usamos Google Analytics 4 para saber qué secciones se leen y qué botones se usan. No incluye lo que escribes ni sirve para mostrarte anuncios. Si tu navegador pide no ser rastreado, no se carga. En el Espacio Económico Europeo, el Reino Unido y Suiza funciona sin cookies.'],
        ['El Ocean Gadget de la portada', `Lo que le pides (cotizaciones, citas, tareas o notas) y los archivos que te da se hacen en tu navegador y se borran al cerrar la pestaña: ${VIVA ? 'no los guardamos' : 'no nos llegan'}. ` + 'Si tocas compartir, WhatsApp, correo o Google Calendar, esos datos pasan a la aplicación que escogiste y los envías tú. El micrófono solo se abre si lo tocas. ' + (VIVA ? VOZ.es : 'La voz la convierte en texto el servicio de tu propio navegador (el de Google en Chrome o el de Apple en Safari, por ejemplo) o el dictado de tu teclado, con sus condiciones, y OCEAN no recibe el audio.')],
        ['Tu navegador', 'Si eliges un idioma, lo guardamos en una cookie durante un año. También se anota, solo mientras la pestaña está abierta, que ya viste la introducción y desde dónde llegaste a la web. Lo que marques en la guía de pruebas y si apagaste el sonido del Ocean Gadget se guarda en tu navegador y no nos llega.'],
      ]],
      ['Para qué y con quién', [
        ['Para qué', 'Para responderte, preparar la llamada, la demostración o la propuesta que pediste, y mejorar la web.'],
        ['Con quién', 'Los datos pasan por nuestro sistema de gestión de clientes y por los proveedores que lo hacen posible: Vercel (la web), Cal.com (la agenda), Google (correo y medición)' + (VIVA ? ', ElevenLabs (la voz del Ocean Gadget)' : '') + ' y Meta (WhatsApp). Algunos están fuera de Colombia, sobre todo en Estados Unidos.'],
        ['Cuánto tiempo', 'Mientras haya una conversación o un servicio activo, o el tiempo que exija la ley.'],
        ['Si te escribimos primero', 'Nuestros correos de presentación a empresas traen un enlace para no recibir más. Si lo usas, lo respetamos.'],
      ]],
      ['Tus derechos', [
        ['Qué puedes pedir', 'Conocer, actualizar, corregir o borrar los datos que tengamos tuyos, retirar tu autorización o saber cómo los usamos. Es gratis y no necesitas dar razones.'],
        ['Cómo', `Escríbenos a ${mail} o por WhatsApp al ${E.whatsappText}.`],
        ['Si no quedas conforme', 'En Colombia puedes acudir a la Superintendencia de Industria y Comercio, la autoridad de protección de datos.'],
      ]],
    ],
  },
  en: {
    path: '/privacy', title: 'Privacy policy | OCEAN', description: 'What data OCEAN’s website receives, what it is used for, who processes it and how to ask us to correct or delete it.',
    kick: `Updated ${FECHA.en}`, h1: 'Your data, <em>in a few words.</em>',
    intro: `This website belongs to Ocean Industries, which operates the OCEAN brand from Cali, Colombia. Here is everything the site receives when you use it. We don’t sell data or use it for third-party advertising, and the site never asks for passwords or card details.`,
    secciones: [
      ['What we receive', [
        ['Forms', 'What you want to solve, your company name and a phone, WhatsApp or email so we can reply. If you add them, also your role, how many people work at the company and your timing. Along with the request we keep the page you wrote from, the first one you opened, the approximate country and, if you came from a campaign or another site, which one.'],
        ['Calendar', 'Calls are booked on Cal.com. We receive your name, your email, the time you pick and any notes carried over from the form.'],
        ['WhatsApp, calls, texts and email', 'If you write or call, we receive your number or email and what you tell us, as in any conversation.'],
        ['Analytics', 'On the official domain we use Google Analytics 4 to learn which sections are read and which buttons are used. It does not include what you type and is not used to show you ads. If your browser asks not to be tracked, it does not load. In the European Economic Area, the United Kingdom and Switzerland it runs without cookies.'],
        ['The Ocean Gadget on the home page', `What you ask it (quotes, appointments, tasks or notes) and the files it gives you are made in your browser and erased when you close the tab: ${VIVA ? 'we do not keep them' : 'they never reach us'}. ` + 'If you tap share, WhatsApp, email or Google Calendar, that information goes to the app you chose, and you are the one who sends it. The microphone only opens if you tap it. ' + (VIVA ? VOZ.en : 'Your own browser’s service (Google’s in Chrome or Apple’s in Safari, for example) or your keyboard’s dictation turns speech into text under its own terms, and OCEAN does not receive the audio.')],
        ['Your browser', 'If you choose a language, we remember it in a cookie for one year. We also note, only while the tab is open, that you already saw the intro and how you reached the site. What you check in the testing guide, and whether you muted the Ocean Gadget, is saved in your browser and never reaches us.'],
      ]],
      ['Why, and with whom', [
        ['Why', 'To reply, prepare the call, demo or proposal you asked for, and improve the site.'],
        ['With whom', 'Data goes through our customer management system and the providers that make it work: Vercel (the website), Cal.com (the calendar), Google (email and analytics)' + (VIVA ? ', ElevenLabs (the Ocean Gadget’s voice)' : '') + ' and Meta (WhatsApp). Some are outside Colombia, mostly in the United States.'],
        ['How long', 'While there is an active conversation or service, or as long as the law requires.'],
        ['If we write first', 'Our introduction emails to companies include a link to stop receiving them. If you use it, we respect it.'],
      ]],
      ['Your rights', [
        ['What you can ask', 'To access, update, correct or delete the data we hold about you, withdraw your consent or learn how we use it. It is free and you don’t need to give a reason.'],
        ['How', `Email ${mail} or message us on WhatsApp at ${E.whatsappText}.`],
        ['If you are not satisfied', 'In Colombia you can contact the Superintendence of Industry and Commerce, the data protection authority.'],
      ]],
    ],
  },
}
const langNavLegal = (l) =>
  `<a href="/privacidad" hreflang="es" lang="es" data-lang="es"${l === 'es' ? ' aria-current="true"' : ''}>ES</a><a href="/privacy" hreflang="en" lang="en" data-lang="en"${l === 'en' ? ' aria-current="true"' : ''}>EN</a><a href="/zh" hreflang="zh-Hans" lang="zh-Hans" data-lang="zh">中文</a>`

function privacidad(l) {
  const p = legal[l]
  const mensaje = l === 'es' ? 'Hola OCEAN, tengo una pregunta sobre mis datos.' : 'Hi OCEAN, I have a question about my data.'
  const resp = [
    ['Ocean Industries', RESPONSABLE.razonSocial],
    ['NIT', RESPONSABLE.nit],
    [l === 'es' ? 'Dirección' : 'Address', RESPONSABLE.direccion],
  ].filter(([, v]) => v)
  const secciones = [...p.secciones]
  if (resp.length) secciones.push([l === 'es' ? 'Responsable' : 'Data controller', resp])
  return (
    cabeza({ lang: l, path: p.path, title: p.title, description: p.description, grupo: 'legal', ld: grafo({ lang: l, path: p.path, title: p.title, description: p.description }), alternates: ['es', 'en'].map((x) => `<link rel="alternate" hreflang="${x}" href="${E.site}${legal[x].path}" />`).join('\n    ') }) +
    `  <body class="in">
${barra({ lang: l, path: p.path, langNav: langNavLegal(l), contacto: false })}    <main id="main" tabindex="-1">
      <div class="ln-texto">
        <p class="ln-kick">${p.kick}</p>
        <h1>${p.h1}</h1>
        <p class="ln-lede">${p.intro}</p>
${secciones.map(([h, items]) => `        <h2>${h}</h2>\n        <dl>${items.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`).join('\n')}
      </div>
    </main>
${pie({ lang: l, langNav: langNavLegal(l), mensaje })}  </body>
</html>
`
  )
}

/** el 404 no sabe el idioma de quien llega: primero en español, con la salida a los otros dos */
function noEsta() {
  const langNav = '<a href="/?lang=es" hreflang="es" lang="es" data-lang="es" aria-current="true">ES</a><a href="/en" hreflang="en" lang="en" data-lang="en">EN</a><a href="/zh" hreflang="zh-Hans" lang="zh-Hans" data-lang="zh">中文</a>'
  const mensaje = 'Hola OCEAN, llegué a una página que no existe.'
  const u = U.es
  return (
    cabeza({ lang: 'es', path: '', title: 'Página no encontrada · Page not found | OCEAN', robots: 'noindex', grupo: '404' }) +
    `  <body class="in">
${barra({ lang: 'es', path: '', langNav, contacto: false })}    <main id="main" tabindex="-1">
      <div class="ln-texto ln-404">
        <p class="ln-kick">404</p>
        <h1>Esta página <em>no existe.</em></h1>
        <p class="ln-lede">Puede que haya cambiado de lugar. Esto es lo que más buscan quienes llegan aquí:</p>
        <ul class="ln-related">
          ${[['/soluciones', 'Soluciones'], ['/proyectos', 'Proyectos'], ['/?lang=es#contacto', 'Hablemos de tu proyecto']].map(([h, t]) => `<li><a href="${h}">${t} <span aria-hidden="true">→</span></a></li>`).join('\n          ')}
        </ul>
        <div class="ln-act">
          <a class="btn" href="${u.home}">Volver al inicio <i aria-hidden="true">${ICONO.flecha}</i></a>
          <a class="link" href="${wa(mensaje)}" target="_blank" rel="noopener">Escríbenos por WhatsApp</a>
        </div>
        <p lang="en">This page doesn’t exist. <a href="/en">Go to OCEAN in English</a></p>
        <p lang="zh-Hans">此页面不存在。<a href="/zh">前往 OCEAN 中文版</a></p>
      </div>
    </main>
${pie({ lang: 'es', langNav, mensaje })}  </body>
</html>
`
  )
}

export function paginasLegales(out) {
  out('privacidad.html', privacidad('es'))
  out('privacy.html', privacidad('en'))
  out('404.html', noEsta())
  // a quién avisar si alguien encuentra un problema de seguridad (RFC 9116); la fecha se renueva sola en cada build
  const vence = new Date(Date.now() + 330 * 86400e3).toISOString().slice(0, 10)
  out('public/.well-known/security.txt', `Contact: mailto:${E.email}\nExpires: ${vence}T00:00:00.000Z\nPreferred-Languages: es, en\nCanonical: ${E.site}/.well-known/security.txt\nPolicy: ${E.site}/privacidad\n`)
}
