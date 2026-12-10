/**
 * Las páginas de producto: AI FrontDesk (/recepcionista-ia, /en/ai-receptionist) y Business OS (/software-a-la-medida,
 * /en/custom-software). Dueño: P3. STUB de P0: P3 lo reemplaza conservando las firmas.
 *
 *   frontdesk(ctx)  → el cuerpo: portada + señal, qué hace, dato con fuente, foto, qué no hace, se conecta, para quién,
 *                     proceso, preguntas, formulario (producto=frontdesk)
 *   businessos(ctx) → el cuerpo: portada + escena, qué construimos, foto, cómo se vende, para quién, proceso,
 *                     preguntas, formulario (producto=businessos)
 */
import { senal, escena } from '../senal.mjs'
import { proceso } from '../secciones/proceso.mjs'
import { faq } from '../secciones/faq.mjs'
import { cierre } from '../secciones/cierre.mjs'

const seccion = (ctx, id, sup, clave) =>
  `<section id="${id}" class="sec sec--${sup}" aria-labelledby="h-${id}"><div class="ret">` +
  `<h2 id="h-${id}" class="t-h2">${ctx.t('producto', clave)}</h2></div></section>`

const portada = (ctx, p, extra) =>
  '<section id="inicio" class="sec sec--noche" aria-labelledby="h-inicio"><div class="ret">' +
  `<p class="mono stub-estado">${ctx.t('producto', `${p}.portada.estado`)}</p>` +
  `<h1 id="h-inicio" class="t-h1">${ctx.t('producto', `${p}.portada.h1`)}</h1>` +
  `<p class="t-lede">${ctx.t('producto', `${p}.portada.lede`)}</p>` +
  extra +
  '</div></section>'

export function frontdesk(ctx) {
  return [
    portada(ctx, 'frontdesk', senal(ctx, { pagina: 'frontdesk' })),
    seccion(ctx, 'que-hace', 'papel', 'frontdesk.queHace.h2'),
    seccion(ctx, 'no-hace', 'pizarra', 'frontdesk.noHace.h2'),
    seccion(ctx, 'conecta', 'papel', 'frontdesk.conecta.h2'),
    seccion(ctx, 'para-quien', 'cobalto', 'frontdesk.paraQuien.h2'),
    proceso(ctx),
    faq(ctx, { h2: ctx.t('producto', 'frontdesk.faq.h2'), items: ctx.raw('producto', 'frontdesk.faq.items'), id: 'preguntas' }),
    cierre(ctx, { producto: 'frontdesk' }),
  ].join('\n')
}

export function businessos(ctx) {
  const id = ctx.sitio.ESCENARIOS_POR_PAGINA[`businessos:${ctx.idioma}`][0]
  return [
    portada(ctx, 'businessos', escena(ctx, { id })),
    seccion(ctx, 'que-construimos', 'papel', 'businessos.queConstruimos.h2'),
    seccion(ctx, 'como-se-vende', 'pizarra', 'businessos.comoSeVende.h2'),
    seccion(ctx, 'para-quien', 'cobalto', 'businessos.paraQuien.h2'),
    proceso(ctx),
    faq(ctx, { h2: ctx.t('producto', 'businessos.faq.h2'), items: ctx.raw('producto', 'businessos.faq.items'), id: 'preguntas' }),
    cierre(ctx, { producto: 'businessos' }),
  ].join('\n')
}
