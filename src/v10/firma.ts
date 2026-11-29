/** v10 · La firma: el símbolo de cristal (src/v10/cristal.ts) junto a los servicios; se monta solo al acercarse. */
export function initFirma(reduced: boolean): void {
  const host = document.querySelector<HTMLElement>('.svcx__crystal')
  if (!host) return
  try {
    const c = document.createElement('canvas')
    if (!c.getContext('webgl2') && !c.getContext('webgl')) return
  } catch {
    return
  }
  let started = false
  new IntersectionObserver(
    ([e], io) => {
      if (!e.isIntersecting || started) return
      started = true
      io.disconnect()
      void import('./cristal')
        .then((m) => m.mountCristal(host, { mode: 'free', reduced, fit: 0.56, fitTall: 0.56 }).ready)
        .then(() => host.classList.add('is-gl'))
        .catch(() => {})
    },
    { rootMargin: '600px 0px' },
  ).observe(host)
}

/** Cuando el primer bloque del epílogo entra, la telemetría de la película y el sello se apagan (no se pisan). */
export function initEpiGate(): void {
  const first = document.querySelector<HTMLElement>('.epi--fondo > .work, .epi--fondo > section')
  if (!first || !('IntersectionObserver' in window)) return
  const html = document.documentElement
  new IntersectionObserver(
    ([e]) => html.classList.toggle('epi-in', e.isIntersecting || e.boundingClientRect.top < 0),
    { rootMargin: '0px 0px -12% 0px' },
  ).observe(first)
}
