/**
 * Home · 2 · Hoy vendemos dos cosas (H mitad y mitad ×2, papel). Dueño: P2.
 * STUB de P0: P2 lo reemplaza conservando la firma.
 *
 *   soluciones(ctx) → <section id="soluciones">
 */
export function soluciones(ctx) {
  const { t, enlace } = ctx
  return (
    '<section id="soluciones" class="sec sec--papel" aria-labelledby="h-soluciones"><div class="ret">' +
    `<h2 id="h-soluciones" class="t-h2">${t('home', 'soluciones.h2')}</h2>` +
    `<p><a class="ir" href="${enlace('frontdesk')}">${t('home', 'soluciones.frontdesk.enlace')}</a></p>` +
    `<p><a class="ir" href="${enlace('businessos')}">${t('home', 'soluciones.businessos.enlace')}</a></p>` +
    '</div></section>'
  )
}
