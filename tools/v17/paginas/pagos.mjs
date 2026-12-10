/**
 * Pagos (/pagos, /en/payments): el formulario de Wompi (src/ui/pay.ts). Dueño: P3.
 * STUB de P0: P3 lo reemplaza conservando la firma.
 *
 *   pagos(ctx) → el cuerpo. El cliente (src/v17/pagos.ts) se carga si hay #payForm en la página.
 */
export function pagos(ctx) {
  const { t, sitio } = ctx
  return (
    '<section id="pagos" class="sec sec--noche" aria-labelledby="h-pagos"><div class="ret">' +
    `<h1 id="h-pagos" class="t-h1">${t('pagos', 'h1')}</h1>` +
    `<p class="t-lede">${t('pagos', 'lede')}</p>` +
    `<p class="stub-acc"><a class="ir" href="https://wa.me/${sitio.CONTACTO.whatsapp}" rel="noopener" target="_blank">${t('pagos', 'dudas')}</a></p>` +
    '</div></section>'
  )
}
