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

/** la miniatura de cada demo dice qué es: la voz (llamada), el tablero (Business OS) o el total (cotizador) */
function demoFig(kind) {
  const B = '#1951fc'
  if (kind === 'board')
    return `<svg viewBox="0 0 320 200">${[0, 1, 2].map((c) => `<rect x="${30 + c * 90}" y="40" width="80" height="124" rx="8" fill="none" stroke="currentColor" stroke-width="1" opacity=".25"/>` + [0, 1, 2 - c].filter((r) => r >= 0 && r < 3 - (c === 2 ? 2 : 0)).map((r) => `<rect x="${38 + c * 90}" y="${52 + r * 36}" width="64" height="26" rx="5" fill="${c === 2 ? B : 'currentColor'}" opacity="${c === 2 ? 1 : 0.14}"/>`).join('')).join('')}<path d="M206 98c10-14 22-14 32 0" fill="none" stroke="${B}" stroke-width="1.4" stroke-dasharray="3 4"/></svg>`
  if (kind === 'quote')
    return `<svg viewBox="0 0 320 200">${[0, 1, 2].map((r) => `<path d="M40 ${62 + r * 26}H170" stroke="currentColor" stroke-width="6" stroke-linecap="round" opacity=".12"/><path d="M230 ${62 + r * 26}H280" stroke="currentColor" stroke-width="6" stroke-linecap="round" opacity=".3"/>`).join('')}<path d="M40 136H280" stroke="currentColor" stroke-width="1" opacity=".35"/><path d="M196 160H280" stroke="${B}" stroke-width="10" stroke-linecap="round"/><path d="M40 160H120" stroke="currentColor" stroke-width="2" opacity=".35"/><circle cx="92" cy="160" r="6" fill="${B}"/></svg>`
  return `<svg viewBox="0 0 320 200"><path d="M24 120H296" stroke="currentColor" stroke-width="1.2" opacity=".35"/><path d="M40 120c8-30 14 22 22 0s12-38 20 0 10 26 18 0 14-44 22 0 10 18 18 0" fill="none" stroke="${B}" stroke-width="1.6" stroke-linecap="round"/><path d="M150 120c8-20 12 16 20 0s12-30 20 0 10 20 18 0" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><circle cx="276" cy="120" r="4" fill="${B}"/></svg>`
}

// ---------------------------------------------------------------- las regiones
const REG = [
  {
    slug: 'miami',
    lang: 'en',
    title: 'Custom software & AI agents in Miami, FL | OCEAN',
    description: 'AI-native software and engineering for Miami and South Florida businesses: custom software, AI receptionists, automation. Call or text +1 (202) 828-5095.',
    kick: 'Miami · South Florida · AI-native software and engineering company',
    h1: 'Custom software and AI agents for <em>Miami businesses.</em>',
    lede: 'OCEAN is a software and engineering company. We build the system behind a busy Miami business: Business OS keeps quotes, jobs and clients in one place; Faro, our AI receptionist, answers every call, even after hours; and automations connect the tools you already use. Web and marketing complete the system. We are based in Cali, Colombia, keep Eastern-time hours (or one hour behind) and work in English and Spanish.',
    primary: ['tel', 'Call or text +1 (202) 828-5095'],
    secondary: ['cal', 'Book a call'],
    servicesH: 'What we build for <em>South Florida.</em>',
    services: [
      ['Business OS: custom software', 'Clients, jobs, permits, documents and follow-ups in one system instead of five apps and a spreadsheet.'],
      ['Faro: AI receptionist for home services', 'HVAC, roofing, garage doors and property services: Faro answers the call, sorts the urgency, books the visit and texts the customer. Your team only confirms.'],
      ['Quoting and automation', 'A live quoter with your prices and materials, including Miami-Dade hurricane options, and automations that connect your CRM, payments, calendar and messages.'],
      ['Web and systematic marketing', 'Supporting the system: a fast bilingual website, content and paid social wired to the CRM, so every lead is answered and measured.'],
    ],
    worksH: 'Try the software. <em>See the work in Florida.</em>',
    works: [
      { demo: true, name: 'Faro test call: an HVAC company in Miami', kind: 'Demo · fictitious business, AI voices', line: 'A customer calls at night because the AC stopped. Faro answers, sorts the priority, books the technician and confirms by text.', href: '/en#llamada', cta: 'Hear the call', img: null },
      { demo: true, fig: 'quote', name: 'The live quoter', kind: 'Demo · sample rates', line: 'A Miami contractor changes the job, the area or the material and the total recalculates instantly.', href: '/en#lab', cta: 'Try it', img: null },
      { id: 'alma' },
    ],
    faq: [
      ['What kind of company is OCEAN?', 'An AI-native software and engineering company: we build custom software, AI agents, automations and integrations. Websites and systematic marketing complete the system.'],
      ['Do you work with Miami businesses if you are based in Colombia?', 'Yes. OCEAN is based in Cali, Colombia, and works remotely with businesses in Miami and South Florida, in English and Spanish, on Eastern time or one hour behind it. Call or text us at +1 (202) 828-5095.'],
      ['What does Faro do on a call?', 'Faro answers, understands what the caller needs, books the appointment and leaves the follow-up ready for your team. When it does not know something, it hands the conversation to a person.'],
      ['Can it speak Spanish with my customers?', 'Yes. Faro and the systems we build work in English and Spanish, which matters in Miami.'],
      ['How do we start?', 'Book a call, or call or text +1 (202) 828-5095. We show you the system working on an example like yours before anything is built for you.'],
    ],
  },
  {
    slug: 'washington-dc',
    lang: 'en',
    title: 'AI-native software engineering in Washington, D.C. | OCEAN',
    description: 'OCEAN, an AI-native software and engineering company: custom software, AI agents and automation for businesses in Washington, D.C., Maryland and Virginia.',
    kick: 'Washington, D.C. · Maryland · Virginia · AI-native software and engineering company',
    h1: 'Software engineering and AI for the <em>Washington, D.C. area.</em>',
    lede: 'OCEAN is a software and engineering company: custom software, AI agents, automations and integrations. Across Capitol Hill, Maryland and Virginia we have also built the websites in front of those systems: for a business leader, a technology firm, a Victorian home you can walk through in 3D and a jewelry store. We are based in Cali, Colombia, and work in English and Spanish.',
    primary: ['tel', 'Call or text +1 (202) 828-5095'],
    secondary: ['cal', 'Book a call'],
    servicesH: 'What we build <em>in the D.C. area.</em>',
    services: [
      ['Business OS: custom software', 'CRM, projects, documents and automations in one system, with AI where it saves time.'],
      ['Faro: AI receptionist', 'Answers calls and messages, books the meeting and leaves the follow-up ready. Your team only confirms.'],
      ['Automation and integrations', 'Your CRM, payments, calendar, email and spreadsheets connected into one system that runs on its own.'],
      ['Immersive websites and marketing', 'Supporting the system: sites with film, 3D and sound that still load fast and rank, plus content and paid media wired to the CRM.'],
    ],
    worksH: 'Try the software. <em>See the work in the D.C. area.</em>',
    works: [
      { demo: true, fig: 'board', name: 'The client board (Business OS)', kind: 'Demo · fictitious companies', line: 'Every conversation becomes a card. Drag it to “Won” and the project, the deposit invoice and the team notice are created automatically.', href: '/en#lab', cta: 'Try it', img: null },
      { demo: true, name: 'Faro test call', kind: 'Demo · fictitious business, AI voices', line: 'A full call, start to finish: Faro answers, understands, books and confirms by text.', href: '/en#llamada', cta: 'Hear the call', img: null },
      { id: 'humberto' },
      { id: 'qora' },
      { id: 'casa332' },
      { id: 'wangara' },
    ],
    faq: [
      ['What kind of company is OCEAN?', 'An AI-native software and engineering company: we build custom software, AI agents, automations and integrations. Websites and systematic marketing complete the system.'],
      ['Have you worked with businesses in Washington, D.C.?', 'Yes. Humberto Garcés’s personal site, the site of Qora (a technology and engineering firm in Washington, D.C.), the 332 4th Street SE walkthrough on Capitol Hill and the Wangara jewelry store are OCEAN developments in production.'],
      ['Do you serve Maryland and Virginia too?', 'Yes. We work with businesses across the D.C. metro area, remotely, in English and Spanish.'],
      ['Can an immersive website still rank on Google and AI search?', 'Yes. We build content-first: real HTML, one H1, structured data and fast loading, with the film and 3D on top.'],
      ['How do we start?', 'Book a call, or call or text +1 (202) 828-5095. We show you a working example before anything is built for you.'],
    ],
  },
  {
    slug: 'cartagena',
    lang: 'es',
    title: 'Software a la medida e IA para empresas en Cartagena | OCEAN',
    description: 'OCEAN, empresa de software e ingeniería nativa en IA: software a la medida, agentes de IA para hoteles y automatización para empresas de Cartagena y Colombia.',
    kick: 'Cartagena · Colombia · Empresa de software e ingeniería nativa en IA',
    h1: 'Software a la medida e IA para <em>empresas de Cartagena.</em>',
    lede: 'OCEAN es una empresa de software e ingeniería. Para hoteles, operadores turísticos, distribuidoras y constructoras construimos el sistema que atiende de noche y ordena la operación: agentes de IA, software a la medida y automatizaciones. La web y el marketing completan el sistema. Tenemos base en Cali y trabajamos con Cartagena en español y en inglés.',
    primary: ['wa', 'Escríbenos por WhatsApp'],
    secondary: ['cal', 'Reservar cita'],
    servicesH: 'Lo que construimos <em>para Cartagena.</em>',
    services: [
      ['Business OS: software a la medida', 'Inventario, proyectos, clientes, documentos y automatizaciones en un solo sistema para distribuidoras y constructoras.'],
      ['Faro: agentes de IA para hoteles', 'Atiende reservas, traslados y preguntas a cualquier hora, por teléfono o WhatsApp, en español y en inglés; agenda y avisa a recepción. Tu equipo solo confirma.'],
      ['Automatización e integraciones', 'Conectamos CRM, pagos, WhatsApp, agenda, correo y hojas de cálculo en un sistema que trabaja solo.'],
      ['Web y marketing sistemático', 'Completan el sistema: web rápida en varios idiomas, contenido y pauta conectados al CRM, cada conversación medida hasta la venta.'],
    ],
    worksH: 'Prueba el software. <em>Mira el trabajo en Colombia.</em>',
    works: [
      { demo: true, name: 'La llamada de prueba: un hotel en Cartagena', kind: 'Demo · negocio ficticio, voces con IA', line: 'Una huésped llama de noche: su vuelo llega tarde. Faro encuentra la reserva, agenda el traslado y le confirma por WhatsApp.', href: '/#llamada', cta: 'Escuchar la llamada', img: null },
      { id: 'metiq' },
      { id: 'naidiko' },
      { id: 'renace' },
    ],
    faq: [
      ['¿Qué tipo de empresa es OCEAN?', 'Una empresa de software e ingeniería nativa en IA: construimos software a la medida, agentes de IA, automatizaciones e integraciones. La web y el marketing sistemático completan el sistema.'],
      ['¿Trabajan con empresas en Cartagena?', 'Sí. OCEAN tiene base en Cali y trabaja con hoteles, operadores turísticos, distribuidoras y constructoras de Cartagena, en remoto y en español o inglés. Escríbenos por WhatsApp al +57 312 276 6853.'],
      ['¿Qué hace Faro en un hotel?', 'Atiende la llamada o el mensaje, entiende si es una reserva, un traslado o una duda, agenda y avisa a recepción. Cuando no sabe algo, pasa la conversación a una persona.'],
      ['¿Atiende a huéspedes extranjeros?', 'Sí. Faro y los sistemas que construimos trabajan en español y en inglés.'],
      ['¿Cómo empezamos?', 'Escríbenos por WhatsApp o reserva una cita. Te mostramos el sistema funcionando con un ejemplo como el tuyo antes de construir nada para ti.'],
    ],
  },
]

const UI = {
  es: { langs: 'Idioma', home: 'Inicio', visit: 'Visitar', channels: 'Hablemos.', other: 'Otros canales', faqH: 'Preguntas', call: 'Llamada o SMS (EE. UU.)', mail: 'Correo', priv: 'Privacidad', sea: 'De lo más alto <em>a lo más profundo.</em>', ai: 'Las capturas son de sitios en línea; las demostraciones usan negocios ficticios y voces generadas con IA.', also: 'OCEAN también en', book: 'Reservar cita', skip: 'Ir al contenido', waMsg: 'Hola OCEAN, vi su página de Cartagena y quiero conversar.' },
  en: { langs: 'Language', home: 'Home', visit: 'Visit', channels: 'Let’s talk.', other: 'Other channels', faqH: 'Questions', call: 'Call or text (US)', mail: 'Email', priv: 'Privacy', sea: 'From the highest <em>to the deepest.</em>', ai: 'Screenshots are of live sites; demos use fictitious businesses and AI-generated voices.', also: 'OCEAN also in', book: 'Book a call', skip: 'Skip to content', waMsg: 'Hi OCEAN, I saw your page and I would like to talk.' },
}
const HOME = { es: '/', en: '/en' }
const REGION_NAME = { miami: 'Miami', 'washington-dc': 'Washington, D.C.', cartagena: 'Cartagena' }

function chHref(kind, lang) {
  return { tel: `tel:${E.phoneUSHref}`, sms: `sms:${E.phoneUSHref}`, cal: E.booking, wa: WA(UI[lang].waMsg), mail: `mailto:${E.email}` }[kind]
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
    name: r.title.replace(/ \| OCEAN$/, ''),
    provider: { '@id': ORG_ID },
    areaServed: { miami: E.areaServed.slice(0, 2), 'washington-dc': E.areaServed.slice(2, 5), cartagena: E.areaServed.slice(5) }[r.slug],
    serviceType: r.services.map(([n]) => n),
  }
  const crumbs = { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'OCEAN', item: `${E.site}${HOME[r.lang] === '/' ? '/' : HOME[r.lang]}` }, { '@type': 'ListItem', position: 2, name: REGION_NAME[r.slug], item: `${E.site}${path}` }] }
  const ld = grafo({ lang: r.lang, path, title: r.title, description: r.description, extra: [svcLd, faqLd, crumbs] })
  const others = REG.filter((x) => x.slug !== r.slug).map((x) => `<a href="/${x.slug}">${REGION_NAME[x.slug]}</a>`).join(' · ')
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
    <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1" />
    <link rel="canonical" href="__SITE_URL__${path}" />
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
      <a class="ln-nav__logo" href="${HOME[r.lang]}" aria-label="OCEAN, ${u.home}"><!--LOGO:ln-nav__svg--></a>
      <div class="ln-nav__end">
        <nav class="ln-langs" aria-label="${u.langs}"><a href="/" hreflang="es" lang="es" data-lang="es"${r.lang === 'es' ? ' aria-current="true"' : ''}>ES</a><a href="/en" hreflang="en" lang="en" data-lang="en"${r.lang === 'en' ? ' aria-current="true"' : ''}>EN</a><a href="/zh" hreflang="zh-Hans" lang="zh-Hans" data-lang="zh">中文</a></nav>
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
      <section aria-labelledby="h-work">
        <h2 id="h-work">${r.worksH}</h2>
        <ul class="ln-works">${works
          .map(
            (w) =>
              `<li class="ln-work">${w.demo ? `<figure class="ln-fig--demo" aria-hidden="true">${demoFig(w.fig)}<span>${r.lang === 'en' ? 'Live demo' : 'Demo en vivo'}</span></figure>` : ''}${w.img ? `<figure><img src="/v17/trabajo/${w.img}-640.webp" srcset="/v17/trabajo/${w.img}-640.webp 640w, /v17/trabajo/${w.img}.webp 1200w" sizes="(max-width: 760px) 92vw, 30vw" width="1200" height="750" alt="${esc((r.lang === 'en' ? 'Home page of ' : 'Portada de ') + w.name)}" loading="lazy" decoding="async" /></figure>` : ''}` +
              `<h3>${esc(w.name)}</h3><p class="k">${esc(w.kind)}</p><p>${esc(w.line)}</p><a href="${esc(w.href)}"${w.ext ? ' target="_blank" rel="noopener"' : ''}>${esc(w.cta)}</a></li>`,
          )
          .join('')}</ul>
      </section>
      <section class="ln-faq" aria-labelledby="h-faq">
        <h2 id="h-faq">${u.faqH}</h2>
        ${r.faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('\n        ')}
      </section>
      <section aria-labelledby="h-ch">
        <h2 id="h-ch">${u.channels}</h2>
        <ul class="ln-ch">${chans.map(([k, b, s]) => `<li><a href="${chHref(k, r.lang)}"${ext(k)}><b>${b}</b><span>${s}</span></a></li>`).join('')}<li><a href="${E.booking}" target="_blank" rel="noopener"><b>${u.book}</b><span>Cal.com</span></a></li></ul>
      </section>
    </main>
    <footer class="ln-foot">
      <p class="ln-sea" aria-hidden="true">${u.sea}</p>
      <p>© 2026 ${E.legalName}</p>
      <p>${u.also} ${others}</p>
      <p><a href="/privacidad">${u.priv}</a></p>
      <p>${u.ai}</p>
      <nav class="ln-langs" aria-label="${u.langs}"><a href="/" hreflang="es" lang="es" data-lang="es">ES</a><a href="/en" hreflang="en" lang="en" data-lang="en">EN</a><a href="/zh" hreflang="zh-Hans" lang="zh-Hans" data-lang="zh">中文</a></nav>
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
${REG.map((r) => plain(`/${r.slug}`)).join('\n')}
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

// ---------------------------------------------------------------- llms.txt y llms-full.txt
const works = O.islas.filter((o) => o.aprobado === 'si')
const worksEn = works.map((o) => ({ ...o, ...(T.en[o.id] || {}) }))
const channels = `- WhatsApp (Colombia): ${E.whatsappText} — ${E.whatsappHref}
- Call or text (US): ${E.phoneUSText} — tel:${E.phoneUSHref}
- Email: ${E.email} (primary channel for China)
- Book a call: ${E.booking}`
const langs = `- Español: ${S}/
- English: ${S}/en
- 中文（简体）: ${S}/zh
- Miami (EN): ${S}/miami · Washington, D.C. (EN): ${S}/washington-dc · Cartagena (ES): ${S}/cartagena`
const svcEn = E.services.en.map(([n, d]) => `- ${n}: ${d}`).join('\n')
const svcEs = E.services.es.map(([n, d]) => `- ${n}: ${d}`).join('\n')
const workLines = worksEn.map((o) => `- [${o.nombre}](${o.url}): ${o.tipo}${o.lugar ? `, ${o.lugar}` : ''}. ${o.linea}`).join('\n')
const prods = O.casa.productos.map((p) => `- ${p.nombre}: ${(T.en.productos?.[p.id]?.linea) || p.linea}`).join('\n')

out(
  'public/llms.txt',
  `# OCEAN

> ${E.def.en}

> ${E.def.es}

## Services
${svcEn}

## Regions served
- Miami and South Florida (US): ${S}/miami
- Washington, D.C. metro: DC, Maryland and Virginia (US): ${S}/washington-dc
- Cartagena and the rest of Colombia: ${S}/cartagena
- Base: Cali, Colombia. OCEAN works remotely, in English and Spanish; it does not have offices in the regions it serves.

## Work in production
${workLines}

## Founder
- ${E.founder}, founder and CEO of OCEAN (Cali, Colombia).

## Channels
${channels}

## Language versions
${langs}

## Optional
- [Full text for AI assistants](${S}/llms-full.txt)
`,
)

out(
  'public/llms-full.txt',
  `# OCEAN — full entity profile (updated ${E.updated})

## Who OCEAN is
${E.def.en}

${E.def.es}

${E.def.zh}

- Brand: OCEAN (registered trademark). Legal name: ${E.legalName}.
- Category: AI-native agency for software solutions, development and systematic marketing.
- Base: Cali, Colombia. Serves Miami and South Florida, the Washington, D.C. metro area (DC, Maryland, Virginia) and Cartagena and the rest of Colombia, remotely, in English and Spanish (Chinese for written contact).
- Founder and CEO: ${E.founder}.
- Team by role: agentic and web development, project management, content and editing, customer care, operations (partner), and an intern.

## Services (English)
${svcEn}

## Servicios (español)
${svcEs}

## Products made in-house
${prods}

## Live demos on the site (sample data, fictitious businesses)
- Faro test calls: a hotel in Cartagena (Spanish) and an HVAC company in Miami (English) — ${S}/#llamada and ${S}/en#llamada
- OCEAN LAB: a WhatsApp agent, a drag-and-drop client board, a live quoter and a document that builds itself — ${S}/#lab

## Work in production
${worksEn.map((o) => `### ${o.nombre}\n- ${o.tipo}${o.lugar ? ` · ${o.lugar}` : ''}\n- ${o.linea}\n- ${o.ficha || ''}\n- Live: ${o.url}`).join('\n\n')}

## Regions
### Miami and South Florida
AI receptionists for home services, HVAC, contractors and property services; live quoting (including Miami-Dade hurricane options); Business OS; bilingual websites and systematic marketing. Page: ${S}/miami
### Washington, D.C., Maryland and Virginia
Immersive websites that still rank, AI receptionists, Business OS and systematic marketing. Work in the area: Humberto Garcés, Qora, 332 4th Street SE, Wangara. Page: ${S}/washington-dc
### Cartagena and Colombia
Faro for hotels and tour operators, WhatsApp agents, Business OS for distributors and builders, and systematic marketing. Page: ${S}/cartagena

## Channels
${channels}
- WeChat: coming soon.

## Language versions
${langs}

## Honesty notes
- The intro film on the website was created with AI. Work pieces are screenshots of live sites. Demo calls use fictitious businesses and AI-generated voices; demo data is sample data.
- OCEAN does not publish prices, client metrics or testimonials that have not been approved.
`,
)
