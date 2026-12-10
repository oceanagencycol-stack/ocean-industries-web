/**
 * Home · 1 · Portada + la señal (A* portada-demo, noche + abismo). Dueño: P2.
 * STUB de P0: P2 lo reemplaza conservando la firma.
 *
 *   portada(ctx) → <section id="inicio"> con el H1, la entradilla, la acción y la señal (senal(ctx, { pagina: 'home' })).
 */
import { senal } from '../senal.mjs'

export function portada(ctx) {
  const { t, enlace, icono } = ctx
  return (
    '<section id="inicio" class="sec sec--noche" aria-labelledby="h-inicio"><div class="ret">' +
    `<h1 id="h-inicio" class="t-h1">${t('home', 'portada.h1')}</h1>` +
    `<p class="t-lede">${t('home', 'portada.lede')}</p>` +
    `<p class="stub-acc"><a class="btn btn--pri" href="${enlace('home')}#agenda">${t('comun', 'cta.demo')}${icono('flecha')}</a></p>` +
    senal(ctx, { pagina: 'home' }) +
    '</div></section>'
  )
}
