/**
 * La cáscara de las páginas internas (v18): la cabeza, la barra con su menú, el pie y el botón de contacto. Una sola
 * fuente para las soluciones, las ciudades, la empresa, la privacidad y el 404, con la letra y los colores de la portada.
 */
import { E, ldScript } from '../v17/entidad.mjs'

// «50 %» no se parte entre dos líneas
export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/(\d) %/g, '$1\u00a0%')
export const wa = (txt) => `${E.whatsappHref}?text=${encodeURIComponent(txt)}`

/** los enlaces y las palabras que se repiten en todas las páginas */
export const U = {
  es: {
    home: '/?lang=es', skip: 'Ir al contenido', inicio: 'OCEAN, inicio', menu: 'Menú', secciones: 'Secciones', langs: 'Idioma', enPie: 'pie de página',
    reservar: 'Reservar cita', escribir: 'Escríbenos', privacidad: '/privacidad',
    barra: [['/agentes-ia', 'Agentes de IA'], ['/software-empresarial', 'Software'], ['/desarrollo-web', 'Desarrollo web'], ['/marketing-crecimiento', 'Marketing'], ['/proyectos', 'Proyectos'], ['/sobre-ocean', 'Empresa']],
    menuExtra: [['/soluciones', 'Todas las soluciones'], ['/?lang=es#lab', 'Demos'], ['#contacto', 'Contacto']],
    pie: [
      ['Soluciones', [['/agentes-ia', 'Agentes de IA'], ['/software-empresarial', 'Software a la medida'], ['/desarrollo-web', 'Desarrollo web'], ['/marketing-crecimiento', 'Marketing estratégico'], ['/soluciones', 'Todas las soluciones']]],
      ['Por negocio', [['/clinicas-esteticas', 'Clínicas estéticas'], ['/contratistas', 'Contratistas'], ['/seguimiento-cotizaciones', 'Empresas que cotizan'], ['/empresas', 'Empresas medianas y grandes']]],
      ['Empresa', [['/sobre-ocean', 'Qué es OCEAN'], ['/como-trabajamos', 'Cómo trabajamos'], ['/proyectos', 'Proyectos'], ['/guia-probar-agente-ia', 'Guía: probar un agente de IA'], ['/?lang=es#innovacion', 'Innovación'], ['/?lang=es#founder-credentials-h', 'Conoce nuestra trayectoria']]],
      ['Dónde trabajamos', [['/cali', 'Cali'], ['/cartagena', 'Cartagena'], ['/miami-es', 'Miami']]],
    ],
    ruta: 'Ruta', portada: 'Inicio', soluciones: ['/soluciones', 'Soluciones'], actualizada: 'Página actualizada el',
    contacto: 'Contacto', llamada: 'Llamada o SMS (EE. UU.)', correo: 'Correo', fundada: 'Fundada en', privTxt: 'Privacidad',
    mar: '<span>De lo más alto</span> <em>a lo más profundo.</em>',
    ia: 'Las capturas de los trabajos son de sitios en línea. Las demostraciones usan negocios ficticios, datos de ejemplo y voces generadas con IA.',
  },
  en: {
    home: '/en', skip: 'Skip to content', inicio: 'OCEAN, home', menu: 'Menu', secciones: 'Sections', langs: 'Language', enPie: 'footer',
    reservar: 'Book a call', escribir: 'Book a call', privacidad: '/privacy',
    barra: [['/ai-agents', 'AI agents'], ['/business-software', 'Software'], ['/web-development', 'Web development'], ['/growth-marketing', 'Marketing'], ['/projects', 'Projects'], ['/about-ocean', 'Company']],
    menuExtra: [['/solutions', 'All solutions'], ['/en#lab', 'Demos'], ['#contacto', 'Contact']],
    pie: [
      ['Solutions', [['/ai-agents', 'AI agents'], ['/business-software', 'Custom software'], ['/web-development', 'Web development'], ['/growth-marketing', 'Strategic marketing'], ['/solutions', 'All solutions']]],
      ['By business', [['/aesthetic-clinics', 'Med spas and clinics'], ['/contractors', 'Contractors'], ['/sales-automation', 'Companies that quote'], ['/mid-size-companies', 'Mid-size and large companies']]],
      ['Company', [['/about-ocean', 'About OCEAN'], ['/how-we-work', 'How we work'], ['/projects', 'Projects'], ['/ai-agent-checklist', 'Guide: testing an AI agent'], ['/en#innovacion', 'Innovation'], ['/en#founder-credentials-h', 'Explore our leadership']]],
      ['Where we work', [['/miami', 'Miami'], ['/cartagena-en', 'Cartagena']]],
    ],
    ruta: 'Breadcrumb', portada: 'Home', soluciones: ['/solutions', 'Solutions'], actualizada: 'Page updated on',
    contacto: 'Contact', llamada: 'Call or text (US)', correo: 'Email', fundada: 'Founded in', privTxt: 'Privacy',
    mar: '<span>From the highest</span> <em>to the deepest.</em>',
    ia: 'Project screenshots are of live sites. Demos use fictional businesses, sample data and AI-generated voices.',
  },
}

export const ICONO = {
  wa: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2a8.8 8.8 0 0 0-7.6 13.2L3.2 20.8l4.5-1.2A8.8 8.8 0 1 0 12 3.2Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M9.2 8.4c.3-.4.8-.4 1 0l.7 1.4c.1.3 0 .6-.2.8l-.4.4a5.6 5.6 0 0 0 2.7 2.7l.4-.4c.2-.2.5-.3.8-.2l1.4.7c.4.2.4.7 0 1-.6.6-1.5.9-2.3.6a8 8 0 0 1-4.7-4.7c-.3-.8 0-1.7.6-2.3Z" fill="currentColor"/></svg>',
  cal: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5.5" width="16" height="14" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
  oir: '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="i-on" d="M8.5 5.6v12.8a.9.9 0 0 0 1.38.76l9.9-6.4a.9.9 0 0 0 0-1.52l-9.9-6.4a.9.9 0 0 0-1.38.76Z" fill="currentColor"/><path class="i-off" d="M7.6 5.5h2.6a.7.7 0 0 1 .7.7v11.6a.7.7 0 0 1-.7.7H7.6a.7.7 0 0 1-.7-.7V6.2a.7.7 0 0 1 .7-.7Zm6.2 0h2.6a.7.7 0 0 1 .7.7v11.6a.7.7 0 0 1-.7.7h-2.6a.7.7 0 0 1-.7-.7V6.2a.7.7 0 0 1 .7-.7Z" fill="currentColor"/></svg>',
  flecha: '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M3 7h8M7 3l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  menu: '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 8h16M4 16h16" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
}

const fuera = ' target="_blank" rel="noopener"'
export const enlace = (href, txt, extra = '') => `<a href="${esc(href)}"${/^https:/.test(href) ? fuera : ''}${extra}>${txt}</a>`

/**
 * @param {{ lang: 'es'|'en', path: string, title: string, description?: string, robots?: string, alternates?: string,
 *   og?: string, ld?: object, grupo: string, identidad?: { sector: string, producto: string, origen: string } | null }} p
 *   `identidad` (content/paginas/demos.mjs) queda en <html>: de ahí la toman la medición y el formulario. Las páginas que la llevan son las
 *   de producto y suman su hoja de estilos; las demás no la descargan
 */
export function cabeza(p) {
  if (p.title.length > 60) throw new Error(`[paginas] título largo (${p.title.length}): ${p.title}`)
  if (p.description && p.description.length > 165) throw new Error(`[paginas] descripción larga (${p.description.length}): ${p.path}`)
  const og = p.og || (p.lang === 'es' ? 'inicio-es' : 'inicio-en')
  return `<!doctype html>
<!-- generado por tools/v17/seo.mjs (plantilla en tools/v18): no editar a mano -->
<html lang="${p.lang}" data-pagina="${p.grupo}"${p.identidad ? ` data-sector="${p.identidad.sector}" data-producto="${p.identidad.producto}" data-origen="${p.identidad.origen}"` : ''}>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
    <title>${esc(p.title)}</title>
    ${p.description ? `<meta name="description" content="${esc(p.description)}" />\n    ` : ''}<meta name="robots" content="${p.robots || 'index, follow, max-image-preview:large, max-snippet:-1'}" />
    ${p.path ? `<link rel="canonical" href="__SITE_URL__${p.path}" />\n    ` : ''}${p.alternates ? p.alternates + '\n    ' : ''}<meta name="theme-color" content="#F4F2EC" />
    <meta name="color-scheme" content="light" />
    <link rel="icon" href="/favicon.ico" sizes="48x48" />
    <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
    <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
    <link rel="manifest" href="/site.webmanifest" />
    ${p.path ? `<meta property="og:type" content="website" />
    <meta property="og:site_name" content="${E.sitio}" />
    <meta property="og:url" content="__SITE_URL__${p.path}" />
    <meta property="og:title" content="${esc(p.title)}" />
    ${p.description ? `<meta property="og:description" content="${esc(p.description)}" />\n    ` : ''}<meta property="og:image" content="__SITE_URL__/og/${og}.jpg" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="${esc(p.ogAlt || p.title)}" />
    <meta property="og:locale" content="${p.lang === 'en' ? 'en_US' : 'es_CO'}" />
    <meta name="twitter:card" content="summary_large_image" />
    ` : ''}${p.ld ? ldScript(p.ld) + '\n    ' : ''}<script type="speculationrules">{"prefetch":[{"where":{"and":[{"href_matches":"/*"},{"not":{"href_matches":"/api/*"}},{"not":{"selector_matches":"[target=_blank]"}}]},"eagerness":"moderate"}]}</script>
    <script type="module" src="/src/v18/interna.ts"></script>
    ${p.identidad ? '<link rel="stylesheet" href="/src/v21/producto.css" />\n  ' : ''}</head>
`
}

export function barra({ lang, path, langNav, contacto = true, reserva = E.booking }) {
  const u = U[lang]
  const a = ([href, t]) => `<a href="${href}"${href === path ? ' aria-current="page"' : ''}>${t}</a>`
  const extra = u.menuExtra.filter(([h]) => contacto || h !== '#contacto')
  return `    <a class="skip" href="#main">${u.skip}</a>
    <header class="ln-nav">
      <a class="ln-nav__logo" href="${u.home}" aria-label="${u.inicio}"><!--LOGO:ln-nav__svg--></a>
      <div class="ln-nav__end">
        <nav class="ln-nav__links" aria-label="${u.secciones}">${u.barra.map(a).join('')}</nav>
        <nav class="ln-langs" aria-label="${u.langs}">${langNav}</nav>
        <a class="ln-nav__cta" href="${esc(reserva)}"${fuera}>${u.reservar}</a>
        <details class="ln-menu" data-menu><summary aria-label="${u.menu}">${ICONO.menu}</summary><nav aria-label="${u.menu}">${[...u.barra, ...extra].map(a).join('')}<a class="mn__cta" href="${esc(reserva)}"${fuera}>${u.reservar}</a></nav></details>
      </div>
    </header>
`
}

/** el canal principal del idioma, siempre a un toque; cede el paso al texto igual que en la portada */
export function dock(lang, mensaje, reserva = E.booking) {
  const u = U[lang]
  const [href, icono] = lang === 'es' ? [wa(mensaje), ICONO.wa] : [reserva, ICONO.cal]
  return `    <aside class="dock" data-dock-bar aria-label="${u.contacto}"><a class="dock__cal" href="${esc(href)}"${fuera} aria-label="${u.escribir}">${icono}<span>${u.escribir}</span></a></aside>
`
}

/** el canal que se usa en cada mercado va primero: WhatsApp en español, la línea de Estados Unidos en inglés (como en la portada) */
export const deLaCasa = (lang, whatsapp, linea) => (lang === 'es' ? [whatsapp, linea] : [linea, whatsapp]).join('\n          ')

/** 2026-12-24 → «24 de diciembre de 2026» o «December 24, 2026» */
export const fechaLarga = (iso, lang) => new Intl.DateTimeFormat(lang === 'es' ? 'es-CO' : 'en-US', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(`${iso}T12:00:00Z`))

export function pie({ lang, langNav, mensaje, actualizado, correo = `mailto:${E.email}` }) {
  const u = U[lang]
  return `    <footer class="ln-foot">
      <p class="ln-sea" aria-hidden="true">${u.mar}</p>
      <div class="ln-foot__cols">
        ${u.pie.map(([h, l]) => `<nav aria-label="${h}, ${u.enPie}"><p class="ln-foot__h">${h}</p><ul>${l.map(([x, t]) => `<li>${enlace(x, t)}</li>`).join('')}</ul></nav>`).join('\n        ')}
        <div><p class="ln-foot__h">${u.contacto}</p><ul>
          ${deLaCasa(lang, `<li>${enlace(wa(mensaje), `WhatsApp <span class="nw">${E.whatsappText}</span>`)}</li>`, `<li>${enlace(`tel:${E.phoneUSHref}`, `${u.llamada} <span class="nw">${E.phoneUSText}</span>`)}</li>`)}
          <li>${enlace(correo, E.email)}</li>
        </ul></div>
      </div>
      <!--MAR:logo-sin-r-->
      <div class="ln-foot__base">
        <p>© <span data-anio>2026</span> ${E.legalName}</p>
        <p>${u.fundada} ${E.founded} · ${E.base.city}, Colombia</p>
        <p><a href="${u.privacidad}">${u.privTxt}</a></p>
${actualizado ? `        <p>${u.actualizada} <time datetime="${actualizado}">${fechaLarga(actualizado, lang)}</time></p>\n` : ''}        <nav class="ln-langs" aria-label="${u.langs}, ${u.enPie}">${langNav}</nav>
        <p class="ln-foot__ia">${u.ia}</p>
      </div>
    </footer>
`
}
