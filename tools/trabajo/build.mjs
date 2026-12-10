import { readFileSync } from 'node:fs'
/**
 * Genera trabajo.html (El archipiélago) desde contenido.mjs. No se edita a mano: se cambia el contenido y se corre
 *   node tools/trabajo/build.mjs
 * Si cambia el script de arranque, el build de Vite pide su hash nuevo en vercel.json (bootScriptCSP).
 */
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'
import { UPDATED, INTRO, CROSS, END, NOTE, ISLAS } from './contenido.mjs'

const ROOT = fileURLToPath(new URL('../../', import.meta.url))
const SITE = 'https://www.oceanindustries.com.co'
const WA = '573122766853'
const CAL = 'https://cal.com/ocean-industries-2e5al7/agenda-demo-gratuita'

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
/** texto trilingüe: data-es / data-en / data-pt y el español dentro */
const tri = (o) => `data-es="${esc(o.es)}" data-en="${esc(o.en)}" data-pt="${esc(o.pt)}"`
const triAria = (o) => `data-es-aria="${esc(o.es)}" data-en-aria="${esc(o.en)}" data-pt-aria="${esc(o.pt)}" aria-label="${esc(o.es)}"`
const triAlt = (o) => `data-es-alt="${esc(o.es)}" data-en-alt="${esc(o.en)}" data-pt-alt="${esc(o.pt)}" alt="${esc(o.es)}"`
const span = (o, cls = '') => `<span${cls ? ` class="${cls}"` : ''} ${tri(o)}>${esc(o.es)}</span>`

const ICO_WA =
  '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.64.08-.3-.15-1.26-.47-2.39-1.48-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.18.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.61-.92-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.07c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.7.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2-1.41.25-.7.25-1.29.18-1.41-.08-.13-.28-.2-.57-.35m-5.42 7.4A9.87 9.87 0 0 1 7.02 20.4l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.89-9.88 2.64 0 5.12 1.03 6.99 2.9a9.83 9.83 0 0 1 2.89 6.99c0 5.45-4.44 9.88-9.89 9.88M20.46 3.49A11.82 11.82 0 0 0 12.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.3-1.65a11.88 11.88 0 0 0 5.69 1.45c6.55 0 11.89-5.34 11.89-11.89 0-3.18-1.24-6.17-3.48-8.42"/></svg>'
const ICO_GO =
  '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M7 17 17 7M9 7h8v8" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>'
const ICO_ARROW =
  '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 12h13M13 6.5 18.5 12 13 17.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>'

const TITLE = {
  es: 'Trabajo: software en producción | OCEAN',
  en: 'Work: software in production | OCEAN',
  pt: 'Trabalho: software em produção | OCEAN',
}
const DESC =
  'El archipiélago de luces de OCEAN: siete sistemas en producción en Colombia y Miami, de la órbita a la calle. METIQ, Naidikó, Álvaro Arroyo, Pleamar, Súper Machi, Sancho y Outstanding.'

const CARTA = JSON.parse(readFileSync(new URL('../../public/america/carta.json', import.meta.url), 'utf8'))

const pad = (n) => String(n).padStart(2, '0')

function isle(s, i) {
  return `
      <section class="isle" id="${s.id}" data-stop data-isle="${i}" data-side="${s.side}" aria-labelledby="${s.id}-t">
        <div class="isle__hold">
          <article class="isle__panel">
            <p class="isle__k"><span class="isle__n">${pad(i + 1)}</span>${span(s.k)}</p>
            <h2 class="isle__name" id="${s.id}-t">${esc(s.name)}</h2>
            <p class="isle__lead" ${tri(s.lead)}>${esc(s.lead.es)}</p>
            <ul class="isle__parts" ${triAria({ es: 'Lo que corre', en: 'What runs', pt: 'O que roda' })}>
${s.parts.map((p) => `              <li ${tri(p)}>${esc(p.es)}</li>`).join('\n')}
            </ul>
            <p class="isle__state"><i aria-hidden="true"></i>${span(s.state)}</p>
            <a class="isle__go" href="${s.url}" target="_blank" rel="noopener" data-visit="${s.id}">${span(s.link)}${ICO_GO}</a>
          </article>
          <figure class="isle__shots">
            <img class="isle__desk" src="/trabajo/${s.id}-960.webp" srcset="/trabajo/${s.id}-960.webp 960w, /trabajo/${s.id}-1440.webp 1440w" sizes="(min-width: 900px) 52vw, 92vw" width="1440" height="900" loading="lazy" decoding="async" ${triAlt(s.alt)} />
            <img class="isle__tel" src="/trabajo/${s.id === 'supermachi' ? 'supermachimenu' : s.id}-tel.webp" width="540" height="1169" loading="lazy" decoding="async" alt="" />
          </figure>
        </div>
      </section>`
}

const ld = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'CollectionPage',
      '@id': `${SITE}/trabajo`,
      url: `${SITE}/trabajo`,
      name: TITLE.es,
      description: DESC,
      inLanguage: 'es',
      dateModified: UPDATED,
      isPartOf: { '@id': `${SITE}/#org` },
      mainEntity: {
        '@type': 'ItemList',
        itemListElement: ISLAS.map((s, i) => ({ '@type': 'ListItem', position: i + 1, name: s.name, url: s.url })),
      },
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'OCEAN', item: `${SITE}/` },
        { '@type': 'ListItem', position: 2, name: 'Trabajo', item: `${SITE}/trabajo` },
      ],
    },
  ],
}

const BOOT = `
      try {
        var d = document.documentElement, n = navigator, c = n.connection || {}
        d.classList.add('js')
        var rm = matchMedia('(prefers-reduced-motion: reduce)').matches
        if (rm) d.classList.add('no-motion')
        var l = localStorage.getItem('ocean-lang')
        if (l === 'en' || l === 'pt') d.setAttribute('data-lang-pending', l)
        var gl = document.createElement('canvas').getContext('webgl2')
        if (!rm && gl && !c.saveData && !/(^|-)2g$/.test(c.effectiveType || '') && !/[?&]plano\\b/.test(location.search)) d.classList.add('arch-3d')
      } catch (e) {}
    `

const html = `<!doctype html>
<html lang="es" data-title-es="${esc(TITLE.es)}" data-title-en="${esc(TITLE.en)}" data-title-pt="${esc(TITLE.pt)}">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
    <title>${esc(TITLE.es)}</title>
    <meta name="description" content="${esc(DESC)}" />
    <link rel="canonical" href="__SITE_URL__/trabajo" />
    <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1" />
    <meta name="theme-color" content="#03060C" />
    <meta name="color-scheme" content="dark" />
    <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
    <link rel="icon" href="/favicon-32.png" sizes="32x32" type="image/png" />
    <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="OCEAN" />
    <meta property="og:url" content="__SITE_URL__/trabajo" />
    <meta property="og:title" content="${esc(TITLE.es)}" />
    <meta property="og:description" content="${esc(DESC)}" />
    <meta property="og:image" content="__SITE_URL__/og.jpg" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:locale" content="es_CO" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${esc(TITLE.es)}" />
    <meta name="twitter:description" content="${esc(DESC)}" />
    <meta name="twitter:image" content="__SITE_URL__/og.jpg" />
    <style>
      html { background: #03060c; color: #e0e7ed; }
      body { margin: 0; }
    </style>
    <script data-ocean-boot>${BOOT}</script>
    <script type="application/ld+json">${JSON.stringify(ld)}</script>
    <script type="module" src="/src/trabajo.ts"></script>
  </head>
  <body class="tb">
    <a class="skip" href="#contenido" ${tri({ es: 'Saltar al contenido', en: 'Skip to content', pt: 'Pular para o conteúdo' })}>Saltar al contenido</a>
    <div class="grain" aria-hidden="true"></div>

    <header class="tb-bar">
      <a class="tb-bar__brand" href="/" ${triAria({ es: 'OCEAN, al inicio', en: 'OCEAN, home', pt: 'OCEAN, início' })}><!--LOGO:tb-bar__logo--></a>
      <nav class="tb-bar__nav" ${triAria({ es: 'Principal', en: 'Main', pt: 'Principal' })}>
        <a href="/servicios" ${tri({ es: 'Servicios', en: 'Services', pt: 'Serviços' })}>Servicios</a>
        <a href="/trabajo" aria-current="page" ${tri({ es: 'Trabajo', en: 'Work', pt: 'Trabalho' })}>Trabajo</a>
        <a href="/#book" ${tri({ es: 'Agenda', en: 'Book a call', pt: 'Agenda' })}>Agenda</a>
      </nav>
      <div class="tb-bar__tools">
        <div class="lang" role="group" ${triAria({ es: 'Idioma', en: 'Language', pt: 'Idioma' })}>
          <button type="button" data-lang="es" aria-pressed="true" lang="es">ES</button>
          <button type="button" data-lang="en" aria-pressed="false" lang="en">EN</button>
          <button type="button" data-lang="pt" aria-pressed="false" lang="pt">PT</button>
        </div>
        <a class="btn btn--primary btn--sm tb-bar__cta" data-wa="casos" href="https://wa.me/${WA}" target="_blank" rel="noopener">${ICO_WA}${span({ es: 'Escríbenos', en: 'Message us', pt: 'Fale conosco' })}</a>
      </div>
    </header>

    <div class="arch-stage" aria-hidden="true">
      <canvas class="arch-canvas"></canvas>
      <div class="arch-tags">
${ISLAS.map((s, i) => `        <span class="arch-tag"><b>${pad(i + 1)}</b>${esc(s.name)}</span>`).join('\n')}
        <span class="arch-tag arch-tag--you" data-you-tag>${span({ es: 'Tú', en: 'You', pt: 'Você' })}</span>
      </div>
      <div class="arch-veil"></div>
    </div>

    <p class="arch-read" aria-hidden="true"><span class="arch-read__n" data-read-n>00 / 07</span><span class="arch-read__t" data-read-t></span><span class="arch-read__c" data-read-c></span></p>

    <nav class="carta" ${triAria({ es: 'Mapa del archipiélago de luces', en: 'Map of the archipelago of lights', pt: 'Mapa do arquipélago de luzes' })} data-js-only>
      <p class="carta__k">${span({ es: 'Mapa', en: 'Map', pt: 'Mapa' })}<span class="carta__r" data-carta-r></span></p>
      <svg class="carta__map" viewBox="0 0 ${CARTA.w} ${CARTA.h}" data-carta data-box="${CARTA.box.join(',')}"><path class="carta__america" d="${CARTA.d}"/></svg>
    </nav>

    <main class="arch" id="contenido">
      <section class="arch-intro" data-stop>
        <div class="arch-intro__hold">
          <div class="arch-intro__in head">
            <p class="label">${span(INTRO.label)}</p>
            <h1 class="arch-intro__title" data-reveal><span class="ln">${span(INTRO.title)}</span></h1>
            <p class="arch-intro__lead" data-rv ${tri(INTRO.lead)}>${esc(INTRO.lead.es)}</p>
            <dl class="arch-intro__facts" data-rv>
${INTRO.facts.map((f) => `              <div><dt>${f.n}</dt><dd ${tri(f.t)}>${esc(f.t.es)}</dd></div>`).join('\n')}
            </dl>
            <p class="arch-intro__hint" aria-hidden="true">${span(INTRO.hint)}<i></i></p>
          </div>
        </div>
      </section>
${ISLAS.slice(0, 3).map((s, i) => isle(s, i)).join('\n')}

      <section class="arch-cross" data-stop aria-labelledby="cruce-t">
        <div class="arch-cross__hold">
          <div class="arch-cross__in">
            <p class="label">${span(CROSS.label)}</p>
            <h2 class="arch-cross__title" id="cruce-t" ${tri(CROSS.title)}>${esc(CROSS.title.es)}</h2>
            <p class="arch-cross__text" ${tri(CROSS.text)}>${esc(CROSS.text.es)}</p>
          </div>
        </div>
      </section>
${ISLAS.slice(3).map((s, i) => isle(s, i + 3)).join('\n')}

      <section class="arch-end" id="zarpa" data-stop aria-labelledby="zarpa-t">
        <div class="arch-end__hold">
          <div class="arch-end__in head">
            <p class="label">${span(END.label)}</p>
            <h2 class="arch-end__title" id="zarpa-t" data-reveal><span class="ln">${span(END.title)}</span></h2>
            <p class="arch-end__text" data-rv ${tri(END.text)}>${esc(END.text.es)}</p>
            <div class="arch-end__actions" data-rv>
              <a class="btn btn--primary" data-wa="casos" href="https://wa.me/${WA}" target="_blank" rel="noopener">${ICO_WA}${span(END.wa)}</a>
              <a class="btn btn--line" href="${CAL}" target="_blank" rel="noopener">${span(END.cal)}${ICO_ARROW}</a>
              <a class="arch-end__svc" href="/servicios">${span(END.svc)}</a>
            </div>
          </div>
        </div>
      </section>
    </main>

    <footer class="tb-foot">
      <a class="tb-foot__brand" href="/" ${triAria({ es: 'OCEAN, al inicio', en: 'OCEAN, home', pt: 'OCEAN, início' })}><!--LOGO_R:tb-foot__logo--></a>
      <p class="tb-foot__note" ${tri(NOTE)}>${esc(NOTE.es)}</p>
      <nav class="tb-foot__nav" ${triAria({ es: 'Pie de página', en: 'Footer', pt: 'Rodapé' })}>
        <a href="/" ${tri({ es: 'Inicio', en: 'Home', pt: 'Início' })}>Inicio</a>
        <a href="/servicios" ${tri({ es: 'Servicios', en: 'Services', pt: 'Serviços' })}>Servicios</a>
        <a href="/privacidad" ${tri({ es: 'Privacidad', en: 'Privacy', pt: 'Privacidade' })}>Privacidad</a>
      </nav>
      <p class="tb-foot__legal">© 2026 Ocean Industries · OCEAN®</p>
    </footer>
  </body>
</html>
`

writeFileSync(resolve(ROOT, 'trabajo.html'), html)
console.log('trabajo.html escrito')
