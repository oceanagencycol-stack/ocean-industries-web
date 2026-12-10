/**
 * Cierre: «Mira el sistema funcionar» + el formulario (K cierre, noche + abismo). Dueño: P2. La usan todas las páginas
 * con formulario. STUB de P0: P2 lo reemplaza conservando la firma.
 *
 *   cierre(ctx, { producto }) → <section id="agenda"> con formulario(ctx, { producto }) de tools/v17/form.mjs (P4).
 *   La barra apunta a #agenda cuando la página lo tiene (tools/v17/layout.mjs busca id="agenda" en el cuerpo).
 */
import { formulario } from '../form.mjs'

export function cierre(ctx, { producto = 'general' } = {}) {
  const { t } = ctx
  return (
    '<section id="agenda" class="sec sec--noche" aria-labelledby="h-agenda"><div class="ret">' +
    `<h2 id="h-agenda" class="t-h2">${t('home', 'cierre.h2')}</h2>` +
    `<p class="t-lede">${t('home', 'cierre.lede')}</p>` +
    formulario(ctx, { producto }) +
    '</div></section>'
  )
}
