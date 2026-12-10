/**
 * OCEAN v17 · captación: el formulario de cuatro respuestas y el paso 2 (agenda, WhatsApp, línea de EE. UU.). Dueño: P4.
 * STUB de P0 (mínimo y válido): P4 lo reemplaza conservando la firma.
 *
 *   formulario(ctx, { producto }) → '<div data-lead …>…' (producto: 'general' | 'frontdesk' | 'businessos' | 'lab')
 *
 * Contrato: el cliente (src/v17/lead/index.ts) se carga si hay [data-lead]. La sección que lo contiene (cierre de P2)
 * lleva id="agenda": la barra apunta ahí. Sin JS, el formulario real es un GET a Cal.com (PLAN §2.5).
 */
export function formulario(ctx, { producto = 'general' } = {}) {
  const { t, sitio, icono } = ctx
  return (
    `<div class="lead" data-lead data-producto="${producto}">` +
    `<h3 class="lead__t">${t('form', `titulo.${producto}`)}</h3>` +
    '<p class="lead__acc">' +
    `<a class="btn btn--pri" href="${sitio.AGENDA.url}" rel="noopener" target="_blank">${t('form', 'paso2.abrir')}${icono('flecha')}</a> ` +
    `<a class="btn btn--lin" href="https://wa.me/${sitio.CONTACTO.whatsapp}" rel="noopener" target="_blank">${icono('whatsapp')}${t('form', 'paso2.whatsapp')}</a>` +
    '</p>' +
    '</div>'
  )
}
