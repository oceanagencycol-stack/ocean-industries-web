/**
 * Home · 6 · Lo que estamos construyendo (C lectura, pizarra + abismo hondo). Dueño: P2.
 * STUB de P0: P2 lo reemplaza conservando la firma.
 *
 *   laboratorio(ctx) → <section id="laboratorio">
 */
export function laboratorio(ctx) {
  const { t } = ctx
  return (
    '<section id="laboratorio" class="sec sec--pizarra" aria-labelledby="h-laboratorio"><div class="ret">' +
    `<h2 id="h-laboratorio" class="t-h2">${t('home', 'laboratorio.h2')}</h2>` +
    '</div></section>'
  )
}
