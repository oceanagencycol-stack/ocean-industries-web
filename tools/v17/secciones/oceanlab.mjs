/**
 * Home · 4 · OCEAN LAB: 10 empresas, 10 diagnósticos (F campo de color, cobalto). Dueño: P2.
 * STUB de P0: P2 lo reemplaza conservando la firma.
 *
 *   oceanlab(ctx) → <section id="oceanlab" data-oceanlab>
 */
export function oceanlab(ctx) {
  const { t, enlace } = ctx
  return (
    '<section id="oceanlab" class="sec sec--cobalto" aria-labelledby="h-oceanlab" data-oceanlab><div class="ret">' +
    `<h2 id="h-oceanlab" class="t-h2">${t('home', 'oceanlab.h2')}</h2>` +
    `<p class="stub-texto">${t('home', 'oceanlab.texto')}</p>` +
    `<p class="stub-acc"><a class="btn btn--blanco" href="${enlace('lab')}">${t('home', 'oceanlab.cta')}</a></p>` +
    '</div></section>'
  )
}
