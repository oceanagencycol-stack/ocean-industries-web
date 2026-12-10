/**
 * Primero lo ves funcionar (I plan, noche + abismo): la línea de 5 pasos. Dueño: P2. La usan la home y las páginas de
 * producto. STUB de P0: P2 lo reemplaza conservando la firma.
 *
 *   proceso(ctx) → <section id="proceso" data-proceso>
 */
export function proceso(ctx) {
  const { t, raw, fmt } = ctx
  const pasos = raw('home', 'proceso.pasos')
    .map((p) => `<li><b>${fmt(p.t)}</b> ${fmt(p.d)}</li>`)
    .join('')
  return (
    '<section id="proceso" class="sec sec--noche" aria-labelledby="h-proceso" data-proceso><div class="ret">' +
    `<h2 id="h-proceso" class="t-h2">${t('home', 'proceso.h2')}</h2>` +
    `<ol class="stub-lista">${pasos}</ol>` +
    '</div></section>'
  )
}
