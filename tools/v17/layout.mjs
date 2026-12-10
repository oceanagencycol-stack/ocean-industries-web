/**
 * OCEAN v17 · el layout común: cabeza, barra, menú del teléfono, sprite de íconos, <main> y pie. Dueño: P0.
 *
 *   layout(ctx, { cuerpo }) → el documento HTML completo (texto)
 *
 * - Título, descripción, OG y JSON-LD: tools/v17/seo.mjs (P3): cabeza(ctx) → { titulo, descripcion, og }, ld(ctx).
 * - El botón «Agenda una demostración» lleva a #agenda si el cuerpo trae id="agenda"; si no, a la home + #agenda.
 * - El script de arranque es IDÉNTICO en todas las páginas: su hash va en script-src de vercel.json y el build falla si
 *   no coincide (plugin bootScriptCSP de vite.config.ts).
 * - La marca sale de marca/v3/ por los marcadores <!--LOGO:…--> y <!--LOGO_R:…--> (plugin oceanBrand): no se redibuja.
 * - Todo el texto sale de content/v17/comun.mjs.
 */
import * as seo from './seo.mjs'

/** Script de arranque (PLAN §7, P0 §4): .js antes del primer cuadro y .no-motion por preferencia o pausa guardada. */
export const ARRANQUE =
  "try{var d=document.documentElement;d.classList.add('js');var m=matchMedia('(prefers-reduced-motion: reduce)').matches,p=null;try{p=localStorage.getItem('ocean-motion-paused')}catch(e){}if(m||p==='1')d.classList.add('no-motion')}catch(e){}"

/** Sprite de íconos dibujados en línea (PLAN §6). Uso: ctx.icono('flecha'). */
const SPRITE =
  '<svg class="sprite" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">' +
  '<symbol id="i-flecha" viewBox="0 0 16 16"><path d="M2.5 8h10M8.5 3.5 13 8l-4.5 4.5" fill="none" stroke="currentColor" stroke-width="1.6"/></symbol>' +
  '<symbol id="i-play" viewBox="0 0 16 16"><path d="M4.5 2.6v10.8L13.2 8z" fill="currentColor"/></symbol>' +
  '<symbol id="i-pausa" viewBox="0 0 16 16"><path d="M4 3h2.6v10H4zm5.4 0H12v10H9.4z" fill="currentColor"/></symbol>' +
  '<symbol id="i-microfono" viewBox="0 0 16 16"><path d="M8 1.6a2.4 2.4 0 0 1 2.4 2.4v3.6a2.4 2.4 0 0 1-4.8 0V4A2.4 2.4 0 0 1 8 1.6Z" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M3.4 7.4a4.6 4.6 0 0 0 9.2 0M8 12v2.6" fill="none" stroke="currentColor" stroke-width="1.4"/></symbol>' +
  '<symbol id="i-whatsapp" viewBox="0 0 24 24"><path fill="currentColor" d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.64.08-.3-.15-1.26-.47-2.39-1.48-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.18.2-.3.3-.5.1-.2.05-.38-.03-.52-.07-.15-.67-1.62-.92-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.07c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.7.63.71.22 1.36.19 1.87.12.57-.09 1.76-.72 2-1.41.25-.7.25-1.29.18-1.41-.08-.13-.27-.2-.57-.35m-5.42 7.4h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.89-9.88 2.64 0 5.12 1.03 6.99 2.9a9.82 9.82 0 0 1 2.89 6.99c0 5.45-4.44 9.88-9.88 9.88m8.41-18.3A11.82 11.82 0 0 0 12.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.3-1.65a11.88 11.88 0 0 0 5.69 1.45h.01c6.55 0 11.89-5.34 11.89-11.89a11.82 11.82 0 0 0-3.48-8.41Z"/></symbol>' +
  '<symbol id="i-menu" viewBox="0 0 18 18"><path d="M2 5h14M2 9h14M2 13h14" fill="none" stroke="currentColor" stroke-width="1.5"/></symbol>' +
  '<symbol id="i-cerrar" viewBox="0 0 18 18"><path d="m4 4 10 10M14 4 4 14" fill="none" stroke="currentColor" stroke-width="1.5"/></symbol>' +
  '</svg>'

const LOCALE = { es: 'es_CO', en: 'en_US' }

/** JSON dentro de <script>: sin «</script>» posible. */
function jsonSeguro(v) {
  return (typeof v === 'string' ? v : JSON.stringify(v)).replace(/</g, '\\u003c')
}

function cabeza(ctx, { indexable }) {
  const { esc, sitio } = ctx
  const c = seo.cabeza(ctx)
  const ld = seo.ld(ctx)
  const url = ctx.ruta ? ctx.abs(ctx.ruta) : null
  const lineas = [
    '<meta charset="utf-8" />',
    '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />',
    `<title>${esc(c.titulo)}</title>`,
    `<meta name="description" content="${esc(c.descripcion)}" />`,
  ]
  if (url) lineas.push(`<link rel="canonical" href="${esc(url)}" />`)
  // hreflang solo cuando la página tiene dos URL (privacidad es una sola, con la sección en inglés dentro)
  const r = sitio.RUTAS[ctx.pagina]
  if (url && r && r.es !== r.en) {
    lineas.push(
      `<link rel="alternate" hreflang="es" href="${esc(ctx.abs(r.es))}" />`,
      `<link rel="alternate" hreflang="en" href="${esc(ctx.abs(r.en))}" />`,
      `<link rel="alternate" hreflang="x-default" href="${esc(ctx.abs(r.es))}" />`,
    )
  }
  lineas.push(
    `<meta name="robots" content="${indexable ? 'index, follow, max-image-preview:large, max-snippet:-1' : 'noindex, follow'}" />`,
    '<meta name="theme-color" content="#05080B" />',
    '<meta name="color-scheme" content="dark light" />',
    '<link rel="icon" href="/favicon.svg" type="image/svg+xml" />',
    '<link rel="icon" href="/favicon-32.png" sizes="32x32" type="image/png" />',
    '<link rel="apple-touch-icon" href="/apple-touch-icon.png" />',
    '<link rel="manifest" href="/site.webmanifest" />',
  )
  if (c.og) {
    const img = c.og.imagen ? ctx.abs(c.og.imagen) : null
    lineas.push(
      '<meta property="og:type" content="website" />',
      '<meta property="og:site_name" content="OCEAN" />',
      url ? `<meta property="og:url" content="${esc(url)}" />` : '',
      `<meta property="og:title" content="${esc(c.og.titulo ?? c.titulo)}" />`,
      `<meta property="og:description" content="${esc(c.og.descripcion ?? c.descripcion)}" />`,
      img ? `<meta property="og:image" content="${esc(img)}" />` : '',
      img && c.og.ancho ? `<meta property="og:image:width" content="${c.og.ancho}" />` : '',
      img && c.og.alto ? `<meta property="og:image:height" content="${c.og.alto}" />` : '',
      img && c.og.alt ? `<meta property="og:image:alt" content="${esc(c.og.alt)}" />` : '',
      `<meta property="og:locale" content="${LOCALE[ctx.idioma]}" />`,
      `<meta property="og:locale:alternate" content="${LOCALE[ctx.otro]}" />`,
      '<meta name="twitter:card" content="summary_large_image" />',
      `<meta name="twitter:title" content="${esc(c.og.titulo ?? c.titulo)}" />`,
      `<meta name="twitter:description" content="${esc(c.og.descripcion ?? c.descripcion)}" />`,
      img ? `<meta name="twitter:image" content="${esc(img)}" />` : '',
    )
  }
  lineas.push(
    // anti-FOUC: el fondo y el color existen antes de que llegue el CSS
    '<style>html{background:#05080B;color:#fff}</style>',
    `<script data-ocean-boot>${ARRANQUE}</script>`,
    '<script type="module" src="/src/v17/main.ts"></script>',
  )
  if (ld) lineas.push(`<script type="application/ld+json">${jsonSeguro(ld)}</script>`)
  return lineas.filter(Boolean).join('\n    ')
}

function barra(ctx, { anclaAgenda }) {
  const { t, plano, enlace, pagina, idioma, otro, alterna, icono } = ctx
  const enlaces = ['frontdesk', 'businessos', 'lab']
    .map((p) => {
      const actual = p === pagina ? ' aria-current="page"' : ''
      return `<a href="${enlace(p)}"${actual}>${t('comun', `barra.${p}`)}</a>`
    })
    .join('')
  const idiomaA =
    `<a class="barra__idioma" href="${alterna}" hreflang="${otro}" aria-label="${plano('comun', 'barra.idiomaAria')}">` +
    `<span lang="${otro}">${t('comun', 'barra.idiomaCorto')}</span></a>`
  const menu =
    `<nav class="menu" id="menu" aria-label="${plano('comun', 'barra.menu')}" hidden data-menu>` +
    `<ul class="menu__lista">${['frontdesk', 'businessos', 'lab']
      .map((p) => `<li><a href="${enlace(p)}"${p === pagina ? ' aria-current="page"' : ''}>${t('comun', `barra.${p}`)}</a></li>`)
      .join('')}</ul>` +
    '<ul class="menu__otros">' +
    `<li><a href="${alterna}" hreflang="${otro}" lang="${otro}">${t('comun', 'barra.idioma')}</a></li>` +
    `<li><a href="https://wa.me/${ctx.sitio.CONTACTO.whatsapp}" rel="noopener" target="_blank">${icono('whatsapp')}${t('comun', 'cta.whatsapp')}</a></li>` +
    '</ul></nav>'
  return (
    `<a class="saltar" href="#contenido">${t('comun', 'saltar')}</a>\n` +
    '<header class="barra" data-barra>' +
    `<a class="barra__marca" href="${enlace('home')}" aria-label="${plano('comun', 'marcaAria')}"><!--LOGO:barra__logo--></a>` +
    `<nav class="barra__nav" aria-label="${plano('comun', 'barra.aria')}">${enlaces}${idiomaA}</nav>` +
    `<a class="btn btn--pri barra__cta" href="${anclaAgenda}" data-cta="barra">` +
    `<span class="largo">${t('comun', 'cta.demo')}</span><span class="corto">${t('comun', 'cta.demoCorto')}</span></a>` +
    `<button class="barra__menu" type="button" aria-expanded="false" aria-controls="menu" aria-label="${plano('comun', 'barra.menu')}" ` +
    `data-menu-boton data-abrir="${plano('comun', 'barra.menu')}" data-cerrar="${plano('comun', 'barra.cerrar')}">` +
    `${icono('menu', 'i--abrir')}${icono('cerrar', 'i--cerrar')}</button>` +
    menu +
    '</header>'
  )
}

function pie(ctx) {
  const { t, plano, enlace, otro, alterna, sitio, idioma } = ctx
  const C = sitio.CONTACTO
  const ext = 'rel="noopener" target="_blank"'
  const priv = idioma === 'en' ? '/privacidad#en' : '/privacidad'
  const li = (href, html, extra = '') => `<li><a href="${href}"${extra ? ' ' + extra : ''}>${html}</a></li>`
  return (
    '<footer class="pie">' +
    '<div class="ret pie__in">' +
    '<div class="pie__marca">' +
    `<a class="pie__marca-a" href="${enlace('home')}" aria-label="${plano('comun', 'marcaAria')}"><!--LOGO_R:pie__logo--></a>` +
    // el lema de la marca es en inglés en las dos versiones
    `<p class="pie__lema" lang="en">${t('comun', 'pie.lema')}</p>` +
    '</div>' +
    `<nav class="pie__col" aria-labelledby="pie-soluciones"><p class="pie__t" id="pie-soluciones">${t('comun', 'pie.soluciones')}</p><ul>` +
    li(enlace('frontdesk'), t('comun', 'barra.frontdesk')) +
    li(enlace('businessos'), t('comun', 'barra.businessos')) +
    li(enlace('lab'), t('comun', 'barra.lab')) +
    '</ul></nav>' +
    `<nav class="pie__col" aria-labelledby="pie-empresa"><p class="pie__t" id="pie-empresa">${t('comun', 'pie.empresa')}</p><ul>` +
    li(enlace('pagos'), t('comun', 'pie.enlaces.pagos')) +
    li(priv, t('comun', 'pie.enlaces.privacidad')) +
    li(alterna, t('comun', 'pie.enlaces.english'), `hreflang="${otro}" lang="${otro}"`) +
    '</ul></nav>' +
    `<div class="pie__col" role="group" aria-labelledby="pie-contacto"><p class="pie__t" id="pie-contacto">${t('comun', 'pie.contacto')}</p><ul>` +
    li(`https://wa.me/${C.whatsapp}`, t('comun', 'pie.whatsapp'), ext) +
    li(`tel:${C.usTel}`, t('comun', 'pie.usTel')) +
    li(C.instagram, t('comun', 'pie.instagram'), ext) +
    li(C.perfilGoogle, t('comun', 'pie.perfil'), ext) +
    '</ul></div>' +
    `<p class="pie__remoto">${t('comun', 'remoto')}</p>` +
    '<div class="pie__legal">' +
    `<p class="mono">${t('comun', 'pie.legal')}</p>` +
    `<p class="pie__ia">${t('comun', 'pie.ia')}</p>` +
    `<button class="pie__pausa" type="button" aria-pressed="false" data-pausa data-pausar="${plano('comun', 'pie.pausar')}" ` +
    `data-reanudar="${plano('comun', 'pie.reanudar')}">${t('comun', 'pie.pausar')}</button>` +
    '</div>' +
    '</div>' +
    '</footer>'
  )
}

/** El documento completo. */
export function layout(ctx, { cuerpo }) {
  const tieneAgenda = /\bid="agenda"/.test(cuerpo)
  const anclaAgenda = tieneAgenda ? '#agenda' : `${ctx.enlace('home')}#agenda`
  const indexable = ctx.pagina !== '404'
  return `<!doctype html>
<html lang="${ctx.idioma}">
  <head>
    ${cabeza(ctx, { indexable })}
  </head>
  <body data-pagina="${ctx.pagina}" data-idioma="${ctx.idioma}">
${SPRITE}
${barra(ctx, { anclaAgenda })}
<main id="contenido" tabindex="-1">
${cuerpo}
</main>
${pie(ctx)}
  </body>
</html>
`
}
