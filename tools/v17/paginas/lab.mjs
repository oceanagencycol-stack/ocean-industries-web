/**
 * OCEAN LAB (/lab y /en/lab): 10 → 2, cómo funciona, quién, qué no es, preguntas y formulario (producto=lab). Dueño: P2.
 * STUB de P0: P2 lo reemplaza conservando la firma.
 *
 *   pagina(ctx) → el cuerpo (lo que va dentro de <main>)
 */
import { faq } from '../secciones/faq.mjs'
import { cierre } from '../secciones/cierre.mjs'

const seccion = (ctx, id, sup, clave) =>
  `<section id="${id}" class="sec sec--${sup}" aria-labelledby="h-${id}"><div class="ret">` +
  `<h2 id="h-${id}" class="t-h2">${ctx.t('lab', clave)}</h2></div></section>`

export function pagina(ctx) {
  const { t } = ctx
  return [
    '<section id="inicio" class="sec sec--cobalto" aria-labelledby="h-inicio" data-oceanlab><div class="ret">' +
      `<h1 id="h-inicio" class="t-h1">${t('lab', 'portada.h1')}</h1>` +
      `<p class="t-lede">${t('lab', 'portada.lede')}</p>` +
      `<p class="stub-acc"><a class="btn btn--blanco" href="#agenda">${t('lab', 'portada.cta')}</a></p>` +
      '</div></section>',
    seccion(ctx, 'como', 'noche', 'como.h2'),
    seccion(ctx, 'quien', 'papel', 'quien.h2'),
    seccion(ctx, 'no-es', 'pizarra', 'noEs.h2'),
    faq(ctx, { h2: t('lab', 'faq.h2'), items: ctx.raw('lab', 'faq.items'), id: 'preguntas' }),
    cierre(ctx, { producto: 'lab' }),
  ].join('\n')
}
