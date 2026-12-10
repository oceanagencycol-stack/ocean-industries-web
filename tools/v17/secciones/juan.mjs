/**
 * Home · 5 · Hola, soy Juan (J carta, papel). Dueño: P2. Sin foto hasta que Juan entregue una real.
 * STUB de P0: P2 lo reemplaza conservando la firma.
 *
 *   juan(ctx) → <section id="juan">
 */
export function juan(ctx) {
  const { t } = ctx
  return (
    '<section id="juan" class="sec sec--papel" aria-labelledby="h-juan"><div class="ret">' +
    `<h2 id="h-juan" class="t-h2">${t('home', 'juan.saludo')}</h2>` +
    '</div></section>'
  )
}
