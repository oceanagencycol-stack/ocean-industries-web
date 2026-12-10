/**
 * OCEAN v17 · la señal (la llamada de prueba) y la escena de Business OS, renderizadas en el build. Dueño: P1.
 * STUB de P0 (mínimo y válido): P1 lo reemplaza conservando las firmas.
 *
 *   senal(ctx, { pagina }) → '<div data-senal …>' con la transcripción completa del primer escenario de
 *                            ESCENARIOS_POR_PAGINA[`${pagina}:${ctx.idioma}`] y el rótulo de simulación (demo.nota).
 *   escena(ctx, { id })    → '<div data-escena …>' con la escena `id` de escenarios.mjs y «Escena de ejemplo…»
 *                            (demo.notaEscena).
 *
 * Contrato con el resto: sin JS se lee todo (transcripción y registro en su estado final); el cliente
 * (src/v17/senal/index.ts) se carga si hay [data-senal] o [data-escena] en la página. qa/v17/honestidad.mjs exige el
 * rótulo de simulación dentro de cada [data-senal] y «Escena de ejemplo» dentro de cada [data-escena].
 */
import escenarios from '../../content/v17/escenarios.mjs'

function primero(ctx, pagina) {
  const lista = ctx.sitio.ESCENARIOS_POR_PAGINA[`${pagina}:${ctx.idioma}`]
  if (!lista?.length) throw new Error(`[v17] sin escenario para ${pagina}:${ctx.idioma}`)
  return lista[0]
}

function lang(ctx, esc) {
  return esc.idioma && esc.idioma !== ctx.idioma ? ` lang="${esc.idioma}"` : ''
}

export function senal(ctx, { pagina }) {
  const id = primero(ctx, pagina)
  const e = escenarios[id]
  const lineas = e.lineas
    .map((l) => {
      const quien = l.quien === 'ia' ? 'ia' : 'persona'
      return `<li class="lin lin--${quien}"><span class="lin__q mono">${ctx.fmt(e.roles[quien])}</span> <span class="lin__t">${ctx.fmt(l.texto)}</span></li>`
    })
    .join('')
  return (
    `<div class="senal" data-senal data-escenario="${id}"${lang(ctx, e)}>` +
    `<p class="senal__cab mono">${ctx.t('demo', 'llamadaEntrante')} · ${ctx.fmt(e.encabezado)} · ${ctx.t('demo', 'simulacion')}</p>` +
    `<ol class="senal__trans">${lineas}</ol>` +
    `<p class="senal__nota mono">${ctx.t('demo', 'nota')}</p>` +
    '</div>'
  )
}

export function escena(ctx, { id }) {
  const e = escenarios[id]
  if (!e) throw new Error(`[v17] escena desconocida: ${id}`)
  const lineas = e.lineas
    .map((l) => `<li class="msg"><span class="msg__q mono">${ctx.fmt(e.roles[l.quien])}</span> <span class="msg__t">${ctx.fmt(l.texto)}</span></li>`)
    .join('')
  return (
    `<div class="escena" data-escena data-escenario="${id}"${lang(ctx, e)}>` +
    `<p class="escena__cab mono">${ctx.fmt(e.encabezado)}</p>` +
    `<ol class="escena__msgs">${lineas}</ol>` +
    `<p class="escena__nota mono">${ctx.t('demo', 'notaEscena')}</p>` +
    '</div>'
  )
}
