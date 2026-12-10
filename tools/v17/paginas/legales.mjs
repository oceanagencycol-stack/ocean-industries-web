/**
 * Las páginas legales: /privacidad (con la versión en inglés en la misma página, #en) y la 404 bilingüe que Vercel sirve
 * en cualquier ruta que no existe. Dueño: P0. Texto: content/v17/privacidad.mjs (P4) y content/v17/comun.mjs.
 *
 *   privacidad(ctx) → el cuerpo de /privacidad
 *   e404(ctx)       → el cuerpo de la 404 (todos los enlaces absolutos: se sirve en cualquier ruta)
 */
export function privacidad(ctx) {
  const { t, raw, fmt, enlace } = ctx
  const en = ctx.conIdioma('en')
  const llegan = raw('privacidad', 'llegan')
    .map((i) => `<div class="legal__item"><dt>${fmt(i.t)}</dt><dd>${fmt(i.d)}</dd></div>`)
    .join('')
  return (
    '<section id="privacidad" class="sec sec--papel legal" aria-labelledby="h-privacidad"><div class="ret"><div class="legal__col">' +
    `<h1 id="h-privacidad" class="t-h2">${t('privacidad', 'h1')}</h1>` +
    `<p class="mono legal__fecha">${t('privacidad', 'fecha')}</p>` +
    `<p class="legal__intro">${t('privacidad', 'intro')}</p>` +
    `<h2 class="legal__h">${t('privacidad', 'lleganTitulo')}</h2>` +
    `<dl class="legal__lista">${llegan}</dl>` +
    `<h2 class="legal__h">${t('privacidad', 'paraQueTitulo')}</h2>` +
    `<p>${t('privacidad', 'paraQue')}</p>` +
    `<h2 class="legal__h">${t('privacidad', 'derechosTitulo')}</h2>` +
    `<p>${t('privacidad', 'derechos')}</p>` +
    `<p class="legal__volver"><a class="ir" href="${enlace('home')}">${t('privacidad', 'volver')}</a></p>` +
    '</div></div></section>\n' +
    '<section id="en" class="sec sec--pizarra legal" lang="en" aria-labelledby="h-privacidad-en"><div class="ret"><div class="legal__col">' +
    `<h2 id="h-privacidad-en" class="legal__h legal__h--en">${en.t('privacidad', 'h2')}</h2>` +
    `<p>${en.t('privacidad', 'texto')}</p>` +
    '</div></div></section>'
  )
}

export function e404(ctx) {
  const { t, enlace, icono } = ctx
  const en = ctx.conIdioma('en')
  return (
    '<section id="e404" class="sec sec--noche e404" aria-labelledby="h-e404"><div class="ret">' +
    `<h1 id="h-e404" class="t-h1 e404__h">${t('comun', 'e404.h1')}</h1>` +
    `<p class="t-lede e404__texto">${t('comun', 'e404.texto')}</p>` +
    `<p class="e404__acc"><a class="btn btn--pri" href="${enlace('home')}">${t('comun', 'e404.inicio')}${icono('flecha')}</a></p>` +
    '<div class="e404__en" lang="en">' +
    `<h2 class="t-h3 e404__h2">${en.t('comun', 'e404.h1')}</h2>` +
    `<p class="e404__texto">${en.t('comun', 'e404.texto')}</p>` +
    `<p class="e404__acc"><a class="btn btn--lin" href="${en.enlace('home')}">${en.t('comun', 'e404.inicio')}${icono('flecha')}</a></p>` +
    '</div>' +
    '</div></section>'
  )
}
