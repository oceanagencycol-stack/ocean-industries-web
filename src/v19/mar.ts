/**
 * El agua del pie se pide solo cuando alguien se acerca al final de la página, y nunca con movimiento reducido o ahorro
 * de datos: ahí queda el dibujo quieto, que ya viene en el HTML.
 */
export function iniciarMar(): void {
  const caja = document.querySelector<HTMLElement>('[data-mar]')
  const red = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
  if (!caja || red?.saveData || matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return
  const io = new IntersectionObserver(
    ([e]) => {
      if (!e.isIntersecting) return
      io.disconnect()
      void import('./mar-agua').then((m) => m.montarAgua(caja)).catch(() => undefined)
    },
    { rootMargin: '600px 0px' },
  )
  io.observe(caja)
}
