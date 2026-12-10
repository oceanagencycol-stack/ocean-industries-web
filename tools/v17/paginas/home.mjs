/**
 * La home (/ y /en): ocho secciones (PLAN §4). Dueño: P2.
 * STUB de P0: P2 lo reemplaza conservando la firma.
 *
 *   pagina(ctx) → el cuerpo (lo que va dentro de <main>)
 */
import { portada } from '../secciones/portada.mjs'
import { soluciones } from '../secciones/soluciones.mjs'
import { proceso } from '../secciones/proceso.mjs'
import { oceanlab } from '../secciones/oceanlab.mjs'
import { juan } from '../secciones/juan.mjs'
import { laboratorio } from '../secciones/laboratorio.mjs'
import { faq } from '../secciones/faq.mjs'
import { cierre } from '../secciones/cierre.mjs'

export function pagina(ctx) {
  return [
    portada(ctx),
    soluciones(ctx),
    proceso(ctx),
    oceanlab(ctx),
    juan(ctx),
    laboratorio(ctx),
    faq(ctx, { h2: ctx.t('home', 'faq.h2'), items: ctx.raw('home', 'faq.items'), id: 'preguntas' }),
    cierre(ctx, { producto: 'general' }),
  ].join('\n')
}
